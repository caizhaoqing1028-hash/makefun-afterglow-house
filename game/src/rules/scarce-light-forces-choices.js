// Scarce light that forces choices. The torch runs on one battery at a time and there are only a
// few spares in the house each night. A wide beam lights more of the room at less cost; the
// narrowed beam throws twice as far and paints faster, but drains nearly three times as quick
// and leaves both sides of you dark. Switching it off saves the battery and hides you from the
// Moth, while every patch of paint you charged keeps fading. The last fifth of a battery sags.

/** Seconds a fresh battery lasts with the wide beam on. */
const WIDE_SECONDS = 150;
const NARROW_COST = 2.8;

export class TorchBattery {
  constructor(torch) {
    this.torch = torch;
    this.spares = 1;
    this.drainBonus = 0;
    this.flat = false;
    this.swaps = 0;
  }

  /** Drains the battery for one frame; `drinking` is extra drain from the Moth nearby. */
  update(dt, drinking = 0) {
    const t = this.torch;
    if (t.on && t.charge > 0) {
      const rate = (t.narrow ? NARROW_COST : 1) / WIDE_SECONDS;
      t.charge = Math.max(0, t.charge - dt * (rate + drinking));
    }
    // A dying battery stutters: brief dips that come more often as it empties.
    if (t.on && t.charge < 0.2 && t.charge > 0) {
      if (Math.random() < dt * (1.5 + (0.2 - t.charge) * 20)) t.flicker = 0.5 + Math.random() * 0.5;
    }
    t.flicker = Math.max(0, t.flicker - dt * 6);
    this.flat = t.charge <= 0;
  }

  /** Swaps in a spare if there is one; returns true when it did. */
  swap() {
    if (this.spares <= 0) return false;
    this.spares -= 1;
    this.swaps += 1;
    this.torch.charge = 1;
    return true;
  }

  /** Percent left, as the readout shows it. */
  get percent() {
    return Math.round(this.torch.charge * 100);
  }

  /** Seconds of wide light left in hand and in spares. */
  secondsLeft() {
    return Math.round((this.torch.charge + this.spares) * WIDE_SECONDS);
  }
}
