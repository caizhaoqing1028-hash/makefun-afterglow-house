// The floor plan of the Merrow house: a ground floor of six rooms and two passages, an attic
// above it under a pitched roof and a cellar below. Every wall, door, window and the rooms'
// own ceilings are read from this one table, so the house is data and the builders only turn
// it into meshes, collision lines and the cells the afterglow is kept in.

export const WALL_THICKNESS = 0.16;
export const DOOR_WIDTH = 1.1;
export const DOOR_HEIGHT = 2.15;

/** Storeys: the floor height of each, and how high its rooms stand. */
export const LEVELS = {
  cellar: { floor: -3.2, ceiling: 2.3 },
  ground: { floor: 0, ceiling: 2.8 },
  attic: { floor: 3.05, ceiling: 2.9, eaves: 0.55 },
};

/**
 * The rooms, each a rectangle in metres (x west to east, z north to south) on a level. The
 * eight story rooms are `counted`; the entry and the hall are passages between them.
 */
export const ROOMS = [
  { id: 'nursery', name: 'The Nursery', level: 'ground', x0: 0, x1: 7, z0: 0, z1: 6, walls: 'wall-nursery', floor: 'floor-boards', counted: true },
  { id: 'darkroom', name: 'The Darkroom', level: 'ground', x0: 7, x1: 11, z0: 0, z1: 6, walls: 'wall-darkroom', floor: 'floor-lino', counted: true },
  { id: 'conservatory', name: 'The Conservatory', level: 'ground', x0: 11, x1: 18, z0: 0, z1: 10, walls: 'wall-conservatory', floor: 'floor-tiles', counted: true, glass: ['north', 'east'], glassOpen: ['east'] },
  { id: 'parlour', name: 'The Parlour', level: 'ground', x0: 0, x1: 7, z0: 6, z1: 12, walls: 'wall-parlour', floor: 'floor-boards', counted: true },
  { id: 'hall', name: 'The Hall', level: 'ground', x0: 7, x1: 11, z0: 6, z1: 12, walls: 'wall-hall', floor: 'floor-boards-dark', counted: false },
  { id: 'dining', name: 'The Dining Room', level: 'ground', x0: 11, x1: 18, z0: 10, z1: 18, walls: 'wall-dining', floor: 'floor-boards', counted: true },
  { id: 'shop', name: 'The Clock Shop', level: 'ground', x0: 0, x1: 7, z0: 12, z1: 18, walls: 'wall-shop', floor: 'floor-boards-dark', counted: true },
  { id: 'entry', name: 'The Front Hall', level: 'ground', x0: 7, x1: 11, z0: 12, z1: 18, walls: 'wall-hall', floor: 'floor-entry', counted: false },
  { id: 'attic', name: 'The Attic', level: 'attic', x0: 0, x1: 11, z0: 0, z1: 10, walls: 'wall-attic', floor: 'floor-attic', counted: true, roof: 'pitched' },
  { id: 'cellar', name: 'The Cellar', level: 'cellar', x0: 0, x1: 9, z0: 9, z1: 18, walls: 'wall-cellar', floor: 'floor-cellar', counted: true, wet: true },
  { id: 'garden', name: 'The Garden', level: 'ground', x0: 18, x1: 26, z0: 0, z1: 18, walls: null, floor: 'floor-lawn', counted: true, wet: true, outdoor: true },
  { id: 'landing', name: 'The Landing', level: 'attic', x0: 7, x1: 11, z0: 10, z1: 14, walls: 'wall-hall', floor: 'floor-boards-dark', counted: false },
  { id: 'bedroom', name: "The Merrows' Bedroom", level: 'attic', x0: 0, x1: 7, z0: 10, z1: 18, walls: 'wall-parlour', floor: 'floor-boards', counted: true },
  { id: 'bathroom', name: 'The Bathroom', level: 'attic', x0: 7, x1: 11, z0: 14, z1: 18, walls: 'tiles-white', floor: 'floor-entry', counted: true },
  { id: 'paintroom', name: "Father's Paint Room", level: 'cellar', x0: 9, x1: 18, z0: 9, z1: 13.5, walls: 'wall-cellar', floor: 'floor-cellar', counted: true },
  { id: 'coalstore', name: 'The Coal Store', level: 'cellar', x0: 9, x1: 18, z0: 13.5, z1: 18, walls: 'wall-cellar', floor: 'floor-cellar', counted: true, wet: true },
];

/** Doors between rooms on one level: the two rooms and the door's centre on their shared wall. */
export const DOORS = [
  { a: 'entry', b: 'shop', at: 15 },
  { a: 'entry', b: 'dining', at: 15 },
  { a: 'entry', b: 'hall', at: 9 },
  { a: 'hall', b: 'parlour', at: 9 },
  { a: 'hall', b: 'conservatory', at: 8 },
  { a: 'hall', b: 'darkroom', at: 9 },
  { a: 'parlour', b: 'nursery', at: 5 },
  { a: 'parlour', b: 'shop', at: 2 },
  { a: 'dining', b: 'conservatory', at: 15.5 },
  { a: 'dining', b: 'garden', at: 16.6 },
  { a: 'landing', b: 'bedroom', at: 12 },
  { a: 'landing', b: 'bathroom', at: 9 },
  { a: 'cellar', b: 'paintroom', at: 11.2 },
  { a: 'cellar', b: 'coalstore', at: 15.2 },
  { a: 'paintroom', b: 'coalstore', at: 13.6 },
];

