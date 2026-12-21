// The Attic: everything the family put away, under dust sheets, beneath the pitched roof. A
// wardrobe, a high chair and a long mirror under sheets; Lena's dressmaker's form; Ivy's
// grandmother's rocking chair; the steamer trunk; crates; the old iron bed. You stoop under the
// eaves and walk the ridge. Its horror: one of the sheeted shapes is not furniture. The Still
// One stands among them and moves only while you do. On the second night the dress form has
// turned to watch the hatch; on the third the rocking chair rocks whenever the Still One moves.
import { LEVELS, roomById } from '../house/house-plan.js';
import { HalfSeenFigure } from '../rules/one-thing-half-seen-in-the-dark.js';
import { furnisher } from './furniture-catalogue.js';
import { cobwebs, roomCorners, scatterPapers } from './wear-and-decay.js';

export const ATTIC_MODELS = ['sheeted_wardrobe', 'sheeted_chair', 'sheeted_mirror', 'steamer_trunk', 'dress_form', 'rocking_chair', 'crate_stack', 'iron_bed', 'hatch_frame', 'ladder'];

export function dressAttic(group, colliders) {
  const room = roomById('attic');
  const y = LEVELS[room.level].floor;
  const put = furnisher(group, colliders, room.level, y);
  // Tall things stand under the ridge (z = 5), low things toward the eaves.
  put('sheeted_wardrobe', 2.1, 6.0, 0.3, { inset: 0.12 });
  put('sheeted_mirror', 5.3, 4.3, -0.4, { inset: 0.1 });
  put('sheeted_chair', 6.8, 5.9, 2.4, { inset: 0.1 });
  const form = put('dress_form', 4.3, 6.4, 0.9, { inset: 0.15 });
  const rocker = put('rocking_chair', 3.3, 7.3, -0.5);
  put('steamer_trunk', 1.3, 3.4, 0.15);
  put('iron_bed', 7.0, 2.9, 0, { inset: 0.05 });
  put('crate_stack', 9.3, 2.7, -0.4);
  put('hatch_frame', 10.3, 6.55, 0, { collide: false });
  // Webs slung under the ridge and in the low corners, papers spilled from the trunk.
  cobwebs(group, [[1.4, 5.0, 1, 0], [5.6, 5.0, -1, 0], [9.2, 5.0, 1, 0]], y + LEVELS[room.level].ceiling, 1.1);
  cobwebs(group, roomCorners(room), y + LEVELS[room.level].eaves + 0.25, 0.55);
  scatterPapers(group, { x0: 1.6, x1: 3.2, z0: 3.6, z1: 5.0 }, y, 6, 31);
  scatterPapers(group, { x0: 5.6, x1: 7.6, z0: 6.4, z1: 7.8 }, y, 4, 33);
  return { form, rocker, rock: 0, rockPhase: 0, film: { x: 1.3, y: y + 0.57, z: 3.4 } };
}

/** The attic on night n: the dress form turns toward the hatch from the second night. */
export function atticOnNight(parts, night) {
  parts.form.rotation.y = night >= 1 ? 2.2 : 0.9;
  parts.night = night;
  return night >= 1;
}

/** Rocks the chair while the Still One is moving (from the third night). */
export function rockTheChair(parts, dt, stillMoving) {
  if (parts.night >= 2 && stillMoving) parts.rock = Math.min(1, parts.rock + dt * 2);
  else parts.rock = Math.max(0, parts.rock - dt * 0.4);
  parts.rockPhase += dt * 2.6;
  parts.rocker.children[0].rotation.x = Math.sin(parts.rockPhase) * 0.09 * parts.rock;
}

/**
 * The sheeted shapes painted on the same linen as the Still One (a high chair, a coat stand), so
 * that from across the attic nothing tells you which of them is the one that moves.
 */
export function sheetedShapes(scene, torchUniforms) {
  const floor = LEVELS.attic.floor;
  const shapes = [[2.6, 4.0, 0], [6.1, 4.95, 1], [8.3, 5.6, 0]].map(([x, z, pose]) => {
    const card = new HalfSeenFigure('decoy', 2.25, torchUniforms);
    card.setPose(pose, pose === 0 ? 0.92 : 1);
    scene.add(card.mesh);
    return { card, x, z };
  });
  return (camera, time) => {
    for (const s of shapes) s.card.place(s.x, floor, s.z, camera, time);
  };
}
