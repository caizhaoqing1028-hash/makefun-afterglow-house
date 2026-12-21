// A reason to move and a reason to stop. Each night sends you across the house for things you
// need (Father's notebooks, a roll of film, the key and the fuse), and each asks you to stand
// still somewhere for a few seconds while the paint behind you dies: winding a music box,
// developing a print, waiting by the door for the porch light. Moving keeps the glow fresh;
// stopping is how you get what you came for.

export const NIGHTS = [
  {
    name: 'The Stars Still Glow',
    things: ['unlit'],
    start: { x: 9, z: 16.6, yaw: 0, level: 'ground' },
    spares: 2,
    tins: 1,
    paint: [[5.8, 16.9, 'shop'], [12.4, 12.0, 'dining']],
    batteries: [[3.1, 13.4, 'shop'], [1.2, 7.0, 'parlour'], [6.3, 4.8, 'nursery']],
    goals: [
      { id: 'notebook-shop', kind: 'take', model: 'notebook', room: 'shop', x: 0.55, y: 0.957, z: 15.35, label: "Father's notebook", words: 'Notebook I · The Shop' },
      { id: 'notebook-parlour', kind: 'take', model: 'notebook', room: 'parlour', x: 4.62, y: 0.592, z: 9.42, label: "Father's notebook", words: 'Notebook II · The Parlour' },
      { id: 'notebook-nursery', kind: 'take', model: 'notebook', room: 'nursery', x: 6.66, y: 0.845, z: 1.05, label: "Father's notebook", words: 'Notebook III · The Nursery' },
      { id: 'dawn-1', kind: 'hold', room: 'entry', x: 9, z: 17.2, seconds: 6, label: 'wait by the front door for first light', words: 'Wait for dawn by the door' },
    ],
  },
  {
    name: 'The Photographs',
    things: ['unlit', 'moth', 'listener'],
    start: { x: 9, z: 16.6, yaw: 0, level: 'ground' },
    spares: 2,
    tins: 1,
    paint: [[2.4, 2.9, 'attic'], [10.5, 4.6, 'darkroom']],
    batteries: [[8.6, 4.4, 'attic'], [8.2, 1.2, 'darkroom'], [16.8, 12.0, 'dining']],
    goals: [
      { id: 'film', kind: 'take', model: 'film_canister', room: 'attic', x: 1.3, y: 3.615, z: 3.4, label: 'the roll of film', words: 'The film in the attic' },
      { id: 'develop', kind: 'hold', room: 'darkroom', x: 9, z: 1.2, seconds: 6, label: 'develop the film and wait for the print', words: 'Develop it in the darkroom' },
      { id: 'dawn-2', kind: 'hold', room: 'entry', x: 9, z: 17.2, seconds: 6, label: 'wait by the front door for first light', words: 'Wait for dawn by the door' },
    ],
  },
  {
    name: 'The Door',
    things: ['unlit', 'moth', 'still', 'listener'],
    start: { x: 9, z: 16.6, yaw: 0, level: 'ground' },
    spares: 1,
    tins: 1,
    paint: [[3.2, 10.0, 'cellar'], [6.0, 4.4, 'nursery']],
    batteries: [[6.9, 16.4, 'cellar'], [16.4, 2.6, 'conservatory']],
    goals: [
      { id: 'key', kind: 'take', model: 'door_key', room: 'cellar', x: 6.9, y: -2.115, z: 9.32, label: 'the front-door key', words: 'The key in the cellar' },
      { id: 'fuse', kind: 'hold', model: 'fuse', room: 'cellar', x: 1.0, z: 12.0, seconds: 4, label: 'fit the fuse and throw the switch', words: 'The fuse box' },
      { id: 'escape', kind: 'hold', room: 'entry', x: 9, z: 17.4, seconds: 3, label: 'unlock the front door', words: 'Unlock the front door and leave' },
    ],
  },
];

export class NightPlan {
  constructor() {
    this.night = 0;
    this.index = 0;
    this.holding = 0;
  }

  get def() {
    return NIGHTS[this.night];
  }

  get goal() {
    return this.def.goals[this.index] ?? null;
  }

  start(night) {
    this.night = night;
    this.index = 0;
    this.holding = 0;
  }

  /** The words the readout shows for tonight: what is done, and what is next. */
  goalText() {
    const lines = this.def.goals.map((g, i) => (i < this.index ? `<s>${g.words}</s>` : i === this.index ? `→ ${g.words}` : g.words));
    return lines.join('<br>');
  }

  /**
   * Advances the current goal. `near` is true when the player is within reach of it, `still`
   * when they are standing still, `use` when they press E or hold it. Returns 'next' when a
   * goal completes, 'night' when the night's last goal does, else null.
   */
  update(dt, { near, still, use }) {
    const g = this.goal;
    if (!g || !near) {
      this.holding = 0;
      return null;
    }
    if (g.kind === 'take') {
      if (use) return this.complete();
      return null;
    }
    if (use && still) {
      this.holding += dt;
      if (this.holding >= g.seconds) return this.complete();
    } else this.holding = Math.max(0, this.holding - dt * 2);
    return null;
  }

  complete() {
    this.index += 1;
    this.holding = 0;
    return this.index >= this.def.goals.length ? 'night' : 'next';
  }

  /** The fraction of a hold goal done, for the readout's ring. */
  holdFraction() {
    const g = this.goal;
    return g && g.kind === 'hold' ? Math.min(1, this.holding / g.seconds) : 0;
  }
}

/** Seconds you are safe in a hiding place before the dark around it is deep enough for it. */
export const SAFE_HIDING = 14;

/**
 * Hiding places (wardrobes): step in and the torch goes out and you hold your breath; nothing
 * finds you for a while. But the paint around the wardrobe fades while you wait, and once it
 * has gone dark the Unlit can open the door. `spots` are {x, z, level, yaw, words}: the point in
 * front of the doors and the way they face.
 */
export class HidingPlaces {
  constructor(spots) {
    this.spots = spots;
    this.inside = null;
    this.time = 0;
  }

  nearest(player) {
    if (this.inside) return null;
    return this.spots.find((s) => s.level === player.level && Math.hypot(s.x - player.x, s.z - player.z) < 1.1) ?? null;
  }

  enter(spot) {
    this.inside = spot;
    this.time = 0;
  }

  leave() {
    const spot = this.inside;
    this.inside = null;
    return spot;
  }

  update(dt) {
    if (this.inside) this.time += dt;
  }

  /** True while nothing can reach you in here. */
  get safe() {
    return Boolean(this.inside) && this.time < SAFE_HIDING;
  }
}
