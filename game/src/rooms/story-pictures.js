// Pictures that tell the story and change when you come back: a child's drawing pinned to the
// nursery wall, the family portrait over the parlour fire, the prints drying in the darkroom.
// Each is a sheet on a wall with two or three painted states, all the same size and layout, so a
// state can swap while you are out of the room and the change reads as the same picture, altered.
import * as THREE from 'three';

const loader = new THREE.TextureLoader();

/** A crayon drawing stand-in until the painted states arrive: a house, a family, stars. */
function drawnCrayon(state) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = '#b8b09a';
  g.fillRect(0, 0, 512, 384);
  g.lineCap = 'round';
  g.lineWidth = 5;
  g.strokeStyle = '#2b2a28';
  g.strokeRect(150, 170, 200, 160);
  g.beginPath();
  g.moveTo(140, 175);
  g.lineTo(250, 90);
  g.lineTo(360, 175);
  g.stroke();
  const person = (x, h, crossed) => {
    g.beginPath();
    g.arc(x, 330 - h, 12, 0, Math.PI * 2);
    g.moveTo(x, 342 - h);
    g.lineTo(x, 300);
    g.moveTo(x - 16, 315 - h * 0.6);
    g.lineTo(x + 16, 315 - h * 0.6);
    g.moveTo(x, 300);
    g.lineTo(x - 10, 325);
    g.moveTo(x, 300);
    g.lineTo(x + 10, 325);
    g.stroke();
    if (crossed) {
      g.strokeStyle = '#111';
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(x - 20, 330 - h);
      g.lineTo(x + 20, 300);
      g.stroke();
      g.lineWidth = 5;
      g.strokeStyle = '#2b2a28';
    }
  };
  person(205, 70, state >= 2);
  person(245, 64, false);
  person(285, 42, false);
  g.strokeStyle = '#6fd6a2';
  for (let i = 0; i < 9; i += 1) {
    const x = 40 + i * 52;
    const y = 40 + (i % 3) * 18;
    g.beginPath();
    for (let k = 0; k <= 5; k += 1) {
      const a = -Math.PI / 2 + (k * 4 * Math.PI) / 5;
      g.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
    }
    g.stroke();
  }
  if (state >= 1) {
    g.fillStyle = '#121212';
    const x = state >= 2 ? 300 : 335;
    g.fillRect(x, 175, 16, 150);
    g.beginPath();
    g.arc(x + 8, 165, 14, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#d8d2c0';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x + 8, 165, 8, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * The family portrait's stand-in until the painting lands: a dark oil of three seated figures,
 * a tall shape behind them from the second state, its hand on the child and the father's face
 * scrubbed out in the third.
 */
export function drawnPortrait(state) {
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 500;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(200, 200, 30, 200, 250, 320);
  bg.addColorStop(0, '#3a362c');
  bg.addColorStop(1, '#0e0d0b');
  g.fillStyle = bg;
  g.fillRect(0, 0, 400, 500);
  const figure = (x, top, w, tone) => {
    g.fillStyle = tone;
    g.beginPath();
    g.ellipse(x, top, w * 0.22, w * 0.28, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(x - w * 0.5, 500);
    g.quadraticCurveTo(x - w * 0.55, top + w * 0.4, x, top + w * 0.3);
    g.quadraticCurveTo(x + w * 0.55, top + w * 0.4, x + w * 0.5, 500);
    g.fill();
  };
  if (state >= 1) {
    g.fillStyle = '#050505';
    g.fillRect(170, 40, 60, 460);
    g.beginPath();
    g.ellipse(200, 60, 34, 40, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(190,190,170,0.6)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(200, 60, 18, 0, Math.PI * 2);
    g.stroke();
  }
  figure(115, 190, 130, '#5b5446');
  figure(285, 200, 120, '#4d473b');
  figure(200, 300, 80, '#6a6252');
  if (state >= 2) {
    g.strokeStyle = '#050505';
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(225, 140);
    g.quadraticCurveTo(260, 260, 214, 330);
    g.stroke();
    g.fillStyle = '#050505';
    g.beginPath();
    g.ellipse(115, 190, 34, 40, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * A changing picture: `states` are painted image urls (or empty for the drawn stand-in),
 * shown on a sheet `w`×`h` metres. While a painted state has not loaded (or is not shipped),
 * `fallback(i)` draws it. Returns {group, setState(i)}.
 */
export function changingPicture(states, w, h, { frame = false, curl = 0, fallback = drawnCrayon } = {}) {
  let material = null;
  let state = 0;
  const textures = states.length ? states.map((url, i) => {
    const stand = fallback(i);
    loader.load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      textures[i] = t;
      if (material && state === i) {
        material.map = t;
        material.needsUpdate = true;
      }
    });
    return stand;
  }) : [0, 1, 2].map(fallback);
  material = new THREE.MeshStandardMaterial({ map: textures[0], roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(w, h, 8, 1);
  if (curl) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      const u = p.getX(i) / (w / 2);
      p.setZ(i, curl * u * u * u * u);
    }
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // Pictures were hung after the walls were painted: they take no glow.
  mesh.userData.unpainted = true;
  const group = new THREE.Group();
  group.add(mesh);
  if (frame) {
    const wood = new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.6 });
    const t = 0.06;
    for (const [fw, fh, x, y] of [[w + t * 2, t, 0, h / 2 + t / 2], [w + t * 2, t, 0, -h / 2 - t / 2], [t, h, -w / 2 - t / 2, 0], [t, h, w / 2 + t / 2, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.04), wood);
      bar.position.set(x, y, 0.01);
      bar.castShadow = true;
      bar.userData.unpainted = true;
      group.add(bar);
    }
  }
  return {
    group,
    get state() {
      return state;
    },
    setState(i) {
      state = Math.max(0, Math.min(textures.length - 1, i));
      material.map = textures[state];
      material.needsUpdate = true;
    },
  };
}
