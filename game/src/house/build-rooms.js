// Turns the floor plan into the house you walk through: every room's floor, ceiling and walls
// cut around its doors and windows, wainscot under a chair rail, skirting, cornice, casings,
// the conservatory's glass, the attic's pitched roof and the cellar's brick. It also returns
// the collision lines the walking code slides along, so what you see and what stops you are
// built from the same edges.
import * as THREE from 'three';
import { DOOR_HEIGHT, ROOMS, WALL_THICKNESS, levelOf, openingsOnSide } from './house-plan.js';
import { surfaceMaterial } from '../assets/surface-textures.js';
import { glassMaterial, nightWindowMaterial, trimMaterial } from '../assets/trim-materials.js';

const HALF_WALL = WALL_THICKNESS / 2;

/** What each room lines its lower wall with, and how high. */
const LOWER_WALL = {
  darkroom: { set: 'wall-darkroom', top: 0.95 },
  conservatory: { set: 'wall-conservatory', top: 0.7 },
  shop: { set: 'wall-shop', top: 2.8 },
  attic: { set: 'wall-attic', top: 3 },
  cellar: { set: 'wall-cellar', top: 3 },
  paintroom: { set: 'wall-cellar', top: 3 },
  coalstore: { set: 'wall-cellar', top: 3 },
};

/** A rectangle on a wall facing into the room; `a0..a1` along the wall, `y0..y1` above `base`. */
function wallQuad(rect, side, a0, a1, y0, y1, base) {
  const g = new THREE.BufferGeometry();
  const Y0 = base + y0;
  const Y1 = base + y1;
  let p;
  let n;
  if (side === 'north') {
    const z = rect.z0 + HALF_WALL;
    p = [a0, Y0, z, a1, Y0, z, a1, Y1, z, a0, Y1, z];
    n = [0, 0, 1];
  } else if (side === 'south') {
    const z = rect.z1 - HALF_WALL;
    p = [a1, Y0, z, a0, Y0, z, a0, Y1, z, a1, Y1, z];
    n = [0, 0, -1];
  } else if (side === 'west') {
    const x = rect.x0 + HALF_WALL;
    p = [x, Y0, a1, x, Y0, a0, x, Y1, a0, x, Y1, a1];
    n = [1, 0, 0];
  } else {
    const x = rect.x1 - HALF_WALL;
    p = [x, Y0, a0, x, Y0, a1, x, Y1, a1, x, Y1, a0];
    n = [-1, 0, 0];
  }
  const flip = side === 'south' || side === 'west';
  const u0 = flip ? a1 : a0;
  const u1 = flip ? a0 : a1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, y0, u1, y0, u1, y1, u0, y1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** A flat horizontal rectangle (floor faces up, ceiling faces down), UVs in metres. */
function flatQuad(x0, x1, z0, z1, y, up) {
  const g = new THREE.BufferGeometry();
  const p = up ? [x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0] : [x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1];
  const nY = up ? 1 : -1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, nY, 0, 0, nY, 0, 0, nY, 0, 0, nY, 0], 3));
  const uv = up ? [x0, z1, x1, z1, x1, z0, x0, z0] : [x0, z0, x1, z0, x1, z1, x0, z1];
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** A box laid along a wall: skirting, rails, cornice. */
function alongWallBox(rect, side, a0, a1, y0, y1, depth, base) {
  const len = a1 - a0;
  const horizontal = side === 'north' || side === 'south';
  const box = new THREE.BoxGeometry(horizontal ? len : depth, y1 - y0, horizontal ? depth : len);
  const mid = (a0 + a1) / 2;
  const y = base + (y0 + y1) / 2;
  if (side === 'north') box.translate(mid, y, rect.z0 + HALF_WALL + depth / 2);
  else if (side === 'south') box.translate(mid, y, rect.z1 - HALF_WALL - depth / 2);
  else if (side === 'west') box.translate(rect.x0 + HALF_WALL + depth / 2, y, mid);
  else box.translate(rect.x1 - HALF_WALL - depth / 2, y, mid);
  return box;
}

