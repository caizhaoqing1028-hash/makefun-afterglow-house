// The Clock Shop: the front room where Aurel Merrow mended clocks and painted their dials with
// the same green that is on every wall of the house. A counter of pocket watches under glass,
// his bench by the window with a movement still in pieces under the lamp, shelves of mantel
// clocks, two longcase clocks and a wall of dials that never agree. Its horror: every clock in
// here is ticking, until the Unlit comes near and they stop, the one nearest it first. The
// silence is the warning. On the second night they all read seven minutes past three, the hour
// the family was last seen; on the third they run backwards. The cellar trapdoor is here.
import * as THREE from 'three';
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher, placePiece } from './furniture-catalogue.js';
import { clockFace, TickingClocks } from './clock-faces.js';
import { DAMP, stainWall } from './wear-and-decay.js';

export const SHOP_MODELS = ['shop_counter', 'watch_bench', 'wall_clock_round', 'regulator_clock', 'mantel_clock', 'carriage_clock', 'shop_shelves', 'trapdoor', 'stool', 'longcase_clock', 'sideboard', 'crate_stack'];

/** Where each wall clock hangs: wall, metres along it, height of its centre (or base), scale. */
const WALL_CLOCKS = [
  ['west', 12.6, 2.12, 'round', 1.0], ['west', 12.62, 1.55, 'round', 0.72], ['west', 13.55, 1.02, 'regulator', 1.0],
  ['west', 16.25, 1.02, 'regulator', 1.0], ['west', 17.2, 2.05, 'round', 1.15], ['west', 17.25, 1.42, 'round', 0.7],
  ['east', 13.1, 1.95, 'round', 1.0], ['east', 16.7, 1.85, 'round', 1.25], ['east', 17.45, 1.3, 'round', 0.65],
  ['south', 1.2, 1.85, 'round', 1.1], ['south', 5.55, 1.02, 'regulator', 1.0], ['south', 6.45, 2.0, 'round', 0.7],
  ['north', 2.0, 2.45, 'round', 0.7],
];

/** The wall's inner face and the turn that makes a piece face into the room from it. */
function onWall(room, wall, along) {
  const t = 0.08;
  if (wall === 'west') return { x: room.x0 + t, z: along, yaw: Math.PI / 2 };
  if (wall === 'east') return { x: room.x1 - t, z: along, yaw: -Math.PI / 2 };
  if (wall === 'north') return { x: along, z: room.z0 + t, yaw: 0 };
  return { x: along, z: room.z1 - t, yaw: Math.PI };
}

export function dressClockShop(group, colliders, sound) {
  const room = roomById('shop');
  const y = LEVELS[room.level].floor;
  const put = furnisher(group, colliders, room.level, y);
  // The counter faces the door from the front hall; behind it, the workshop.
  put('shop_counter', 4.4, 15.6, Math.PI / 2);
  put('watch_bench', 0.4, 15.0, Math.PI / 2);
  put('stool', 1.08, 15.25, 0.4, { collide: false });
  put('shop_shelves', 4.75, 12.24, 0);
  put('longcase_clock', 3.2, 12.25, 0);
  put('longcase_clock', 6.45, 12.25, -0.05);
  put('trapdoor', 1.2, 16.8, 0, { collide: false });
  put('carriage_clock', 0.55, 14.6, 1.2, { y: 0.964, collide: false });

  const clocks = new TickingClocks(sound);
  let style = 0;
  for (const [wall, along, height, kind, scale] of WALL_CLOCKS) {
    const at = onWall(room, wall, along);
    const name = kind === 'round' ? 'wall_clock_round' : 'regulator_clock';
    const piece = placePiece(name, at.x, y, at.z, at.yaw, { lift: height, scale });
    if (kind === 'regulator') piece.position.add(new THREE.Vector3(Math.sin(at.yaw), 0, Math.cos(at.yaw)).multiplyScalar(0.075));
    group.add(piece);
    piece.updateMatrixWorld(true);
    if (kind === 'round') clocks.add(clockFace(piece, 0.148 * scale, [0, 0, 0.078 * scale], { style: style % 9 }));
    else clocks.add(clockFace(piece, 0.128, [0, 0.79, 0.058], { style: style % 9, pendulum: { top: 0.58, length: 0.36, z: 0.0 } }));
    style += 1;
  }
  // Mantel clocks waiting on the shelves for mending, and two more on the cabinet by the bench.
  const mantels = [[4.3, 12.27, 0.546, 0.1], [5.15, 12.27, 0.546, -0.15], [4.6, 12.27, 0.966, 0.05]].map(([x, z, lift, yaw]) => ({ x, z, lift, yaw }));
  put('sideboard', room.x0 + 0.08 + 0.25, 13.25, Math.PI / 2);
  mantels.push({ x: 0.36, z: 12.66, lift: 0.936, yaw: Math.PI / 2 + 0.1 }, { x: 0.36, z: 13.1, lift: 0.936, yaw: Math.PI / 2 - 0.12 });
  for (const m of mantels) {
    const piece = placePiece('mantel_clock', m.x, y, m.z, m.yaw, { lift: m.lift + 0.055 });
    group.add(piece);
    piece.updateMatrixWorld(true);
    clocks.add(clockFace(piece, 0.07, [0, 0.15, 0.072], { style: style % 9 }));
    style += 1;
  }
  // Crates of clocks sent in for mending, never collected, under the shop window.
  put('crate_stack', 2.0, 17.35, 0.15, { scale: 0.8 });
  stainWall(group, DAMP, 6.0, y + 2.1, room.z1 - 0.08, 'south', 1.6, 1.4);
  stainWall(group, DAMP, room.x0 + 0.08, y + 2.15, 16.8, 'west', 1.4, 1.3, true);
  return { clocks, trapdoor: { x: 1.2, z: 16.8 } };
}

/** The shop on night n: the clocks' hours (their own, then 3:07, then running backwards). */
export function clockShopOnNight(parts, night) {
  parts.clocks.setNight(night);
}
