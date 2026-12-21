// Wear and decay: the marks twenty years leave on a lived-in room. Damp runs down from the
// cornice, stains spread under windows. Each mark is a painted, transparent layer laid a hair
// off a wall, darkening what is under it, so the torch shows it and the paint still glows through.
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = new Map();

function decalMaterial(url) {
  if (cache.has(url)) return cache.get(url);
  const map = loader.load(url);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  cache.set(url, m);
  return m;
}

/**
 * Lays a decal `w`×`h` metres on a wall: `x, y, z` its centre, `facing` the side the wall faces
 * into the room ('north' wall faces +z, and so on), `flip` mirrors it so repeats differ.
 */
export function stainWall(group, url, x, y, z, facing, w, h, flip = false) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), decalMaterial(url));
  const yaw = { north: 0, south: Math.PI, west: Math.PI / 2, east: -Math.PI / 2 }[facing];
  mesh.rotation.y = yaw;
  if (flip) mesh.scale.x = -1;
  const push = 0.004;
  const n = { north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] }[facing];
  mesh.position.set(x + n[0] * push, y, z + n[1] * push);
  mesh.receiveShadow = true;
  mesh.userData.unpainted = true;
  group.add(mesh);
  return mesh;
}

export const DAMP = './assets/textures/decal-damp.png';

// Twenty years shut: webs in the corners, papers on the floor, plaster down from the ceiling,
// wallpaper coming away from the damp. All drawn here on canvases, none of it glows.

/** A small seeded random, so each room rots the same way every time. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let webMaterial = null;
/** A corner web: spokes from a hub up into the corner, a sagging spiral, broken threads hanging. */
function cobwebMaterial() {
  if (webMaterial) return webMaterial;
  const map = canvasTexture(512, 512, (g, w, h) => {
    const rnd = seeded(7);
    const hub = { x: w * 0.5, y: h * 0.3 };
    const spokes = [];
    for (let i = 0; i < 17; i += 1) {
      const a = (i / 17) * Math.PI * 2 + (rnd() - 0.5) * 0.25;
      const len = (Math.sin(a) < 0 ? 0.5 : 0.95) * w * (0.75 + rnd() * 0.25);
      spokes.push({ a, len });
    }
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(240,244,240,0.9)';
    g.lineWidth = 4.5;
    for (const s of spokes) {
      g.beginPath();
      g.moveTo(hub.x, hub.y);
      g.lineTo(hub.x + Math.cos(s.a) * s.len, hub.y + Math.sin(s.a) * s.len);
      g.stroke();
    }
    g.lineWidth = 3.2;
    for (let r = 14; r < 250; r += 13 + r * 0.07) {
      g.strokeStyle = `rgba(235,240,236,${0.85 - r / 450})`;
      for (let i = 0; i < spokes.length; i += 1) {
        if (rnd() < 0.12) continue;
        const a = spokes[i];
        const b = spokes[(i + 1) % spokes.length];
        if (r > a.len || r > b.len) continue;
        const ax = hub.x + Math.cos(a.a) * r;
        const ay = hub.y + Math.sin(a.a) * r;
        const bx = hub.x + Math.cos(b.a) * r;
        const by = hub.y + Math.sin(b.a) * r;
        const mid = (a.a + b.a) / 2 + (b.a < a.a ? Math.PI : 0);
        g.beginPath();
        g.moveTo(ax, ay);
        g.quadraticCurveTo(hub.x + Math.cos(mid) * r * 0.86, hub.y + Math.sin(mid) * r * 0.86 + 4, bx, by);
        g.stroke();
      }
    }
    // Torn threads hanging down, and a little dust caught in them.
    for (let i = 0; i < 9; i += 1) {
      const x = w * (0.2 + rnd() * 0.6);
      const y = h * (0.3 + rnd() * 0.3);
      g.strokeStyle = 'rgba(225,230,226,0.7)';
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + (rnd() - 0.5) * 30, y + 60, x + (rnd() - 0.5) * 20, y + 80 + rnd() * 120);
      g.stroke();
    }
    for (let i = 0; i < 140; i += 1) {
      g.fillStyle = `rgba(200,205,200,${0.15 + rnd() * 0.3})`;
      const a = rnd() * Math.PI * 2;
      const r = rnd() * 200;
      g.fillRect(hub.x + Math.cos(a) * r, hub.y + Math.sin(a) * r, 3, 3);
    }
  });
  webMaterial = new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6, metalness: 0 });
  return webMaterial;
}

