// How anything walks between rooms: a graph of rooms joined by their doors (and the ladder and
// stair between storeys), searched breadth-first, giving the next door to walk to. The things in
// the dark use it, and so does the floor plan when it draws a route.
import { ROOMS, STAIRS, doorPoints, roomAt } from './house-plan.js';

const DOORS = doorPoints();

/** Neighbours of each room: the room beyond and the point to pass through to reach it. */
const LINKS = new Map(ROOMS.map((r) => [r.id, []]));
for (const d of DOORS) {
  LINKS.get(d.a).push({ to: d.b, x: d.x, z: d.z, kind: 'door' });
  LINKS.get(d.b).push({ to: d.a, x: d.x, z: d.z, kind: 'door' });
}
for (const s of STAIRS) LINKS.get(s.room).push({ to: s.toRoom, x: s.x, z: s.z, kind: 'stair', exitX: s.tx, exitZ: s.tz });

/** The rooms to pass through from `from` to `to` (both ids), or null if unreachable. */
export function roomPath(from, to) {
  if (from === to) return [from];
  const prev = new Map([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    for (const link of LINKS.get(cur)) {
      if (prev.has(link.to)) continue;
      prev.set(link.to, cur);
      if (link.to === to) {
        const path = [to];
        let p = cur;
        while (p) {
          path.unshift(p);
          p = prev.get(p);
        }
        return path;
      }
      queue.push(link.to);
    }
  }
  return null;
}

/** The link to take out of room `from` toward room `to`. */
export function nextLink(from, to) {
  const path = roomPath(from, to);
  if (!path || path.length < 2) return null;
  return LINKS.get(from).find((l) => l.to === path[1]);
}

/** The room id at a point on a level. */
export function roomIdAt(x, z, level) {
  return roomAt(x, z, level)?.id ?? null;
}

export function linksOf(roomId) {
  return LINKS.get(roomId);
}

export { DOORS };

/**
 * The way through the house from one point to another, as points to walk to: every door or
 * stair on the way (a stair gives its foot and where it comes out), then the place itself.
 * Each point carries its storey. Null if there is no way.
 */
export function wayThrough(from, to) {
  const a = roomAt(from.x, from.z, from.level);
  const b = roomAt(to.x, to.z, to.level);
  if (!a || !b) return null;
  const path = roomPath(a.id, b.id);
  if (!path) return null;
  const levelOfRoom = (id) => ROOMS.find((r) => r.id === id).level;
  const points = [{ x: from.x, z: from.z, level: from.level }];
  for (let i = 0; i + 1 < path.length; i += 1) {
    const link = LINKS.get(path[i]).find((l) => l.to === path[i + 1]);
    points.push({ x: link.x, z: link.z, level: levelOfRoom(path[i]), stair: link.kind === 'stair' });
    if (link.kind === 'stair') points.push({ x: link.exitX, z: link.exitZ, level: levelOfRoom(path[i + 1]) });
  }
  points.push({ x: to.x, z: to.z, level: to.level });
  return points;
}
