// The furniture catalogue: every model the rooms place, loaded once from game/assets/models/
// and cloned wherever a room asks for it. Pieces are placed by their footprint on the floor and
// a turn about the vertical, and can be tipped over (the rocking horse lies on its side).
import * as THREE from 'three';
import { readGlb } from '../assets/read-glb.js';

const loaded = new Map();

export const MODEL_NAMES = [
  'cot', 'rocking_horse', 'bookshelf', 'music_box', 'letter_blocks', 'star_ball', 'braided_rug', 'teddy_bear',
  'panelled_door', 'dining_chair', 'dining_table', 'wardrobe', 'longcase_clock', 'armchair', 'sideboard', 'iron_bed',
];

/** Loads every model in the catalogue (or the names given); missing ones are skipped. */
export async function loadCatalogue(names = MODEL_NAMES) {
  await Promise.all(names.map(async (name) => {
    if (loaded.has(name)) return;
    try {
      loaded.set(name, await readGlb(`./assets/models/${name}.glb`));
    } catch {
      loaded.set(name, null);
    }
  }));
}

/**
 * A copy of model `name` set on the floor at (x, floorY, z), turned `yaw` radians, optionally
 * tipped `tip` radians about its own length (lying on its side). Returns the group, or an empty
 * group if the model is not loaded.
 */
export function placePiece(name, x, floorY, z, yaw = 0, { tip = 0, lift = 0, scale = 1 } = {}) {
  const proto = loaded.get(name);
  const holder = new THREE.Group();
  holder.name = name;
  if (!proto) return holder;
  const copy = proto.clone(true);
  copy.scale.setScalar(scale);
  // Furniture was never painted: it stands dark against the glowing walls.
  copy.traverse((o) => {
    if (o.isMesh) o.userData.unpainted = true;
  });
  if (tip) {
    copy.rotation.x = tip;
    // Rest the tipped piece on the floor: drop it until its lowest point touches.
    copy.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(copy);
    copy.position.y -= box.min.y;
  }
  holder.add(copy);
  holder.position.set(x, floorY + lift, z);
  holder.rotation.y = yaw;
  return holder;
}

/**
 * A furnisher for one room: `put(name, x, z, yaw, opts)` places a piece on the room's floor
 * (opts.y lifts it, opts.collide = false lets you walk through it, opts.tip lays it over) and
 * adds its footprint to the walls the player slides along. Returns the placed group.
 */
export function furnisher(group, colliders, level, floorY) {
  return (name, x, z, yaw = 0, { y = 0, collide = true, tip = 0, scale = 1, inset = 0.02 } = {}) => {
    const piece = placePiece(name, x, floorY, z, yaw, { tip, lift: y, scale });
    group.add(piece);
    if (collide) colliders.push(...footprintSegments(piece, level, inset));
    return piece;
  };
}

/** The footprint of a placed piece as a collision box the walking code slides around. */
export function footprintSegments(holder, level, inset = 0.02) {
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  const x0 = box.min.x + inset;
  const x1 = box.max.x - inset;
  const z0 = box.min.z + inset;
  const z1 = box.max.z - inset;
  return [
    { x0, z0, x1, z1: z0, level },
    { x0: x1, z0, x1, z1, level },
    { x0: x1, z0: z1, x1: x0, z1, level },
    { x0, z0: z1, x1: x0, z1: z0, level },
  ];
}
