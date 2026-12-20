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
 * A changing picture: `states` are painted image urls (or empty for the drawn stand-in),
 * shown on a sheet `w`×`h` metres. Returns {mesh, setState(i)}.
 */
export function changingPicture(states, w, h, { frame = false, curl = 0 } = {}) {
  const textures = states.length ? states.map((url) => {
    const t = loader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }) : [0, 1, 2].map(drawnCrayon);
  const material = new THREE.MeshStandardMaterial({ map: textures[0], roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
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
  const group = new THREE.Group();
  group.add(mesh);
  if (frame) {
    const wood = new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.6 });
    const t = 0.06;
    for (const [fw, fh, x, y] of [[w + t * 2, t, 0, h / 2 + t / 2], [w + t * 2, t, 0, -h / 2 - t / 2], [t, h, -w / 2 - t / 2, 0], [t, h, w / 2 + t / 2, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.04), wood);
      bar.position.set(x, y, 0.01);
      bar.castShadow = true;
      group.add(bar);
    }
  }
  let state = 0;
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
