// The Moth (from the second night): a thing of dust and old lace curtains that cannot keep away
// from light. It drifts toward the brightest light it can reach: your beam if it is on, else
// the freshest paint. Close to your torch it drinks it, and the battery falls four times as
// fast; close to the paint it drinks that, and the glow goes out under it. It does not kill.
// Its weakness is the dark: switch the torch off and it loses you, and wanders to the paint.
import { LEVELS, roomById } from '../house/house-plan.js';
import { roomIdAt, nextLink } from '../house/route-between-rooms.js';
import { HalfSeenFigure } from '../rules/one-thing-half-seen-in-the-dark.js';
import { SPENT } from '../rules/afterglow-fades-behind-you.js';

const DRIFT = 0.9;
const DRINK_REACH = 3.2;

export class TheMoth {
  constructor({ glow, torch, sound, torchUniforms }) {
    this.glow = glow;
    this.torch = torch;
    this.sound = sound;
    this.figure = new HalfSeenFigure('moth', 1.9, torchUniforms);
    this.x = 15;
    this.z = 5;
    this.level = 'ground';
    this.active = false;
    this.drinking = 0;
    this.lostYou = 0;
    this.time = 0;
    this.flutter = 0;
  }

  /** The brightest patch of paint within a few metres of a point, as a place to drift to. */
  brightestPaint(x, z) {
    let best = null;
    let bestC = SPENT;
    for (let i = 0; i < 40; i += 1) {
      const a = (i / 40) * Math.PI * 2;
      const r = 1 + (i % 5) * 1.2;
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      const c = this.glow.floorCharge(px, pz, this.level);
      if (c > bestC && this.glow.clearLine(this.level, x, z, px, pz)) {
        bestC = c;
        best = { x: px, z: pz };
      }
    }
    return best;
  }

  /**
   * One frame. Returns the extra battery drain it causes this frame (per second), which the
   * battery adds to its own.
   */
  update(dt, player) {
    this.time += dt;
    this.drinking = 0;
    if (!this.active) return 0;
    const sameLevel = player.level === this.level;
    const dist = sameLevel ? Math.hypot(player.x - this.x, player.z - this.z) : Infinity;
    let target = null;
    // Fresh paint is the brightest thing in the house: a daub nearby pulls it off your torch.
    const lure = (this.lures ?? []).filter((d) => d.level === this.level).map((d) => ({ d, k: Math.hypot(d.x - this.x, d.z - this.z) })).sort((a, b) => a.k - b.k)[0];
    if (lure && lure.k < 12) {
      target = { x: lure.d.x, z: lure.d.z };
    } else if (this.torch.on && this.torch.candela() > 0 && sameLevel && dist < 14) {
      target = { x: player.x, z: player.z };
      this.lostYou = 0;
    } else {
      this.lostYou += dt;
      target = this.brightestPaint(this.x, this.z);
    }
    if (!sameLevel && this.lostYou > 6) {
      // It finds its way to whatever storey is lit.
      this.level = player.level;
      this.x = player.x + 6;
      this.z = player.z;
    }
    if (target) {
      const myRoom = roomIdAt(this.x, this.z, this.level);
      const yourRoom = roomIdAt(target.x, target.z, this.level);
      let tx = target.x;
      let tz = target.z;
      let throughDoor = false;
      if (myRoom && yourRoom && myRoom !== yourRoom) {
        const link = nextLink(myRoom, yourRoom);
        if (link) {
          // Through the doorway and a step into the next room, not into the frame.
          const next = roomById(link.to);
          const cx = (next.x0 + next.x1) / 2 - link.x;
          const cz = (next.z0 + next.z1) / 2 - link.z;
          const cl = Math.hypot(cx, cz) || 1;
          const near = Math.hypot(link.x - this.x, link.z - this.z) < 0.6;
          tx = link.x + (near ? (cx / cl) * 1.2 : 0);
          tz = link.z + (near ? (cz / cl) * 1.2 : 0);
          throughDoor = true;
        }
      }
      const dx = tx - this.x;
      const dz = tz - this.z;
      const d = Math.hypot(dx, dz);
      // It hangs a little way off the light it wants, but passes straight through doorways.
      const stopAt = throughDoor ? 0 : 1.1;
      if (d > stopAt) {
        const s = Math.min(Math.max(0, d - stopAt), DRIFT * dt * (1 + Math.sin(this.time * 3) * 0.4));
        this.x += (dx / Math.max(d, 1e-6)) * s;
        this.z += (dz / Math.max(d, 1e-6)) * s;
      }
    }
    // It drinks: the paint under it, and your torch when it is close to the lens.
    this.glow.drain(this.x, LEVELS[this.level].floor + 1.2, this.z, 1.2, dt * 0.6);
    if (this.torch.on && dist < DRINK_REACH) {
      this.drinking = (1 - dist / DRINK_REACH) * 0.03;
      this.flutter -= dt;
      if (this.flutter <= 0 && this.sound) {
        this.flutter = 0.6;
        this.sound.thingSound({ x: this.x, y: LEVELS[this.level].floor + 1.6, z: this.z }, 'exhale', 0.2);
      }
    }
    return this.drinking;
  }

  render(camera) {
    const bob = Math.sin(this.time * 2.2) * 0.12 + 0.35;
    this.figure.place(this.x, LEVELS[this.level].floor + bob, this.z, camera, this.time);
    this.figure.setPose(this.torch.on ? 1 : 0, 1);
    this.figure.mesh.visible = this.active;
  }
}
