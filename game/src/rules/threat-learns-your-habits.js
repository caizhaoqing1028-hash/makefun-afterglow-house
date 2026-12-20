// A threat that changes as it is learned, and that learns you back. The Unlit keeps four tallies
// of how you play: which side of your path you leave unlit, which doorways you keep using, where
// you stop to rest, and how often you narrow the beam. Once a tally is lopsided enough it locks
// in as a habit, the screen says so in words, and the Unlit starts using it against you. Habits
// carry from night to night.

export const HABITS = {
  unlitSide: { title: 'YOU NEVER LIGHT YOUR {SIDE}', short: 'comes from the side you leave dark' },
  favouriteDoor: { title: 'YOU ALWAYS COME BACK THROUGH THE {DOOR}', short: 'waits in the doorway you use most' },
  restingRoom: { title: 'YOU STOP TO REST IN {ROOM}', short: 'goes first to where you rest' },
  narrowBeam: { title: 'YOU NARROW THE BEAM WHEN YOU ARE AFRAID', short: 'steps in from the dark at your flanks' },
};

export class HabitLearner {
  constructor() {
    this.sideTime = { left: 0, right: 0, behind: 0 };
    this.doorUses = new Map();
    this.restTime = new Map();
    this.narrowTime = 0;
    this.watchTime = 0;
    this.learned = new Map();
    this.onLearn = null;
  }

  /** Feeds one frame of the player's behaviour. `look` and `move` are flat unit vectors. */
  observe(dt, { look, move, moving, roomId, roomName, narrow, torchOn }) {
    this.watchTime += dt;
    if (moving > 0.4 && torchOn) {
      // The angle of the beam off the line of travel: positive is to the right.
      const cross = move.x * look.z - move.z * look.x;
      const dot = move.x * look.x + move.z * look.z;
      const angle = Math.atan2(-cross, dot);
      if (angle < -0.5 && angle > -2.4) this.sideTime.left += dt;
      else if (angle > 0.5 && angle < 2.4) this.sideTime.right += dt;
      else if (Math.abs(angle) >= 2.4) this.sideTime.behind += dt;
    }
    if (moving < 0.15 && roomId) {
      const t = (this.restTime.get(roomId)?.t ?? 0) + dt;
      this.restTime.set(roomId, { t, name: roomName });
    }
    if (narrow && torchOn) this.narrowTime += dt;
    this.consider();
  }

  passedDoor(key, label) {
    const d = this.doorUses.get(key) ?? { n: 0, label };
    d.n += 1;
    this.doorUses.set(key, d);
    this.consider();
  }

  learn(id, words, detail) {
    if (this.learned.has(id)) return;
    this.learned.set(id, { words, detail, at: this.watchTime });
    if (this.onLearn) this.onLearn(id, words);
  }

  /** Locks in any tally that has become a habit. */
  consider() {
    if (this.watchTime < 25) return;
    const lit = this.sideTime;
    const looked = lit.left + lit.right;
    if (looked > 14 && !this.learned.has('unlitSide')) {
      if (lit.left < looked * 0.28) this.learn('unlitSide', HABITS.unlitSide.title.replace('{SIDE}', 'LEFT'), 'left');
      else if (lit.right < looked * 0.28) this.learn('unlitSide', HABITS.unlitSide.title.replace('{SIDE}', 'RIGHT'), 'right');
    }
    if (this.watchTime > 60 && !this.learned.has('unlitSide') && lit.behind < 2) {
      this.learn('unlitSide', 'YOU NEVER LIGHT WHAT IS BEHIND YOU', 'behind');
    }
    let total = 0;
    let best = null;
    for (const [key, d] of this.doorUses) {
      total += d.n;
      if (!best || d.n > best.n) best = { key, ...d };
    }
    if (best && best.n >= 4 && best.n >= total * 0.3 && !this.learned.has('favouriteDoor')) {
      this.learn('favouriteDoor', HABITS.favouriteDoor.title.replace('{DOOR}', best.label.toUpperCase()), best.key);
    }
    let rest = null;
    for (const [id, r] of this.restTime) if (!rest || r.t > rest.t) rest = { id, ...r };
    if (rest && rest.t > 14 && !this.learned.has('restingRoom')) {
      this.learn('restingRoom', HABITS.restingRoom.title.replace('{ROOM}', rest.name.toUpperCase()), rest.id);
    }
    if (this.narrowTime > 10 && !this.learned.has('narrowBeam')) this.learn('narrowBeam', HABITS.narrowBeam.title, true);
  }

  has(id) {
    return this.learned.has(id);
  }

  detail(id) {
    return this.learned.get(id)?.detail;
  }

  /** The habits learned so far, oldest first, for the floor plan's list. */
  list() {
    return [...this.learned.entries()].map(([id, v]) => ({ id, words: v.words }));
  }

  /** Copies tallies and habits (carried into the next night). */
  snapshot() {
    return {
      sideTime: { ...this.sideTime },
      doorUses: [...this.doorUses],
      restTime: [...this.restTime],
      narrowTime: this.narrowTime,
      watchTime: this.watchTime,
      learned: [...this.learned],
    };
  }

  restore(s) {
    this.sideTime = { ...s.sideTime };
    this.doorUses = new Map(s.doorUses);
    this.restTime = new Map(s.restTime);
    this.narrowTime = s.narrowTime;
    this.watchTime = s.watchTime;
    this.learned = new Map(s.learned);
  }
}
