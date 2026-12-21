// The Parlour: two wingback chairs drawn up to a fire that went out twenty years ago, tea
// left on the table, the wireless in the corner, and over the mantel the family portrait
// Aurel had painted the year before. Its horror: the portrait is repainted while you are away.
// Night one, the three of them. Night two, something tall stands behind their chairs. Night
// three, its hand is on Ivy's shoulder and her father's face has been scrubbed out. The
// wireless hisses when the Unlit is in the house's dark, louder as it nears.
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher } from './furniture-catalogue.js';
import { changingPicture, drawnPortrait } from './story-pictures.js';
import { DAMP, stainWall } from './wear-and-decay.js';

export const PARLOUR_MODELS = ['fireplace', 'armchair', 'tea_table', 'standard_lamp', 'wireless', 'longcase_clock', 'candlestick'];

export const PORTRAIT_STATES = ['./assets/pictures/portrait.jpg', './assets/pictures/portrait-behind.jpg', './assets/pictures/portrait-hand.jpg'];

export function dressParlour(group, colliders) {
  const room = roomById('parlour');
  const y = LEVELS[room.level].floor;
  const put = furnisher(group, colliders, room.level, y);
  // The fireplace on the south wall, the chairs facing each other across its hearth.
  put('fireplace', 4.7, room.z1 - 0.08 - 0.2, Math.PI, { inset: 0.12 });
  put('armchair', 3.45, 10.3, Math.PI / 2 - 0.35);
  put('armchair', 5.95, 10.3, -Math.PI / 2 + 0.3);
  put('tea_table', 4.75, 9.55, 0.8);
  put('standard_lamp', 6.45, 11.35, 0.4, { collide: false });
  put('wireless', 0.08 + 0.2, 7.0, Math.PI / 2);
  put('longcase_clock', 0.08 + 0.16, 11.15, Math.PI / 2);
  put('candlestick', 4.05, 11.7, 0, { y: 1.13, collide: false });
  put('candlestick', 5.35, 11.7, 0, { y: 1.13, collide: false });
  // The portrait over the mantel, in a heavy frame.
  const portrait = changingPicture(PORTRAIT_STATES, 0.8, 1.0, { frame: true, fallback: drawnPortrait });
  portrait.group.position.set(4.7, y + 1.88, room.z1 - 0.1);
  portrait.group.rotation.y = Math.PI;
  group.add(portrait.group);
  stainWall(group, DAMP, 1.6, y + 2.05, room.z0 + 0.08, 'north', 1.8, 1.6);
  stainWall(group, DAMP, room.x0 + 0.08, y + 2.1, 10.6, 'west', 1.6, 1.4, true);
  return { portrait, wireless: { x: 0.35, y: y + 0.6, z: 7.0 } };
}

/** The parlour on night n: the portrait as it has been repainted. */
export function parlourOnNight(parts, night) {
  parts.portrait.setState(night);
}