/** The spans of a wall left solid between its openings at height `y`. */
function solidSpans(start, end, openings, y) {
  const spans = [];
  let cursor = start;
  for (const o of openings) {
    if (y < o.bottom || y >= o.top) continue;
    const a = o.along - o.width / 2;
    const b = o.along + o.width / 2;
    if (a > cursor) spans.push([cursor, a]);
    cursor = Math.max(cursor, b);
  }
  if (cursor < end) spans.push([cursor, end]);
  return spans;
}

function shadowed(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Height of the room's ceiling above its floor at a point (the attic slopes to its eaves). */
export function ceilingAt(room, x, z) {
  const lv = levelOf(room);
  if (room.roof !== 'pitched') return lv.ceiling;
  const half = (room.z1 - room.z0) / 2;
  const fromEdge = Math.min(z - room.z0, room.z1 - z);
  return lv.eaves + (lv.ceiling - lv.eaves) * Math.max(0, Math.min(1, fromEdge / half));
}

/**
 * One side of a room: the wall face in bands cut around openings, its trims, its openings'
 * casings, and the collision segments along it.
 */
function buildSide(room, side, group, collision) {
  const rect = room;
  const lv = levelOf(room);
  const base = lv.floor;
  const horizontal = side === 'north' || side === 'south';
  const start = (horizontal ? rect.x0 : rect.z0) + HALF_WALL;
  const end = (horizontal ? rect.x1 : rect.z1) - HALF_WALL;
  const openings = openingsOnSide(room, side);
  const pitched = room.roof === 'pitched';
  const wallTop = pitched && horizontal ? lv.eaves : pitched ? lv.ceiling : lv.ceiling;
  const lower = LOWER_WALL[room.id] ?? { set: 'wainscot', top: 0.95 };
  const upperMat = surfaceMaterial(room.walls);
  const lowerMat = surfaceMaterial(lower.set);
  const glass = room.glass?.includes(side);

  if (glass) {
    buildGlassWall(room, side, start, end, group, openings);
  } else {
    const cuts = new Set([0, Math.min(lower.top, wallTop), wallTop]);
    for (const o of openings) {
      cuts.add(o.bottom);
      cuts.add(Math.min(o.top, wallTop));
    }
    const ys = [...cuts].filter((y) => y >= 0 && y <= wallTop).sort((a, b) => a - b);
    for (let i = 0; i < ys.length - 1; i += 1) {
      const y0 = ys[i];
      const y1 = ys[i + 1];
      if (y1 - y0 < 1e-3) continue;
      const mat = y1 <= lower.top + 1e-3 ? lowerMat : upperMat;
      for (const [a0, a1] of solidSpans(start, end, openings, (y0 + y1) / 2)) {
        const mesh = new THREE.Mesh(wallQuad(rect, side, a0, a1, y0, y1, base), mat);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    if (pitched && !horizontal) buildGable(room, side, group);
  }

  // Trims: skirting and chair rail stop at doors; a cornice runs under a flat ceiling.
  const trim = trimMaterial(room.level === 'cellar' ? 'jamb' : 'painted-wood');
  if (!glass && room.level !== 'cellar') {
    for (const [a0, a1] of solidSpans(start, end, openings, 0.05)) {
      group.add(shadowed(new THREE.Mesh(alongWallBox(rect, side, a0, a1, 0, 0.16, 0.025, base), trim)));
    }
    if (lower.top < wallTop - 0.1) {
      for (const [a0, a1] of solidSpans(start, end, openings, lower.top)) {
        group.add(shadowed(new THREE.Mesh(alongWallBox(rect, side, a0, a1, lower.top - 0.03, lower.top + 0.03, 0.035, base), trim)));
      }
    }
    if (!pitched) group.add(shadowed(new THREE.Mesh(alongWallBox(rect, side, start, end, wallTop - 0.12, wallTop, 0.08, base), trim)));
  }

  for (const o of openings) buildOpening(rect, side, o, group, base);

  const doors = openings.filter((o) => o.kind === 'door');
  for (const [a0, a1] of solidSpans(start, end, doors, 0.5)) {
    if (horizontal) {
      const z = side === 'north' ? rect.z0 + HALF_WALL : rect.z1 - HALF_WALL;
      collision.push({ x0: a0, z0: z, x1: a1, z1: z, level: room.level });
    } else {
      const x = side === 'west' ? rect.x0 + HALF_WALL : rect.x1 - HALF_WALL;
      collision.push({ x0: x, z0: a0, x1: x, z1: a1, level: room.level });
    }
  }
}

/** The triangle of an attic's end wall above its eaves, up to the ridge. */
function buildGable(room, side, group) {
  const lv = levelOf(room);
  const x = side === 'west' ? room.x0 + HALF_WALL : room.x1 - HALF_WALL;
  const zm = (room.z0 + room.z1) / 2;
  const y0 = lv.floor + lv.eaves;
  const y1 = lv.floor + lv.ceiling;
  const g = new THREE.BufferGeometry();
  const p = [x, y0, room.z0, x, y0, room.z1, x, y1, zm];
  const n = side === 'west' ? [1, 0, 0] : [-1, 0, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(side === 'west' ? [p[3], p[4], p[5], p[0], p[1], p[2], p[6], p[7], p[8]] : p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(side === 'west' ? [room.z1, lv.eaves, room.z0, lv.eaves, zm, lv.ceiling] : [room.z0, lv.eaves, room.z1, lv.eaves, zm, lv.ceiling], 2));
  const mesh = new THREE.Mesh(g, surfaceMaterial(room.walls));
  mesh.receiveShadow = true;
  group.add(mesh);
}

/** A glazed wall: a low brick sill wall, then a grid of glass panes in painted frames. */
function buildGlassWall(room, side, start, end, group, openings) {
  const lv = levelOf(room);
  const base = lv.floor;
  const sill = 0.7;
  for (const [a0, a1] of solidSpans(start, end, openings, 0.3)) {
    group.add(shadowed(new THREE.Mesh(wallQuad(room, side, a0, a1, 0, sill, base), surfaceMaterial('wall-conservatory'))));
  }
  const frame = trimMaterial('painted-wood');
  const len = end - start;
  const bays = Math.max(2, Math.round(len / 1.2));
  const pane = new THREE.Group();
  for (let i = 0; i <= bays; i += 1) {
    const a = start + (len * i) / bays;
    group.add(shadowed(new THREE.Mesh(alongWallBox(room, side, a - 0.04, a + 0.04, sill, lv.ceiling, 0.08, base), frame)));
  }
  for (const y of [sill, sill + 0.05, 1.6, lv.ceiling - 0.08]) {
    group.add(shadowed(new THREE.Mesh(alongWallBox(room, side, start, end, y, y + 0.06, 0.09, base), frame)));
  }
  const glassFace = new THREE.Mesh(wallQuad(room, side, start, end, sill, lv.ceiling, base), glassMaterial());
  pane.add(glassFace);
  // Where the glass looks onto the garden, you see the garden itself; elsewhere, the night.
  if (room.glassOpen?.includes(side)) {
    group.add(pane);
    return;
  }
  const night = new THREE.Mesh(wallQuad(room, side, start, end, sill, lv.ceiling, base), nightWindowMaterial(true));
  const push = 0.12;
  if (side === 'north') night.position.z -= push;
  if (side === 'south') night.position.z += push;
  if (side === 'west') night.position.x -= push;
  if (side === 'east') night.position.x += push;
  pane.add(night);
  group.add(pane);
}

/** A point on the wall line of `side`, `along` metres along it, `off` metres into the room. */
function onWall(rect, side, along, y, off) {
  if (side === 'north') return new THREE.Vector3(along, y, rect.z0 + HALF_WALL + off);
  if (side === 'south') return new THREE.Vector3(along, y, rect.z1 - HALF_WALL - off);
  if (side === 'west') return new THREE.Vector3(rect.x0 + HALF_WALL + off, y, along);
  return new THREE.Vector3(rect.x1 - HALF_WALL - off, y, along);
}

const SIDE_YAW = { north: 0, south: Math.PI, west: Math.PI / 2, east: -Math.PI / 2 };

/** Door casings and jambs, or a window's recess, frame, sill, glass and the night beyond. */
function buildOpening(rect, side, o, group, base) {
  const trim = trimMaterial('painted-wood');
  const casing = new THREE.Group();
  casing.position.copy(onWall(rect, side, o.along, base, 0));
  casing.rotation.y = SIDE_YAW[side];
  group.add(casing);
  const w = o.width;
  const add = (geo, x, y, z, mat = trim) => {
    const m = shadowed(new THREE.Mesh(geo, mat));
    m.position.set(x, y, z);
    casing.add(m);
    return m;
  };
  const archW = 0.09;
  add(new THREE.BoxGeometry(archW, o.top - o.bottom + archW, 0.03), -w / 2 - archW / 2, (o.bottom + o.top + archW) / 2, 0.015);
  add(new THREE.BoxGeometry(archW, o.top - o.bottom + archW, 0.03), w / 2 + archW / 2, (o.bottom + o.top + archW) / 2, 0.015);
  add(new THREE.BoxGeometry(w + archW * 2, archW, 0.035), 0, o.top + archW / 2, 0.017);
  const jamb = trimMaterial('jamb');
  add(new THREE.BoxGeometry(0.02, o.top - o.bottom, WALL_THICKNESS), -w / 2 - 0.01, (o.bottom + o.top) / 2, -HALF_WALL, jamb);
  add(new THREE.BoxGeometry(0.02, o.top - o.bottom, WALL_THICKNESS), w / 2 + 0.01, (o.bottom + o.top) / 2, -HALF_WALL, jamb);
  add(new THREE.BoxGeometry(w, 0.02, WALL_THICKNESS), 0, o.top + 0.01, -HALF_WALL, jamb);
  if (o.kind === 'window') {
    add(new THREE.BoxGeometry(w, 0.02, WALL_THICKNESS), 0, o.bottom - 0.01, -HALF_WALL, jamb);
    add(new THREE.BoxGeometry(w + 0.16, 0.04, 0.14), 0, o.bottom - 0.02, 0.05);
    const night = new THREE.Mesh(new THREE.PlaneGeometry(w, o.top - o.bottom), nightWindowMaterial());
    night.position.set(0, (o.bottom + o.top) / 2, -WALL_THICKNESS - 0.02);
    casing.add(night);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, o.top - o.bottom), glassMaterial());
    glass.position.set(0, (o.bottom + o.top) / 2, -WALL_THICKNESS + 0.03);
    casing.add(glass);
    add(new THREE.BoxGeometry(0.04, o.top - o.bottom, 0.04), 0, (o.bottom + o.top) / 2, -WALL_THICKNESS + 0.05);
    add(new THREE.BoxGeometry(w, 0.05, 0.05), 0, (o.bottom + o.top) / 2, -WALL_THICKNESS + 0.05);
  }
  if (o.kind === 'front-door') {
    const leaf = add(new THREE.BoxGeometry(w, o.top, 0.05), 0, o.top / 2, -HALF_WALL, trimMaterial('dark-wood'));
    leaf.name = 'front-door';
  }
}

/** The attic's roof: two sloping planes of boards from the eaves to the ridge, with rafters. */
function buildPitchedRoof(room, group) {
  const lv = levelOf(room);
  const zm = (room.z0 + room.z1) / 2;
  const eaveY = lv.floor + lv.eaves;
  const ridgeY = lv.floor + lv.ceiling;
  const mat = surfaceMaterial('rafters');
  for (const [za, zb] of [[room.z0, zm], [room.z1, zm]]) {
    const g = new THREE.BufferGeometry();
    const p = [room.x0, eaveY, za, room.x1, eaveY, za, room.x1, ridgeY, zb, room.x0, ridgeY, zb];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const slope = Math.hypot(zb - za, ridgeY - eaveY);
    g.setAttribute('uv', new THREE.Float32BufferAttribute([room.x0, 0, room.x1, 0, room.x1, slope, room.x0, slope], 2));
    g.setIndex(za < zm ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    const roof = new THREE.Mesh(g, mat);
    roof.receiveShadow = true;
    group.add(roof);
    // Rafters every 0.6 m, standing proud of the boards.
    const len = slope;
    const tilt = Math.atan2(ridgeY - eaveY, Math.abs(zb - za));
    for (let x = room.x0 + 0.3; x < room.x1; x += 0.6) {
      const r = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, len), trimMaterial('dark-wood')));
      r.position.set(x, (eaveY + ridgeY) / 2 - 0.07, (za + zb) / 2);
      r.rotation.x = za < zm ? tilt : -tilt;
      group.add(r);
    }
  }
  const ridge = shadowed(new THREE.Mesh(new THREE.BoxGeometry(room.x1 - room.x0, 0.2, 0.12), trimMaterial('dark-wood')));
  ridge.position.set((room.x0 + room.x1) / 2, ridgeY - 0.12, zm);
  group.add(ridge);
}