/**
 * Webs across the top corners of a room: `corners` [[x, z, sx, sz]], each a corner and the way into
 * the room from it; `top` the height of the ceiling there; `size` how wide each web spans.
 */
export function cobwebs(group, corners, top, size = 0.95) {
  for (const [x, z, sx, sz] of corners) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.8), cobwebMaterial());
    const k = size * 0.34;
    mesh.position.set(x + sx * k, top - size * 0.3, z + sz * k);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = Math.atan2(sx, sz);
    mesh.rotation.x = 0.62;
    mesh.userData.unpainted = true;
    group.add(mesh);
  }
}

/** The four top corners of a rectangular room, for `cobwebs`. */
export function roomCorners(room, inset = 0.08) {
  return [
    [room.x0 + inset, room.z0 + inset, 1, 1], [room.x1 - inset, room.z0 + inset, -1, 1],
    [room.x0 + inset, room.z1 - inset, 1, -1], [room.x1 - inset, room.z1 - inset, -1, -1],
  ];
}

let paperMaterials = null;
/** Pages: a letter in Father's hand, a newspaper column, a child's drawing of stars. */
function pages() {
  if (paperMaterials) return paperMaterials;
  const sheet = (draw) => new THREE.MeshStandardMaterial({ map: canvasTexture(256, 352, (g, w, h) => {
    g.fillStyle = '#cfc6ae';
    g.fillRect(0, 0, w, h);
    const grd = g.createRadialGradient(w * 0.3, h * 0.7, 10, w * 0.3, h * 0.7, w);
    grd.addColorStop(0, 'rgba(120,95,60,0.25)');
    grd.addColorStop(1, 'rgba(120,95,60,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    draw(g, w, h);
  }), roughness: 0.95, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
  const rnd = seeded(11);
  paperMaterials = [
    sheet((g, w, h) => {
      g.strokeStyle = 'rgba(40,40,60,0.7)';
      g.lineWidth = 1.4;
      for (let y = 34; y < h - 20; y += 15) {
        g.beginPath();
        g.moveTo(18, y);
        let x = 18;
        while (x < w - 18 - rnd() * 40) {
          x += 4 + rnd() * 6;
          g.lineTo(x, y + (rnd() - 0.5) * 4);
        }
        g.stroke();
      }
    }),
    sheet((g, w, h) => {
      g.fillStyle = 'rgba(30,30,30,0.85)';
      g.fillRect(14, 14, w - 28, 26);
      for (let c = 0; c < 2; c += 1) {
        for (let y = 52; y < h - 14; y += 7) if (rnd() > 0.06) g.fillRect(14 + c * ((w - 24) / 2), y, (w - 40) / 2 - rnd() * 10, 3);
      }
    }),
    sheet((g, w, h) => {
      g.strokeStyle = 'rgba(30,60,140,0.8)';
      g.lineWidth = 4;
      for (let i = 0; i < 5; i += 1) {
        const cx = 40 + rnd() * (w - 80);
        const cy = 40 + rnd() * (h - 120);
        const r = 14 + rnd() * 18;
        g.beginPath();
        for (let k = 0; k <= 5; k += 1) {
          const a = -Math.PI / 2 + k * (Math.PI * 4) / 5;
          g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        g.stroke();
      }
      g.strokeStyle = 'rgba(60,40,30,0.85)';
      g.lineWidth = 3;
      g.strokeRect(w * 0.3, h * 0.66, w * 0.4, h * 0.22);
      g.beginPath();
      g.moveTo(w * 0.27, h * 0.67);
      g.lineTo(w * 0.5, h * 0.55);
      g.lineTo(w * 0.73, h * 0.67);
      g.stroke();
    }),
  ];
  return paperMaterials;
}

/** Pages dropped on the floor of an area: `n` of them, `y` the floor, a few half curled. */
export function scatterPapers(group, { x0, x1, z0, z1 }, y, n, seed) {
  const rnd = seeded(seed);
  const all = pages();
  for (let i = 0; i < n; i += 1) {
    const geo = new THREE.PlaneGeometry(0.21, 0.29, 1, 4);
    if (rnd() < 0.4) {
      const pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k += 1) {
        const t = (pos.getY(k) + 0.145) / 0.29;
        pos.setZ(k, Math.max(0, t - 0.6) ** 2 * 0.35);
      }
      geo.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geo, all[Math.floor(rnd() * all.length)]);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = rnd() * Math.PI * 2;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x0 + rnd() * (x1 - x0), y + 0.004 + i * 0.0006, z0 + rnd() * (z1 - z0));
    mesh.receiveShadow = true;
    mesh.userData.unpainted = true;
    group.add(mesh);
  }
}

/** Plaster come down from the ceiling: grey lumps and grit scattered over an area of floor. */
export function fallenPlaster(group, { x0, x1, z0, z1 }, y, seed, n = 16) {
  const rnd = seeded(seed);
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 1, metalness: 0 });
  for (let i = 0; i < n; i += 1) {
    const s = 0.015 + rnd() ** 2 * 0.08;
    const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat);
    lump.position.set(x0 + rnd() * (x1 - x0), y + s * 0.35, z0 + rnd() * (z1 - z0));
    lump.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    lump.scale.y = 0.55;
    lump.castShadow = true;
    lump.userData.unpainted = true;
    group.add(lump);
  }
}

