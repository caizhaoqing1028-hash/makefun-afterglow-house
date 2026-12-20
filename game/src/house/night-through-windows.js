// The night through the windows: a weak, cold light falls in at every window and lays a pale
// slab on the floor, enough to show the shapes of a room and leave its corners black. It is not
// your light: the paint does not drink it, and the Unlit is not kept out by it.
import * as THREE from 'three';
import { LEVELS, WINDOWS, roomById } from './house-plan.js';

export function lightTheWindows(scene) {
  const lights = [];
  for (const w of WINDOWS) {
    const room = roomById(w.room);
    const floor = LEVELS[room.level].floor;
    const out = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[w.side];
    const wallX = w.side === 'west' ? room.x0 : w.side === 'east' ? room.x1 : w.at;
    const wallZ = w.side === 'north' ? room.z0 : w.side === 'south' ? room.z1 : w.at;
    const light = new THREE.SpotLight(0x8ea4ad, w.small ? 3 : 9, 9, 0.75, 0.9, 1.6);
    light.position.set(wallX + out[0] * 1.6, floor + 3.1, wallZ + out[1] * 1.6);
    light.target.position.set(wallX - out[0] * 2.2, floor, wallZ - out[1] * 2.2);
    light.castShadow = false;
    scene.add(light);
    scene.add(light.target);
    lights.push(light);
  }
  return lights;
}
