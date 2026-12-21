// The passages between the rooms: the hall, with the loft ladder hanging from its hatch and a
// coat stand that is a man in the corner of your eye, and the front hall, with the half-moon
// table, the telephone, the letter nobody opened, and the front door: the way out. When the
// fuse goes back in on the last night, the porch light shows white in the cracks of the door.
import * as THREE from 'three';
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher, placePiece } from './furniture-catalogue.js';

export const PASSAGE_MODELS = ['runner_rug', 'coat_stand', 'hall_table', 'ladder'];

export function dressPassages(group, colliders) {
  const hall = roomById('hall');
  const entry = roomById('entry');
  const y = LEVELS.ground.floor;
  const put = furnisher(group, colliders, 'ground', y);
  put('runner_rug', 9.0, 9.0, 0, { collide: false });
  put('coat_stand', 7.5, 11.45, 0.4, { inset: 0.25 });
  put('runner_rug', 9.0, 15.0, 0, { collide: false });
  put('hall_table', entry.x0 + 0.08, 13.25, Math.PI / 2, { inset: 0.05 });
  // The loft ladder: hooked into the hatch, its foot on the hall floor.
  const ladder = placePiece('ladder', 10.35, y, 7.35, 0);
  ladder.children[0]?.rotation.set(-0.32, 0, 0);
  group.add(ladder);
  // Light in the cracks of the front door, for when the porch light is on.
  const crack = new THREE.MeshBasicMaterial({ color: 0xdfe8f0, transparent: true, opacity: 0 });
  const z = entry.z1 - 0.1;
  const bottom = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.03), crack);
  bottom.position.set(9, y + 0.015, z);
  bottom.rotation.y = Math.PI;
  const sides = [-0.57, 0.57].map((dx) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 2.2), crack);
    m.position.set(9 + dx, y + 1.1, z);
    m.rotation.y = Math.PI;
    return m;
  });
  const spill = new THREE.SpotLight(0xdfe8ff, 0, 6, 0.9, 0.8, 2);
  spill.position.set(9, y + 0.05, entry.z1 + 0.05);
  spill.target.position.set(9, y, entry.z1 - 3);
  group.add(bottom, ...sides, spill, spill.target);
  return { porch: { crack, spill }, hall };
}

/** The porch light: on once the fuse is fitted on the last night. */
export function porchLight(parts, on) {
  parts.porch.crack.opacity = on ? 0.95 : 0;
  parts.porch.spill.intensity = on ? 3 : 0;
}
