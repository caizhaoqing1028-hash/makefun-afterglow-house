// The Cellar: down the steep steps from the shop's trapdoor. The coal boiler gone cold, its
// pipes running off into the dark; shelves of preserves, one jar smashed; barrels; and on the
// west wall the fuse board with its door hanging open. The floor is wet, so nothing you light
// here holds its glow and every step splashes. Its horror: the water is higher every night, and
// the dark down here is the deepest in the house until the fuse goes back in, when the bulb on
// its flex flickers on and, upstairs, the porch light shows under the front door.
import * as THREE from 'three';
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher } from './furniture-catalogue.js';

export const CELLAR_MODELS = ['boiler', 'fuse_box', 'preserve_shelves', 'barrel', 'cellar_steps', 'crate_stack'];

/** Standing water: dark sheets on the floor that catch the torch like black glass. */
function puddle(x, z, rx, rz, y) {
  const geo = new THREE.CircleGeometry(1, 28);
  const p = geo.attributes.position;
  for (let i = 1; i < p.count; i += 1) {
    const a = Math.atan2(p.getY(i), p.getX(i));
    const k = 1 + 0.18 * Math.sin(a * 3 + x) + 0.1 * Math.sin(a * 7 + z);
    p.setXY(i, p.getX(i) * k, p.getY(i) * k);
  }
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.88 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.004, z);
  mesh.scale.set(rx, rz, 1);
  mesh.receiveShadow = true;
  mesh.userData.unpainted = true;
  mesh.userData.base = [rx, rz];
  return mesh;
}

export function dressCellar(group, colliders) {
  const room = roomById('cellar');
  const y = LEVELS[room.level].floor;
  const put = furnisher(group, colliders, room.level, y);
  put('cellar_steps', 1.2, 15.5, Math.PI, { collide: false });
  put('fuse_box', room.x0 + 0.08 + 0.09, 12.0, Math.PI / 2, { y: 1.15, collide: false });
  put('boiler', 4.6, 16.3, Math.PI, { inset: 0.05 });
  put('preserve_shelves', 6.4, room.z0 + 0.08 + 0.21, 0);
  put('barrel', 8.3, 17.3, 0.3);
  put('barrel', 7.55, 17.45, 1.2);
  put('barrel', 8.1, 12.6, 0.9, { tip: Math.PI / 2, inset: 0.08 });
  put('crate_stack', 3.8, 9.65, 0.1);
  const puddles = [puddle(3.0, 12.2, 1.3, 0.9, y), puddle(5.6, 13.8, 1.0, 1.4, y), puddle(2.4, 10.2, 0.7, 0.5, y), puddle(6.9, 11.0, 0.8, 0.6, y)];
  for (const p of puddles) group.add(p);
  // The bulb on its flex, dark until the fuse is fitted.
  const flex = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 5), new THREE.MeshStandardMaterial({ color: 0x0c0c0c }));
  flex.position.set(4.0, y + LEVELS.cellar.ceiling - 0.3, 13.0);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0x8a8a84, roughness: 0.2, emissive: 0xe8f0ff, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), bulbMat);
  bulb.position.set(4.0, y + LEVELS.cellar.ceiling - 0.64, 13.0);
  const light = new THREE.PointLight(0xdfe8ff, 0, 7, 2);
  light.position.copy(bulb.position);
  light.position.y -= 0.08;
  group.add(flex, bulb, light);
  return { puddles, bulb: bulbMat, light, flicker: 0, lit: false, fuse: { x: 1.0, z: 12.0 }, key: { x: 6.9, y: y + 1.085, z: room.z0 + 0.3 } };
}

/** The cellar on night n: the water spreads further each night; the bulb is dark again. */
export function cellarOnNight(parts, night) {
  for (const p of parts.puddles) {
    const [rx, rz] = p.userData.base;
    p.scale.set(rx * (1 + night * 0.35), rz * (1 + night * 0.35), 1);
  }
  parts.lit = false;
  parts.light.intensity = 0;
  parts.bulb.emissiveIntensity = 0;
  return night > 0;
}

/** The fuse is in: the bulb stutters on. Call every frame; `lit` is set when the fuse goes in. */
export function cellarBulb(parts, dt) {
  if (!parts.lit) return;
  parts.flicker += dt;
  const on = parts.flicker > 1.2 || Math.sin(parts.flicker * 41) > 0.2;
  parts.light.intensity = on ? 2.2 : 0;
  parts.bulb.emissiveIntensity = on ? 2.5 : 0.1;
}
