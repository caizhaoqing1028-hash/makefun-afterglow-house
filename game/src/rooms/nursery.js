// The Nursery (the cover room). Story: Ivy's room, where she said a tall man stood in the corner
// and her father answered by painting the ceiling with stars that would never go out. A cot
// with an arched headboard, a rocking horse tipped on its side, letter blocks, a ball, a teddy,
// a bookshelf with a carousel music box on top, and her crayon drawing pinned by the cot.
// Its horror: the drawing is redrawn while you are away (a tall man appears in it, then stands
// by her bed), and the music box: wind it and the painted stars blaze for twenty seconds, free
// light, but the tune carries through the house to whatever hunts by light.
import { LEVELS, roomById } from '../house/house-plan.js';
import { footprintSegments, placePiece } from './furniture-catalogue.js';
import { changingPicture } from './story-pictures.js';
import { DAMP, cobwebs, fallenPlaster, peelingStrip, roomCorners, scatterPapers, stainWall } from './wear-and-decay.js';

export const NURSERY_STORY = {
  title: 'The Nursery',
  lines: [
    'Ivy said a tall man stood in the corner where the light did not reach.',
    'So Father painted every corner. He painted the ceiling with stars that would not go out.',
  ],
};

/** The painted states of Ivy's drawing (filled in as the art lands). */
export const DRAWING_STATES = ['./assets/pictures/drawing-family.jpg', './assets/pictures/drawing-tall-man.jpg', './assets/pictures/drawing-by-the-bed.jpg'];

export function dressNursery(group, colliders) {
  const room = roomById('nursery');
  const y = LEVELS[room.level].floor;
  const add = (piece, collide = true) => {
    group.add(piece);
    if (collide) colliders.push(...footprintSegments(piece, room.level));
    return piece;
  };
  // The cot against the east wall, its long side to the room; the shelf in the corner beside it.
  add(placePiece('cot', 6.3, y, 3.0, Math.PI / 2));
  // Ivy's wardrobe on the north wall: somewhere to hide.
  add(placePiece('wardrobe', 5.3, y, room.z0 + 0.08 + 0.29, 0));
  add(placePiece('braided_rug', 4.4, y, 3.3, 0.2), false);
  add(placePiece('bookshelf', 6.66, y, 0.85, -Math.PI / 2));
  add(placePiece('music_box', 6.7, y + 1.25, 0.85, 0.5), false);
  add(placePiece('teddy_bear', 6.2, y + 0.44, 3.2, -1.9), false);
  // The rocking horse, knocked over on its side in the middle of the floor.
  add(placePiece('rocking_horse', 4.55, y, 4.35, 2.1, { tip: Math.PI / 2 }));
  add(placePiece('letter_blocks', 4.7, y, 4.0, 0.5), false);
  add(placePiece('star_ball', 5.3, y, 4.95, 0), false);
  // The door, swung right back against the wall beside its frame.
  add(placePiece('panelled_door', 5.99, y, 5.83, Math.PI - 0.1), false);
  // Ivy's drawing pinned to the east wall beside the cot.
  const drawing = changingPicture(DRAWING_STATES, 0.42, 0.315, { curl: 0.012 });
  drawing.group.position.set(room.x1 - 0.1, y + 1.5, 4.55);
  drawing.group.rotation.y = -Math.PI / 2;
  group.add(drawing.group);
  // Twenty years of damp: down from the cornice by the window, over the cot, beside the door.
  stainWall(group, DAMP, 1.2, y + 2.05, room.z0 + 0.08, 'north', 1.7, 1.5);
  stainWall(group, DAMP, room.x1 - 0.08, y + 2.1, 1.7, 'east', 1.5, 1.4, true);
  stainWall(group, DAMP, 3.2, y + 2.1, room.z1 - 0.08, 'south', 1.8, 1.5, true);
  // Shut up twenty years: webs in every corner, the paper coming off over the cot, plaster down
  // by the door, and Father's pages dropped where the horse went over.
  cobwebs(group, roomCorners(room), y + LEVELS[room.level].ceiling, 1.0);
  peelingStrip(group, room.x1 - 0.08, y + 2.0, 3.9, 'east', 0.46, 0.95);
  peelingStrip(group, room.x1 - 0.08, y + 2.05, 2.05, 'east', 0.4, 0.85);
  fallenPlaster(group, { x0: 6.2, x1: 6.9, z0: 4.9, z1: 5.8 }, y, 3);
  scatterPapers(group, { x0: 3.7, x1: 5.6, z0: 3.6, z1: 5.5 }, y, 6, 5);
  scatterPapers(group, { x0: 4.9, x1: 5.85, z0: 2.3, z1: 4.2 }, y, 5, 9);
  add(placePiece('dining_chair', 1.5, y, 4.7, 0.9, { tip: Math.PI / 2, inset: 0.1 }));
  return {
    drawing,
    musicBox: { x: 6.6, y: y + 1.35, z: 0.85 },
    starCeiling: { x: 3.5, y: y + 2.7, z: 3, radius: 2.6 },
  };
}

/** What the nursery shows on a given night (0, 1, 2): the drawing has been redrawn. */
export function nurseryOnNight(parts, night) {
  parts.drawing.setState(night);
}
