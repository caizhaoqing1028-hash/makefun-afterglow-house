// Labels on what you can see in the dark: each thing on your storey that is in sight gets its
// name, its distance and the one rule it lives by, pinned beside it on the screen. On the first
// night the floor your beam has charged gets a label too, to teach the rule: how long until it is
// spent and the Unlit may stand there. The readout draws them (ResourceReadout.tagThings).
import * as THREE from 'three';
import { SPENT } from '../rules/afterglow-fades-behind-you.js';
import { playerCanSee } from '../rules/corners-hide-what-is-around-them.js';

/** What each thing is called on screen, the rule under its name, and the height of its head. */
function thingLabels({ unlit, moth, listener, stillOne }, sideLearned) {
  return [
    [unlit, 'THE UNLIT · HALF SEEN', `it stands only where your light has faded${sideLearned ? '<br>and comes from the side you leave dark' : ''}`, 1.9],
    [moth, 'THE MOTH', 'it drinks the brightest light', 1.5],
    [listener, 'THE LISTENER', 'blind · it hears every step', 1.0],
    [stillOne, 'A SHEET?', 'one of them moves when you do', 1.7],
  ];
}

const toScreen = (v, dx, dy) => ({ sx: ((v.x + 1) / 2) * window.innerWidth + dx, sy: ((1 - v.y) / 2) * window.innerHeight + dy });

/**
 * The labels for this frame, in screen pixels: [{name, rule, distance, sx, sy, lit}]. `things` are
 * the four threats, `levels` the storeys' floor heights, `sideLearned` whether it has learned the
 * side you leave dark.
 */
export function labelWhatYouCanSee({ camera, glow, player, levels, things, sideLearned, teach = true, daubs = [] }) {
  const seen = [];
  // Father's paint, daubed and still wet: what it is for, and how long it lasts.
  for (const d of daubs) {
    if (d.level !== player.level) continue;
    const dist = Math.hypot(d.x - player.x, d.z - player.z);
    if (dist > 7) continue;
    const v = new THREE.Vector3(d.x, levels[d.level].floor, d.z).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 0.85 || v.y < -1.05 || v.y > 0.85) continue;
    v.y = Math.max(v.y, -0.78);
    seen.push({ name: "FATHER'S PAINT", rule: `the Moth drinks this, not your torch · wet ${Math.ceil(d.left)} s`, distance: dist, lit: true, ...toScreen(v, 14, -40) });
  }
  for (const [t, name, rule, head] of thingLabels(things, sideLearned)) {
    if (!t.active || t.level !== player.level) continue;
    const d = Math.hypot(t.x - player.x, t.z - player.z);
    // Seen if any of it is in sight: its middle or either edge of its shape.
    const ex = (-(t.z - player.z) / (d || 1)) * 0.35;
    const ez = ((t.x - player.x) / (d || 1)) * 0.35;
    if (d > 12 || ![0, 1, -1].some((k) => playerCanSee(glow, player, t.x + ex * k, t.z + ez * k, 0.55))) continue;
    const v = new THREE.Vector3(t.x, levels[t.level].floor + head, t.z).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.9) continue;
    seen.push({ name, rule, distance: d, ...toScreen(v, 26, -10) });
  }
  // The rule itself, where you can see it: the brightest charged floor in view, unless a thing
  // is already close (then that is what you look at).
  if (!teach || seen.some((t) => !t.lit && t.distance < 3)) return seen;
  const ahead = camera.getWorldDirection(new THREE.Vector3());
  const flat = Math.hypot(ahead.x, ahead.z) || 1;
  let lit = null;
  for (let d = 1.75; d <= 4.5; d += 0.5) {
    for (let s = -1.5; s <= 1.5; s += 0.5) {
      const x = player.x + (ahead.x * d - ahead.z * s) / flat;
      const z = player.z + (ahead.z * d + ahead.x * s) / flat;
      const c = glow.floorCharge(x, z, player.level);
      if (c < 0.35 || (lit && c < lit.c - 0.05)) continue;
      const v = new THREE.Vector3(x, levels[player.level].floor, z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 0.6 || v.y < -0.8 || v.y > 0.4) continue;
      if (!lit || c > lit.c + 0.05 || Math.abs(v.x + 0.3) < Math.abs(lit.v.x + 0.3)) lit = { c, d, v };
    }
  }
  // And the edge of the light: floor in view where the glow has only just been spent.
  let edge = null;
  for (let d = 1.75; d <= 6; d += 0.25) {
    for (let s = -2; s <= 2; s += 0.25) {
      const x = player.x + (ahead.x * d - ahead.z * s) / flat;
      const z = player.z + (ahead.z * d + ahead.x * s) / flat;
      const c = glow.floorCharge(x, z, player.level);
      if (c < SPENT * 0.8 || c > SPENT * 1.25) continue;
      const v = new THREE.Vector3(x, levels[player.level].floor, z).project(camera);
      if (v.z > 1 || v.x < -0.2 || v.x > 0.55 || v.y < -0.75 || v.y > 0.2) continue;
      // Clear of the glowing label (a label is about a third of the screen wide); toward the dark side.
      if (lit && Math.abs(v.x - lit.v.x) < 0.42 && Math.abs(v.y - lit.v.y) < 0.14) continue;
      if (!edge || v.x > edge.v.x) edge = { d, v };
    }
  }
  if (edge) seen.push({ name: 'THE EDGE', rule: 'spent here · past it, it may stand', distance: edge.d, lit: true, ...toScreen(edge.v, 14, -22) });
  if (lit) {
    // The paint fades by e every 9 s; it is spent below SPENT.
    const left = Math.max(1, Math.round(9 * Math.log(lit.c / SPENT)));
    seen.push({ name: 'STILL GLOWING', rule: `the Unlit cannot stand here · spent in ${left} s`, distance: lit.d, lit: true, ...toScreen(lit.v, 14, -22) });
  }
  return seen;
}
