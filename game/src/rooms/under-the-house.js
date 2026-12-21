// Under the house, beyond the cellar: Father's Paint Room and the Coal Store.
// The Paint Room is where Aurel mixed the luminous paint. Tins on every shelf, a dial half
// painted on the easel, and paint spilled on the floor that has never stopped glowing: islands
// where the Unlit cannot stand, and small hands printed in green going up the wall.
// The Coal Store is wet, black and cold, with the old well in the middle of it, its lid dragged
// half off. Something whispers down the well. The Listener comes up out of it.
import * as THREE from 'three';
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher, placePiece } from './furniture-catalogue.js';

export const UNDER_MODELS = ['easel', 'potting_bench', 'shop_shelves', 'paint_tin', 'stool', 'coal_heap', 'well', 'barrel', 'crate_stack'];

/** Spilled luminous paint, or a child's hand, drawn in strokes of green on a transparent sheet. */
function greenMarks(kind) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(150,255,195,0.85)';
  if (kind === 'spill') {
    g.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const a = (i / 40) * Math.PI * 2;
      const r = 70 + 30 * Math.sin(a * 3 + 1) + 18 * Math.sin(a * 7);
      g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    }
    g.fill();
    for (let i = 0; i < 9; i += 1) {
      g.beginPath();
      g.arc(128 + Math.cos(i * 0.7) * (110 + (i % 3) * 12), 128 + Math.sin(i * 0.7) * (110 + (i % 3) * 12), 6 + (i % 4) * 3, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // A small hand: palm and five short fingers.
    g.beginPath();
    g.ellipse(128, 160, 42, 50, 0, 0, Math.PI * 2);
    g.fill();
    for (let f = 0; f < 5; f += 1) {
      const a = -2.5 + f * 0.42;
      g.beginPath();
      g.ellipse(128 + Math.cos(a) * 70, 160 + Math.sin(a) * 76, 11, 26, a + Math.PI / 2, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowingSheet(texture, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x7dffb6, fog: false }));
  m.userData.unpainted = true;
  return m;
}

export function dressUnderTheHouse(group, colliders) {
  const paintRoom = roomById('paintroom');
  const coal = roomById('coalstore');
  const y = LEVELS.cellar.floor;
  const put = furnisher(group, colliders, 'cellar', y);

  // The Paint Room.
  const easel = put('easel', 12.0, 10.1, 0.25);
  put('potting_bench', 14.9, paintRoom.z0 + 0.08 + 0.3, 0);
  put('shop_shelves', paintRoom.x1 - 0.08 - 0.17, 11.3, -Math.PI / 2);
  put('stool', 12.7, 11.3, 0.6, { collide: false });
  for (const [x, z, lift, yaw] of [[14.2, 9.4, 0.86, 0.3], [14.55, 9.35, 0.86, 1.2], [15.4, 9.45, 0.86, 2.0], [17.7, 10.8, 0.546, 0.4], [17.7, 11.3, 0.546, 1.0], [17.7, 11.8, 0.966, 2.2], [17.7, 10.9, 0.966, 0.1], [16.7, 12.9, 0, 0.8]]) {
    group.add(placePiece('paint_tin', x, y, z, yaw, { lift }));
  }
  // The dial on the easel, half painted, its numerals still wet.
  const dialTex = new THREE.TextureLoader().load('./assets/pictures/clock-dials.jpg', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
  });
  dialTex.repeat.set(1 / 3, 1 / 3);
  dialTex.offset.set(2 / 3, 1 / 3);
  const canvas = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.6, emissive: new THREE.Color(0.1, 0.3, 0.18), emissiveMap: dialTex }));
  canvas.position.set(0, 1.19, 0.066);
  canvas.rotation.x = -0.1;
  canvas.userData.unpainted = true;
  easel.add(canvas);
  // Paint spilt on the floor that never stopped glowing, and small hands up the east wall.
  const spillTex = greenMarks('spill');
  const spills = [[13.4, 11.7, 1.3], [16.0, 12.6, 1.0], [10.6, 12.8, 0.9]].map(([x, z, size]) => {
    const m = glowingSheet(spillTex, size * 1.6, size * 1.6);
    m.rotation.set(-Math.PI / 2, 0, x);
    m.position.set(x, y + 0.01, z);
    group.add(m);
    return { x, z, r: size * 0.6 };
  });
  const handTex = greenMarks('hand');
  for (let i = 0; i < 7; i += 1) {
    const m = glowingSheet(handTex, 0.13, 0.13);
    m.position.set(paintRoom.x0 + 0.1, y + 0.45 + i * 0.22, 10.0 + Math.sin(i * 1.7) * 0.25 + i * 0.12);
    m.rotation.set(0, Math.PI / 2, Math.sin(i) * 0.4);
    group.add(m);
  }

  // The Coal Store.
  put('coal_heap', coal.x1 - 0.5, 15.9, -Math.PI / 2, { inset: 0.3 });
  put('well', 12.6, 15.9, 0.2, { inset: 0.15 });
  put('barrel', 9.7, 17.4, 0.5);
  put('crate_stack', 14.8, coal.z1 - 0.35, Math.PI, { scale: 0.9 });
  return { spills, well: { x: 12.6, y: y + 0.5, z: 15.9 }, whisper: 6 };
}

/**
 * Each frame: the spilled paint keeps its glow (`glowPatch(x, y, z, r, level)`), and when you
 * are down here the well whispers now and then.
 */
export function underTheHouse(parts, dt, glowPatch, player, sound) {
  for (const s of parts.spills) glowPatch(s.x, LEVELS.cellar.floor + 0.15, s.z, s.r, 0.9);
  if (player.level !== 'cellar') return;
  parts.whisper -= dt;
  if (parts.whisper <= 0) {
    parts.whisper = 9 + Math.random() * 8;
    if (Math.hypot(player.x - parts.well.x, player.z - parts.well.z) < 9) sound?.thingSound(parts.well, 'breath', 0.3);
  }
}
