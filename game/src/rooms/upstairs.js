// Upstairs, at the top of the back stairs from the hall: the Merrows' bedroom and the bathroom.
// The bedroom: the iron bed still made, Lena's dresser, Aurel's chair by the window, the big
// wardrobe you can hide in. From the second night her dressmaker's form has come down from the
// attic and stands at the foot of the bed. The bathroom: a roll-top bath of black water, a
// basin, and the mirror over it, where every night a sentence is written in the steam that
// nobody could have breathed onto it.
import * as THREE from 'three';
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher, placePiece } from './furniture-catalogue.js';
import { DAMP, stainWall } from './wear-and-decay.js';

export const UPSTAIRS_MODELS = ['iron_bed', 'wardrobe', 'sideboard', 'armchair', 'standard_lamp', 'braided_rug', 'dress_form', 'clawfoot_bath', 'basin', 'cellar_steps'];

/** The words in the steam on the mirror, one line each night, in a child's hand. */
const STEAM = ['IVY', 'IT STANDS WHERE YOU DO NOT LOOK', "DON'T LET THE LIGHT GO OUT, DADDY"];

function steamWriting(night) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const g = c.getContext('2d');
  const fog = g.createRadialGradient(256, 300, 60, 256, 320, 360);
  fog.addColorStop(0, 'rgba(190,198,192,0.95)');
  fog.addColorStop(1, 'rgba(110,116,112,0.95)');
  g.fillStyle = fog;
  g.fillRect(0, 0, 512, 640);
  // Wiped letters: darker clear glass where a finger went.
  g.strokeStyle = 'rgba(4,6,5,0.95)';
  g.lineWidth = 24;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.font = 'bold 88px Georgia';
  g.textAlign = 'center';
  const words = STEAM[night].split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((`${line} ${w}`).trim().length > 9) {
      lines.push(line.trim());
      line = w;
    } else line = `${line} ${w}`;
  }
  lines.push(line.trim());
  lines.forEach((l, i) => {
    g.save();
    g.translate(256, 180 + i * 96);
    g.rotate(Math.sin(i * 1.7) * 0.06);
    g.strokeText(l, 0, 0);
    g.restore();
  });
  // Drips running down from the letters.
  g.lineWidth = 4;
  for (let i = 0; i < 14; i += 1) {
    const x = 60 + ((i * 97) % 390);
    const y = 160 + ((i * 53) % (lines.length * 96));
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.sin(i) * 4, y + 60 + (i % 5) * 30);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function dressUpstairs(group, colliders, hallGroup, hallColliders) {
  const bed = roomById('bedroom');
  const bath = roomById('bathroom');
  const y = LEVELS[bed.level].floor;
  const put = furnisher(group, colliders, bed.level, y);
  // The bedroom.
  put('iron_bed', 3.0, 11.25, Math.PI, { inset: 0.06 });
  put('wardrobe', 5.0, bed.z1 - 0.08 - 0.29, Math.PI);
  put('sideboard', bed.x0 + 0.08 + 0.25, 16.4, Math.PI / 2);
  put('armchair', 1.4, 13.0, 2.2);
  put('standard_lamp', 6.5, 17.3, 0.3, { collide: false });
  put('braided_rug', 3.3, 14.4, 1.2, { collide: false });
  const form = placePiece('dress_form', 3.0, y, 12.8, Math.PI);
  form.visible = false;
  group.add(form);
  stainWall(group, DAMP, 2.4, y + 2.2, bed.z0 + 0.08, 'north', 1.8, 1.6);
  // The bathroom.
  put('clawfoot_bath', 9.0, bath.z1 - 0.08 - 0.42, 0, { inset: 0.05 });
  put('basin', bath.x1 - 0.08 - 0.27, 15.2, -Math.PI / 2);
  const mirrorMat = new THREE.MeshStandardMaterial({ map: steamWriting(0), roughness: 0.15, metalness: 0.4 });
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), mirrorMat);
  mirror.position.set(bath.x1 - 0.1, y + 1.62, 15.2);
  mirror.rotation.y = -Math.PI / 2;
  mirror.userData.unpainted = true;
  group.add(mirror);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.7, 0.58), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.5, metalness: 0.5 }));
  frame.position.set(bath.x1 - 0.095, y + 1.62, 15.2);
  frame.userData.unpainted = true;
  group.add(frame);
  // The back stairs, up from the hall along its east wall.
  const steps = placePiece('cellar_steps', 10.45, 0, 10.2, Math.PI);
  steps.scale.y = 3.05 / 3.2;
  hallGroup.add(steps);
  hallColliders.push({ x0: 10.02, z0: 9.6, x1: 10.02, z1: 11.6, level: 'ground' });
  return { form, mirrorMat, steam: [0, 1, 2].map(steamWriting), wardrobe: { x: 5.0, z: 16.75 } };
}

/** Upstairs on night n: the words on the mirror, and the dress form at the foot of the bed. */
export function upstairsOnNight(parts, night) {
  parts.mirrorMat.map = parts.steam[night];
  parts.mirrorMat.needsUpdate = true;
  parts.form.visible = night >= 1;
  return night > 0;
}