let peelMaterial = null;
/** A strip of wallpaper come away from the wall: stuck at the top, curling out below. */
export function peelingStrip(group, x, y, z, facing, w = 0.5, h = 1.1) {
  if (!peelMaterial) {
    peelMaterial = new THREE.MeshStandardMaterial({ map: canvasTexture(128, 256, (g, cw, ch) => {
      // Faded paper with small moons and stars, the way the nursery's paper was.
      g.fillStyle = '#b4b1a5';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = 'rgba(235,234,226,0.55)';
      for (let yy = 14; yy < ch; yy += 30) for (let xx = (yy / 30) % 2 ? 12 : 40; xx < cw; xx += 56) {
        g.beginPath();
        g.arc(xx, yy, 7, 0.6, Math.PI * 1.6);
        g.arc(xx + 3, yy - 1, 5.5, Math.PI * 1.6, 0.6, true);
        g.fill();
        g.fillRect(xx + 24, yy + 12, 2, 2);
      }
      const grd = g.createLinearGradient(0, 0, 0, ch);
      grd.addColorStop(0, 'rgba(60,50,30,0)');
      grd.addColorStop(0.4, 'rgba(90,70,40,0.1)');
      grd.addColorStop(1, 'rgba(70,55,30,0.6)');
      g.fillStyle = grd;
      g.fillRect(0, 0, cw, ch);
      // A torn lower edge.
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.moveTo(0, ch);
      for (let xx = 0; xx <= cw; xx += 8) g.lineTo(xx, ch - 6 - ((xx * 37) % 23));
      g.lineTo(cw, ch);
      g.fill();
    }), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
  }
  const geo = new THREE.PlaneGeometry(w, h, 2, 12);
  const pos = geo.attributes.position;
  for (let k = 0; k < pos.count; k += 1) {
    const t = 1 - (pos.getY(k) + h / 2) / h;
    const curl = Math.max(0, t - 0.25);
    pos.setZ(k, curl * curl * 0.9);
    pos.setY(k, pos.getY(k) + curl * curl * 0.25);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, peelMaterial);
  mesh.rotation.y = { north: 0, south: Math.PI, west: Math.PI / 2, east: -Math.PI / 2 }[facing];
  const n = { north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] }[facing];
  mesh.position.set(x + n[0] * 0.01, y, z + n[1] * 0.01);
  mesh.castShadow = true;
  mesh.userData.unpainted = true;
  group.add(mesh);
  return mesh;
}