/**
 * Ways between levels: you stand at `from` in one room and come out at `to` in another,
 * facing `yaw`. The attic ladder hangs in the hall; the cellar stair drops from the shop.
 */
export const STAIRS = [
  { id: 'attic-ladder', room: 'hall', x: 10.35, z: 7.0, toRoom: 'attic', tx: 9.4, tz: 6.4, yaw: Math.PI / 2, label: 'climb the ladder' },
  { id: 'attic-down', room: 'attic', x: 10.2, z: 7.1, toRoom: 'hall', tx: 9.6, tz: 7.4, yaw: Math.PI, label: 'go down the ladder' },
  { id: 'stairs-up', room: 'hall', x: 10.4, z: 8.7, toRoom: 'landing', tx: 9.0, tz: 11.6, yaw: Math.PI / 2, label: 'climb the stairs' },
  { id: 'stairs-down', room: 'landing', x: 10.4, z: 11.2, toRoom: 'hall', tx: 9.6, tz: 8.7, yaw: Math.PI / 2, label: 'go down the stairs' },
  { id: 'cellar-trap', room: 'shop', x: 1.2, z: 16.8, toRoom: 'cellar', tx: 1.3, tz: 13.5, yaw: 0, label: 'go down to the cellar' },
  { id: 'cellar-up', room: 'cellar', x: 1.2, z: 13.85, toRoom: 'shop', tx: 2.0, tz: 16.6, yaw: -Math.PI / 2, label: 'climb to the shop' },
];

/** The front door, on the south wall of the front hall: the way out on the last night. */
export const FRONT_DOOR = { room: 'entry', side: 'south', at: 9 };

/** Windows on outside walls: room, side, centre (metres along the wall). */
export const WINDOWS = [
  { room: 'nursery', side: 'north', at: 2.4 },
  { room: 'nursery', side: 'west', at: 3 },
  { room: 'parlour', side: 'west', at: 9 },
  { room: 'shop', side: 'south', at: 3.5, wide: 2.4 },
  { room: 'shop', side: 'west', at: 15 },
  { room: 'dining', side: 'south', at: 14.5 },
  { room: 'dining', side: 'east', at: 14 },
  { room: 'attic', side: 'west', at: 4.5, small: true },
  { room: 'bedroom', side: 'west', at: 14 },
  { room: 'bathroom', side: 'east', at: 16, small: true },
];

export function roomRect(room) {
  return { x0: room.x0, x1: room.x1, z0: room.z0, z1: room.z1 };
}

export function roomById(id) {
  const room = ROOMS.find((r) => r.id === id);
  if (!room) throw new Error(`no room ${id}`);
  return room;
}

export function levelOf(room) {
  return LEVELS[room.level];
}

/** The room holding a point on a level, or null. */
export function roomAt(x, z, level = 'ground') {
  for (const room of ROOMS) {
    if (room.level !== level) continue;
    if (x >= room.x0 && x < room.x1 && z >= room.z0 && z < room.z1) return room;
  }
  return null;
}

/** The side of room `a` that touches room `b`, or null when they share no wall. */
export function sharedSide(a, b) {
  const eps = 1e-6;
  const overlapX = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > eps;
  const overlapZ = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > eps;
  if (overlapZ && Math.abs(a.x1 - b.x0) < eps) return 'east';
  if (overlapZ && Math.abs(a.x0 - b.x1) < eps) return 'west';
  if (overlapX && Math.abs(a.z1 - b.z0) < eps) return 'south';
  if (overlapX && Math.abs(a.z0 - b.z1) < eps) return 'north';
  return null;
}

export function opposite(side) {
  return { north: 'south', south: 'north', east: 'west', west: 'east' }[side];
}

/** Every opening on one side of a room, sorted along the wall: {along, width, bottom, top, kind, to}. */
export function openingsOnSide(room, side) {
  const openings = [];
  for (const door of DOORS) {
    if (door.a !== room.id && door.b !== room.id) continue;
    const other = roomById(door.a === room.id ? door.b : door.a);
    if (sharedSide(room, other) !== side) continue;
    openings.push({ along: door.at, width: DOOR_WIDTH, bottom: 0, top: DOOR_HEIGHT, kind: 'door', to: other.id });
  }
  if (FRONT_DOOR.room === room.id && FRONT_DOOR.side === side) {
    openings.push({ along: FRONT_DOOR.at, width: DOOR_WIDTH + 0.1, bottom: 0, top: DOOR_HEIGHT + 0.1, kind: 'front-door', to: null });
  }
  for (const w of WINDOWS) {
    if (w.room !== room.id || w.side !== side) continue;
    const width = w.wide ?? (w.small ? 0.7 : 1.1);
    const bottom = w.small ? 0.9 : room.id === 'shop' && w.wide ? 0.5 : 0.95;
    const top = w.small ? 1.5 : 2.15;
    openings.push({ along: w.at, width, bottom, top, kind: 'window', to: null });
  }
  return openings.sort((p, q) => p.along - q.along);
}

/** The doors of a room as world points with the room on the other side, for routes and the map. */
export function doorPoints() {
  return DOORS.map((d) => {
    const a = roomById(d.a);
    const b = roomById(d.b);
    const side = sharedSide(a, b);
    const horizontal = side === 'north' || side === 'south';
    const fixed = side === 'east' ? a.x1 : side === 'west' ? a.x0 : side === 'south' ? a.z1 : a.z0;
    return { a: d.a, b: d.b, x: horizontal ? d.at : fixed, z: horizontal ? fixed : d.at, level: a.level };
  });
}
