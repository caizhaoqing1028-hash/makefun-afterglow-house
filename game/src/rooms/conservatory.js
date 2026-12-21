// The Conservatory: two walls of glass onto the night garden, a palm dead in its urn, pots of
// dry stalks on an iron stand, a wicker chair facing the dark, the potting bench. Its horror:
// glass holds no paint, so nothing you light here keeps its glow; and the panes are black
// mirrors. When the Unlit stands behind you in here, you can see it in the glass in front of
// you, faint, where it is not.
import * as THREE from 'three';
import { LEVELS, roomById } from '../house/house-plan.js';
import { furnisher } from './furniture-catalogue.js';

export const CONSERVATORY_MODELS = ['wicker_chair', 'dead_palm', 'plant_stand', 'potting_bench'];

export function dressConservatory(group, colliders) {
  const room = roomById('conservatory');
  const y = LEVELS[room.level].floor;
  const put = furnisher(group, colliders, room.level, y);
  put('dead_palm', 16.9, 1.15, 0.6, { inset: 0.2 });
  put('dead_palm', 12.0, 1.0, 2.2, { inset: 0.2, scale: 0.8 });
  put('plant_stand', 14.6, room.z0 + 0.45, 0, { inset: 0.05 });
  put('plant_stand', room.x1 - 0.45, 5.6, -Math.PI / 2, { inset: 0.05 });
  put('wicker_chair', 15.2, 3.4, 2.6);
  put('wicker_chair', 13.6, 4.4, -2.2);
  put('potting_bench', room.x0 + 0.08 + 0.29, 3.6, Math.PI / 2);
  // The chair's cushion and the bench's sack aside, everything here is glass, iron and dead wood.
  return { chair: group.children.find((c) => c.name === 'wicker_chair') };
}

/** On the last night the first wicker chair has been turned to face back into the house. */
export function conservatoryOnNight(parts, night) {
  if (parts.chair) parts.chair.rotation.y = night >= 2 ? -0.6 : 2.6;
  return night >= 2;
}

/**
 * The reflection in the glass: when the player is in the conservatory facing a glass wall and
 * the Unlit stands behind them, a faint copy of its card shows mirrored in the pane ahead.
 * `figure` is the Unlit's HalfSeenFigure; returns the update function.
 */
export function glassReflection(scene, figure) {
  const room = roomById('conservatory');
  const ghost = new THREE.Mesh(figure.geometry, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, color: 0x9ab7aa, fog: false }));
  ghost.visible = false;
  ghost.renderOrder = 3;
  scene.add(ghost);
  return (player, unlit, camera) => {
    ghost.visible = false;
    if (!unlit.active || player.level !== 'ground' || unlit.level !== 'ground') return;
    const inside = (p) => p.x > room.x0 && p.x < room.x1 && p.z > room.z0 && p.z < room.z1;
    if (!inside(player)) return;
    // Mirror the Unlit across whichever glass wall the player faces, if it is behind them.
    const towardNorth = -player.look.z;
    const towardEast = player.look.x;
    let mx;
    let mz;
    if (towardNorth > Math.abs(towardEast)) {
      mx = unlit.x;
      mz = 2 * room.z0 - unlit.z;
    } else if (towardEast > Math.abs(towardNorth)) {
      mx = 2 * room.x1 - unlit.x;
      mz = unlit.z;
    } else return;
    const behind = (unlit.x - player.x) * player.look.x + (unlit.z - player.z) * player.look.z < 0;
    const near = Math.hypot(unlit.x - player.x, unlit.z - player.z) < 7;
    if (!behind || !near) return;
    ghost.material.map = figure.material.map;
    ghost.material.opacity = 0.28;
    ghost.position.set(mx, LEVELS.ground.floor, mz);
    ghost.rotation.y = Math.atan2(camera.position.x - mx, camera.position.z - mz);
    ghost.visible = true;
  };
}
