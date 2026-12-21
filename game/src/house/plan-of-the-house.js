// What the house plan draws: the rooms of each storey, its doorways (as gaps in the walls),
// the ladder and the stair, and the attic's eaves. Read from the same floor plan the house is
// built from, so the plan can never disagree with the walls.
import { LEVELS, ROOMS, STAIRS, doorPoints } from '../house/house-plan.js';
export { wayThrough } from './route-between-rooms.js';

export const PLAN_ROOMS = ROOMS.map((r) => ({ name: r.name, level: r.level, x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, outdoor: !!r.outdoor }));

export const DOORS_FOR_PLAN = doorPoints().map((d) => {
  const a = ROOMS.find((r) => r.id === d.a);
  const horizontal = Math.abs(d.z - a.z0) < 1e-6 || Math.abs(d.z - a.z1) < 1e-6;
  return { x: d.x, z: d.z, level: d.level, horizontal };
});

export const STAIR_MARKS = STAIRS.map((s) => ({
  x: s.x,
  z: s.z,
  level: ROOMS.find((r) => r.id === s.room).level,
  word: s.toRoom === 'attic' ? 'LADDER UP' : s.id === 'stairs-up' ? 'STAIRS UP' : s.toRoom === 'cellar' ? 'STAIR DOWN' : 'WAY DOWN',
}));

export const LEVEL_NAMES = { ground: 'ground floor', attic: 'upstairs', cellar: 'under the house' };

/** The attic's eaves, drawn as hatched bands where the roof is too low to stand. */
export const CEILING_GUIDES = {
  attic(g, X, Z, scale) {
    const room = ROOMS.find((r) => r.id === 'attic');
    const lv = LEVELS.attic;
    const half = (room.z1 - room.z0) / 2;
    const d = ((1.7 - lv.eaves) / (lv.ceiling - lv.eaves)) * half;
    g.strokeStyle = 'rgba(143,185,166,0.4)';
    for (const [z0, z1] of [[room.z0, room.z0 + d], [room.z1 - d, room.z1]]) {
      for (let x = room.x0; x < room.x1; x += 0.4) {
        g.beginPath();
        g.moveTo(X(x), Z(z1));
        g.lineTo(X(x + 0.4), Z(z0));
        g.stroke();
      }
    }
    void scale;
  },
};
