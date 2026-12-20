// Wear and decay: the marks twenty years leave on a lived-in room. Damp runs down from the
// cornice, stains spread under windows. Each mark is a painted, transparent layer laid a hair
// off a wall, darkening what is under it, so the torch shows it and the paint still glows through.
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = new Map();

function decalMaterial(url) {
  if (cache.has(url)) return cache.get(url);
  const map = loader.load(url);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  cache.set(url, m);
  return m;
}

/**
 * Lays a decal `w`×`h` metres on a wall: `x, y, z` its centre, `facing` the side the wall faces
 * into the room ('north' wall faces +z, and so on), `flip` mirrors it so repeats differ.
 */
export function stainWall(group, url, x, y, z, facing, w, h, flip = false) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), decalMaterial(url));
  const yaw = { north: 0, south: Math.PI, west: Math.PI / 2, east: -Math.PI / 2 }[facing];
  mesh.rotation.y = yaw;
  if (flip) mesh.scale.x = -1;
  const push = 0.004;
  const n = { north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] }[facing];
  mesh.position.set(x + n[0] * push, y, z + n[1] * push);
  mesh.receiveShadow = true;
  mesh.userData.unpainted = true;
  group.add(mesh);
  return mesh;
}

export const DAMP = './assets/textures/decal-damp.png';
