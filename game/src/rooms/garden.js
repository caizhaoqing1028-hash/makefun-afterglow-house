// The Garden, out through the dining room's back door: a lawn gone to seed under fog, dead trees,
// sheets still pegged on the washing line, a bird bath of black water, a bench, the fence and
// beyond it nothing but night. Nothing out here holds the paint for long (wet grass), so out
// here you live on Father's tins. And the sheets on the line move when there is no wind.
import * as THREE from 'three';
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher } from './furniture-catalogue.js';
import { surfaceMaterial } from '../assets/surface-textures.js';
import { nightWindowMaterial } from '../assets/trim-materials.js';

export const GARDEN_MODELS = ['bare_tree', 'washing_line', 'bird_bath', 'garden_bench'];

/** A rectangle of wall facing +x at x, from z0..z1 and y0..y1. */
function eastFacing(x, z0, z1, y0, y1, material) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), material);
  m.rotation.y = Math.PI / 2;
  m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
  m.receiveShadow = true;
  return m;
}

export function dressGarden(group, colliders) {
  const garden = roomById('garden');
  const y = LEVELS.ground.floor;
  const put = furnisher(group, colliders, 'ground', y);
  // The back of the house, seen from the lawn: boards, the dining room's window and door, the
  // conservatory's glass (left open: you see into it), the wall above it all to the roof.
  const boards = surfaceMaterial('wall-attic').clone();
  boards.color = new THREE.Color(0.55, 0.55, 0.52);
  const x = garden.x0 + 0.1;
  const panels = [
    [0, 10, 0, 0.7], [0, 18, 2.8, 6.5],
    [10, 13.45, 0, 2.8], [14.55, 16.05, 0, 2.8], [17.15, 18, 0, 2.8],
    [13.45, 14.55, 0, 0.95], [13.45, 14.55, 2.15, 2.8], [16.05, 17.15, 2.15, 2.8],
  ];
  for (const [z0, z1, y0, y1] of panels) {
    const m = eastFacing(x, z0, z1, y + y0, y + y1, boards);
    m.userData.unpainted = true;
    group.add(m);
  }
  // The fence: pickets in a run along the three open sides.
  const picket = new THREE.BoxGeometry(0.08, 1.25, 0.025);
  const wood = surfaceMaterial('floor-boards-dark');
  const runs = [[[garden.x0, garden.z0], [garden.x1, garden.z0]], [[garden.x1, garden.z0], [garden.x1, garden.z1]], [[garden.x0, garden.z1], [garden.x1, garden.z1]]];
  const spots = [];
  for (const [[ax, az], [bx, bz]] of runs) {
    const len = Math.hypot(bx - ax, bz - az);
    for (let d = 0.06; d < len; d += 0.16) spots.push({ x: ax + ((bx - ax) * d) / len, z: az + ((bz - az) * d) / len, along: Math.abs(bx - ax) > 0.1, lean: Math.sin(d * 7.3) * 0.08 });
  }
  const fence = new THREE.InstancedMesh(picket, wood, spots.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  spots.forEach((p, i) => {
    q.setFromEuler(new THREE.Euler(p.along ? p.lean : 0, p.along ? 0 : Math.PI / 2, p.along ? 0 : p.lean));
    m4.compose(new THREE.Vector3(p.x, y + 0.62 - Math.abs(p.lean), p.z), q, new THREE.Vector3(1, 1, 1));
    fence.setMatrixAt(i, m4);
  });
  fence.castShadow = true;
  fence.receiveShadow = true;
  fence.userData.unpainted = true;
  group.add(fence);
  // Beyond the fence, the night: fog and the shapes of trees and roofs.
  const night = nightWindowMaterial(true);
  for (const [px, pz, w, turn] of [[garden.x1 + 3, 9, 26, -Math.PI / 2], [22, garden.z0 - 3, 14, 0], [22, garden.z1 + 3, 14, Math.PI]]) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, 7), night);
    back.position.set(px, y + 3.2, pz);
    back.rotation.y = turn;
    back.userData.unpainted = true;
    group.add(back);
  }
  // What stands in the garden.
  put('bare_tree', 24.6, 2.2, 0.4, { inset: 0.35 });
  put('bare_tree', 21.0, 12.4, 2.1, { inset: 0.4, scale: 0.85 });
  put('bare_tree', 25.0, 15.8, 4.0, { inset: 0.4, scale: 1.1 });
  const line = put('washing_line', 22.4, 7.0, Math.PI / 2 + 0.08, { collide: false });
  // Three sheets still pegged out: soft cloth hanging in folds, darker where the damp got in.
  const linen = new THREE.MeshStandardMaterial({ color: 0x9a978c, roughness: 0.95, side: THREE.DoubleSide, map: surfaceMaterial('plaster').map });
  const sheets = [[-1.5, 1.3, 1.45], [0.1, 1.5, 1.35], [1.65, 1.1, 1.25]].map(([along, w, h], i) => {
    const geo = new THREE.PlaneGeometry(w, h, 14, 12);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k += 1) {
      const u = p.getX(k);
      const v = p.getY(k);
      p.setZ(k, Math.sin(u * 7 + i) * 0.05 * (0.5 - v / h) + Math.sin(u * 15) * 0.012);
    }
    geo.computeVertexNormals();
    geo.translate(0, -h / 2, 0);
    const sheet = new THREE.Mesh(geo, linen);
    const sag = 1.88 + 0.16 * (Math.abs(along) / 2.6) ** 2;
    sheet.position.set(along, sag, -0.3);
    sheet.castShadow = true;
    sheet.userData.unpainted = true;
    line.add(sheet);
    return sheet;
  });
  put('bird_bath', 20.4, 4.0, 0);
  put('garden_bench', 24.9, 10.6, -Math.PI / 2);
  // The line's posts are solid; the sheets are only cloth.
  colliders.push({ x0: 22.2, z0: 4.4, x1: 22.6, z1: 4.4, level: 'ground' }, { x0: 22.4, z0: 9.6, x1: 22.6, z1: 9.6, level: 'ground' });
  return { line, sheets, sway: 0 };
}

/** The sheets on the line stir now and then, though nothing else moves. */
export function gardenStirs(parts, dt, stillNear) {
  parts.sway += dt * (stillNear ? 2.4 : 0.5);
  parts.sheets.forEach((sh, i) => {
    sh.rotation.x = Math.sin(parts.sway + i * 1.3) * (stillNear ? 0.22 : 0.05);
  });
}