/**
 * Builds every room. Returns the scene group, the collision segments (each tagged with its
 * level), and each room's own group so a room can change between nights.
 */
export function buildRooms() {
  const group = new THREE.Group();
  group.name = 'house';
  const collision = [];
  const roomGroups = new Map();
  for (const room of ROOMS) {
    const lv = levelOf(room);
    const rg = new THREE.Group();
    rg.name = room.id;
    const floor = new THREE.Mesh(flatQuad(room.x0, room.x1, room.z0, room.z1, lv.floor, true), surfaceMaterial(room.floor));
    floor.receiveShadow = true;
    floor.name = 'floor';
    rg.add(floor);
    if (room.outdoor) {
      // Out of doors: no ceiling, no walls of its own; the fence at its edges stops you.
      for (const [x0, z0, x1, z1] of [[room.x0, room.z0, room.x1, room.z0], [room.x1, room.z0, room.x1, room.z1], [room.x0, room.z1, room.x1, room.z1]]) {
        collision.push({ x0, z0, x1, z1, level: room.level });
      }
      group.add(rg);
      roomGroups.set(room.id, rg);
      continue;
    }
    if (room.roof === 'pitched') buildPitchedRoof(room, rg);
    else {
      const ceiling = new THREE.Mesh(flatQuad(room.x0, room.x1, room.z0, room.z1, lv.floor + lv.ceiling, false), surfaceMaterial(room.level === 'cellar' ? 'wall-cellar' : 'plaster'));
      ceiling.receiveShadow = true;
      rg.add(ceiling);
    }
    for (const side of ['north', 'south', 'east', 'west']) buildSide(room, side, rg, collision);
    // The attic's low eaves are walls to walk into: no one stands where the roof is under 1.7 m.
    if (room.roof === 'pitched') {
      const half = (room.z1 - room.z0) / 2;
      const d = ((1.7 - lv.eaves) / (lv.ceiling - lv.eaves)) * half;
      collision.push({ x0: room.x0, z0: room.z0 + d, x1: room.x1, z1: room.z0 + d, level: room.level });
      collision.push({ x0: room.x0, z0: room.z1 - d, x1: room.x1, z1: room.z1 - d, level: room.level });
    }
    group.add(rg);
    roomGroups.set(room.id, rg);
  }
  return { group, collision, roomGroups, doorHeight: DOOR_HEIGHT };
}
