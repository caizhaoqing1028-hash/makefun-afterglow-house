// The Dining Room: supper laid on the long table and never eaten. Plates, the tureen with its
// lid off, candles burnt to stubs under the chandelier, the china cupboard, and the high
// backed chairs that block your beam so you have to walk the long way round. Its horror:
// four places were laid for a family of three, and every night there is another place. On the
// last night one of the chairs at the head has been pulled out and turned to face the door,
// as if someone got up from the table to meet you.
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher, placePiece } from './furniture-catalogue.js';
import { DAMP, brokenChina, cobwebs, fallenPlaster, peelingStrip, roomCorners, scatterPapers, stainWall } from './wear-and-decay.js';

export const DINING_MODELS = ['dining_table', 'dining_chair', 'sideboard', 'wardrobe', 'place_setting', 'tureen', 'candlestick', 'chandelier'];

const TABLE = { x: 14.6, z: 14.1, top: 0.8 };
/** Places by the night they are first laid: side ('w', 'e', 'n', 's') and where along the table. */
const PLACES = [
  { side: 'w', z: 13.45, night: 0 }, { side: 'e', z: 13.45, night: 0 }, { side: 'w', z: 14.75, night: 0 }, { side: 'n', night: 0 },
  { side: 'e', z: 14.75, night: 1 }, { side: 's', night: 2 },
];

function seat(place) {
  if (place.side === 'w') return { x: TABLE.x - 0.74, z: place.z, yaw: Math.PI / 2, set: { x: TABLE.x - 0.27, z: place.z } };
  if (place.side === 'e') return { x: TABLE.x + 0.74, z: place.z, yaw: -Math.PI / 2, set: { x: TABLE.x + 0.27, z: place.z } };
  if (place.side === 'n') return { x: TABLE.x, z: TABLE.z - 1.38, yaw: 0, set: { x: TABLE.x, z: TABLE.z - 0.88 } };
  return { x: TABLE.x, z: TABLE.z + 1.38, yaw: Math.PI, set: { x: TABLE.x, z: TABLE.z + 0.88 } };
}

export function dressDiningRoom(group, colliders) {
  const room = roomById('dining');
  const y = LEVELS[room.level].floor;
  const put = furnisher(group, colliders, room.level, y);
  put('dining_table', TABLE.x, TABLE.z, Math.PI / 2, { inset: 0.1 });
  const settings = [];
  for (const place of PLACES) {
    const s = seat(place);
    put('dining_chair', s.x, s.z, s.yaw, { inset: 0.05 });
    const setting = placePiece('place_setting', s.set.x, y, s.set.z, s.yaw + Math.PI, { lift: TABLE.top });
    group.add(setting);
    settings.push({ mesh: setting, night: place.night });
  }
  // The chair at the head, pulled out and turned to the door on the last night.
  const head = seat({ side: 'n' });
  const pulled = placePiece('dining_chair', head.x - 0.45, y, head.z - 0.5, 2.3);
  pulled.visible = false;
  group.add(pulled);
  put('tureen', TABLE.x, TABLE.z, 0.4, { y: TABLE.top, collide: false });
  put('candlestick', TABLE.x - 0.05, TABLE.z - 0.6, 0, { y: TABLE.top, collide: false });
  put('candlestick', TABLE.x + 0.05, TABLE.z + 0.6, 0, { y: TABLE.top, collide: false });
  put('chandelier', TABLE.x, TABLE.z, 0.3, { y: 2.3, collide: false });
  put('sideboard', room.x0 + 0.08 + 0.26, 12.35, Math.PI / 2);
  put('candlestick', room.x0 + 0.34, 11.9, 0, { y: 0.94, collide: false });
  put('wardrobe', 12.5, room.z0 + 0.08 + 0.3, 0);
  // A chair knocked over in the corner.
  put('dining_chair', 12.3, 16.9, 0.7, { tip: Math.PI / 2, inset: 0.1 });
  stainWall(group, DAMP, 17.0, y + 2.1, room.z1 - 0.08, 'south', 1.7, 1.5);
  stainWall(group, DAMP, room.x1 - 0.08, y + 2.15, 11.4, 'east', 1.5, 1.4, true);
  // Twenty years shut: webs in the corners and on the chandelier, letters fallen from the
  // sideboard, plaster down by the window.
  cobwebs(group, roomCorners(room), y + LEVELS[room.level].ceiling, 1.1);
  cobwebs(group, [[TABLE.x + 0.35, TABLE.z + 0.2, -1, -0.4], [TABLE.x - 0.4, TABLE.z - 0.3, 1, 0.5]], y + 2.75, 0.7);
  scatterPapers(group, { x0: 12.0, x1: 14.2, z0: 15.6, z1: 17.6 }, y, 6, 21);
  scatterPapers(group, { x0: 15.5, x1: 17.4, z0: 10.5, z1: 12.0 }, y, 4, 23);
  fallenPlaster(group, { x0: 16.6, x1: 17.8, z0: 16.4, z1: 17.8 }, y, 25);
  peelingStrip(group, room.x1 - 0.08, y + 2.0, 13.2, 'east', 0.5, 1.0);
  // A place that was knocked off the table: the plate and cup in pieces by the table's foot.
  brokenChina(group, { x0: 13.4, x1: 14.3, z0: 15.0, z1: 15.7 }, y, 41);
  return { settings, pulled, headChair: group.children.find((c) => c.name === 'dining_chair' && Math.abs(c.position.z - head.z) < 0.01) };
}

/** The table on night n: one more place laid each night; on the last, the head chair is up. */
export function diningRoomOnNight(parts, night) {
  for (const s of parts.settings) s.mesh.visible = s.night <= night;
  parts.pulled.visible = night >= 2;
  if (parts.headChair) parts.headChair.visible = night < 2;
  return night > 0;
}
