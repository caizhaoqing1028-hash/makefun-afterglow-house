// The Darkroom: Lena Merrow's, the walls painted black so nothing would fog the paper. The wet
// bench with its three trays, the enlarger, shelves of paper and brown bottles, and the
// safelight, the one lamp in the house that still burns, a dim green. Prints hang drying on a
// line across the room. Its horror: the camera saw what she did not. Each night the line holds
// new prints: the hall with something tall in its doorway, Ivy's cot with it standing beside,
// and the front hall, blocked by a shoulder, as if it stood right behind whoever took it.
// Developing the film you bring down from the attic means standing still at the trays.
import * as THREE from 'three';
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher } from './furniture-catalogue.js';

export const DARKROOM_MODELS = ['wet_bench', 'enlarger', 'safelight', 'paper_shelf'];

const PRINTS_SHEET = './assets/pictures/darkroom-prints.jpg';
const loader = new THREE.TextureLoader();

/** A print not yet developed, or a stand-in for one: grey grain with a darker shape in it. */
function drawnPrint(i) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#9b978b';
  g.fillRect(0, 0, 256, 320);
  const tone = g.createLinearGradient(0, 0, 0, 320);
  tone.addColorStop(0, i < 0 ? '#7a776e' : '#5d5c56');
  tone.addColorStop(1, i < 0 ? '#4c4a44' : '#232320');
  g.fillStyle = tone;
  g.fillRect(14, 14, 228, 292);
  if (i >= 0) {
    g.fillStyle = 'rgba(8,8,8,0.9)';
    const x = [180, 70, 0][i];
    if (i < 2) {
      g.fillRect(x, 80, 26, 200);
      g.beginPath();
      g.ellipse(x + 13, 70, 15, 18, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(220,220,200,0.6)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x + 13, 70, 8, 0, Math.PI * 2);
      g.stroke();
    } else {
      g.beginPath();
      g.ellipse(128, 360, 190, 150, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** One print on the line: a pegged sheet whose picture can be set to blank or to image i. */
function hangingPrint(x, y, z, turn) {
  const material = new THREE.MeshStandardMaterial({ map: drawnPrint(-1), color: 0x8c8c8c, roughness: 0.85, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(0.21, 0.26, 4, 6);
  const p = geo.attributes.position;
  for (let k = 0; k < p.count; k += 1) p.setZ(k, Math.sin((p.getY(k) + 0.13) * 6) * 0.008);
  geo.computeVertexNormals();
  geo.translate(0, -0.13, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(0.05, turn, 0.03);
  mesh.castShadow = true;
  mesh.userData.unpainted = true;
  const peg = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.014), new THREE.MeshStandardMaterial({ color: 0x3a342a, roughness: 0.8 }));
  peg.position.set(0, 0.01, 0.004);
  peg.userData.unpainted = true;
  mesh.add(peg);
  return { mesh, material };
}

export function dressDarkroom(group, colliders) {
  const room = roomById('darkroom');
  const y = LEVELS[room.level].floor;
  const put = furnisher(group, colliders, room.level, y);
  put('wet_bench', 9.0, room.z0 + 0.08 + 0.33, 0);
  put('enlarger', room.x1 - 0.08 - 0.36, 3.4, -Math.PI / 2);
  put('paper_shelf', room.x0 + 0.08 + 0.13, 3.0, Math.PI / 2, { y: 1.45, collide: false });
  const lamp = put('safelight', 8.0, room.z0 + 0.08 + 0.07, 0, { y: 2.15, collide: false });
  // The safelight: the house's one burning lamp, a dim green over the trays.
  lamp.traverse((o) => {
    if (o.isMesh && o.material.name?.includes('safelight_filter')) {
      o.material = o.material.clone();
      o.material.emissive.setRGB(0.35, 1, 0.55);
      o.material.emissiveIntensity = 2.2;
      o.material.opacity = 1;
      o.material.transparent = false;
      o.userData.unpainted = true;
    }
  });
  const glowLight = new THREE.PointLight(0x5cff9a, 1.6, 4.5, 2);
  glowLight.position.set(8.0, y + 2.0, room.z0 + 0.35);
  group.add(glowLight);
  // The line across the room and its prints: three for the night's pictures, the rest blank.
  const lineZ = 3.6;
  const lineY = y + 2.02;
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, room.x1 - room.x0 - 0.2, 6), new THREE.MeshStandardMaterial({ color: 0x8a8578, roughness: 0.9 }));
  line.rotation.z = Math.PI / 2;
  line.position.set((room.x0 + room.x1) / 2, lineY, lineZ);
  line.userData.unpainted = true;
  group.add(line);
  const prints = [];
  for (let i = 0; i < 9; i += 1) {
    const x = room.x0 + 0.45 + i * 0.37;
    const sag = Math.sin(((x - room.x0) / (room.x1 - room.x0)) * Math.PI) * 0.06;
    const pr = hangingPrint(x, lineY - sag, lineZ, i % 2 ? 0.08 : -0.06);
    group.add(pr.mesh);
    prints.push(pr);
  }
  const story = [prints[2], prints[4], prints[6]];
  const painted = [null, null, null];
  loader.load(PRINTS_SHEET, (sheet) => {
    for (let i = 0; i < 3; i += 1) {
      const t = sheet.clone();
      t.needsUpdate = true;
      t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.set(1 / 3, 1);
      t.offset.set(i / 3, 0);
      painted[i] = t;
    }
    darkroomOnNight(parts, parts.night);
  });
  const parts = { prints, story, painted, drawn: [0, 1, 2].map(drawnPrint), night: 0, developed: false, trays: { x: 9.0, z: 1.2 } };
  return parts;
}

/** The line on night n: the night's prints hang there (the first night's line is blank). */
export function darkroomOnNight(parts, night) {
  parts.night = night;
  parts.story.forEach((pr, i) => {
    const shown = i < night || (parts.developed && i === night);
    pr.material.map = shown ? parts.painted[i] ?? parts.drawn[i] : parts.prints[0].material.map;
    pr.material.needsUpdate = true;
  });
  return night > 0;
}

/** The print you develop on the second night: hung on the line once the hold is done. */
export function developPrint(parts) {
  parts.developed = true;
  darkroomOnNight(parts, parts.night);
}
