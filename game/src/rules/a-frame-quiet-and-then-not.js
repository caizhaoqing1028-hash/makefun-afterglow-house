// A frame that is quiet and then not. A small director keeps the night's rhythm: long quiet
// stretches where nothing is near and the house only ticks and settles, a slow creep where
// something may come closer through the dark, then a break: the clocks stop, the beam
// stutters, a low sting, and something is standing at the edge of your light. After you drive
// it off the house goes quiet again, a little shorter each time.

export class QuietThenNot {
  constructor(sound) {
    this.sound = sound;
    this.phase = 'quiet';
    this.timer = 18;
    this.quietLength = 26;
    this.pressure = 0;
    this.breaks = 0;
    this.listeners = [];
    this.hush = 1;
  }

  on(fn) {
    this.listeners.push(fn);
  }

  emit(event) {
    for (const fn of this.listeners) fn(event);
  }

  /** Advances the rhythm; `nightPressure` raises the baseline on later nights. */
  update(dt, nightPressure) {
    this.timer -= dt;
    if (this.phase === 'quiet') {
      this.pressure = Math.max(0, this.pressure - dt * 0.05);
      this.hush = Math.min(1, this.hush + dt * 0.2);
      if (this.timer <= 0) {
        this.phase = 'creep';
        this.timer = 22 - nightPressure * 8;
        this.emit({ type: 'creep' });
      }
    } else if (this.phase === 'creep') {
      this.pressure = Math.min(1, this.pressure + dt * (0.03 + nightPressure * 0.03));
      this.hush = Math.max(0.15, this.hush - dt * 0.05);
      if (this.timer <= 0) this.strike();
    } else if (this.phase === 'strike') {
      this.hush = 0;
      if (this.timer <= 0) this.release();
    }
  }

  /** The break in the quiet. */
  strike() {
    this.phase = 'strike';
    this.timer = 9;
    this.breaks += 1;
    this.pressure = 1;
    if (this.sound) this.sound.sting(0.7);
    this.emit({ type: 'strike' });
  }

  /** Back to quiet, after the player has driven it off or it has had its moment. */
  release() {
    if (this.phase === 'quiet') return;
    this.phase = 'quiet';
    this.quietLength = Math.max(12, this.quietLength - 3);
    this.timer = this.quietLength;
    this.emit({ type: 'quiet' });
  }

  /** True while things may come close. */
  get hunting() {
    return this.phase !== 'quiet';
  }
}
