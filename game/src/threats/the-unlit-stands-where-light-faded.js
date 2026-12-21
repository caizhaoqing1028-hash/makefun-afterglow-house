// The Unlit: tall, thin, a pale ring where a face should be. Its one rule is the game's rule:
// it can only stand where your light has faded. Fresh paint and the beam itself are walls to it.
// It walks the dark toward you, waits at the very edge of your glow while the glow dies, and
// flinches back out of the beam when you turn it on. When the house's rhythm breaks it steps
// out of a corner you cannot see, on the side you have taught it you leave dark. Between hunts it
// waits where it has learned you go: beside the door you always come back through, or in the
// room where you stop to rest.
import { LEVELS, doorPoints, roomAt, roomById } from '../house/house-plan.js';
import { linksOf, nextLink, roomIdAt } from '../house/route-between-rooms.js';
import { SPENT } from '../rules/afterglow-fades-behind-you.js';
import { SEEN_LUX } from '../rules/light-falls-off.js';
import { pickHidingSpot, playerCanSee } from '../rules/corners-hide-what-is-around-them.js';
import { HalfSeenFigure } from '../rules/one-thing-half-seen-in-the-dark.js';

const HEIGHT = 2.4;
const STALK = 0.75;
const RUSH = 2.1;
const FLINCH = 3.2;
const REACH = 0.7;
/** Standing tall, leaning round a door frame (stooped under the lintel), reaching. */
const POSE_SCALE = [1, 0.84, 0.95];
const HOUSE = { roomAt, linksOf };
const DOOR_POINTS = doorPoints();

export class TheUnlit {
  constructor({ glow, torch, sound, habits, torchUniforms }) {
    this.glow = glow;
    this.torch = torch;
    this.sound = sound;
    this.habits = habits;
    this.figure = new HalfSeenFigure('unlit', HEIGHT, torchUniforms);
    this.x = 9;
    this.z = 3;
    this.level = 'ground';
    this.state = 'away';
    this.active = true;
    this.stepAcc = 0;
    this.relocateTimer = 6;
    this.waitTime = 0;
    this.seenTime = 0;
    this.caught = false;
    this.time = 0;
    this.pose = 0;
    this.poseLocked = false;
  }

  /** The beam's light on a point at chest height, walls considered. */
  beamLux(x, z, beam) {
    const y = LEVELS[this.level].floor + 1.3;
    const vx = x - beam.pos.x;
    const vy = y - beam.pos.y;
    const vz = z - beam.pos.z;
    const d = Math.hypot(vx, vy, vz);
    const cos = (vx * beam.dir.x + vy * beam.dir.y + vz * beam.dir.z) / d;
    const lux = this.torch.luxAt(d, Math.acos(Math.max(-1, Math.min(1, cos))));
    if (lux <= 0) return 0;
    return this.glow.clearLine(this.level, beam.pos.x, beam.pos.z, x, z) ? lux : 0;
  }

  /** The rule: may it stand here? Only where the paint is spent and the beam is not. */
  isDark(x, z, beam) {
    if (this.glow.floorCharge(x, z, this.level, 0.25) >= SPENT) return false;
    if (this.glow.chargeAt(x, LEVELS[this.level].floor + 1.2, z) >= SPENT * 1.5) return false;
    return beam ? this.beamLux(x, z, beam) < SEEN_LUX * 0.6 : true;
  }

  appearAt(x, z, level = this.level) {
    this.x = x;
    this.z = z;
    this.level = level;
  }

  /** One step toward (tx, tz) through the dark only; returns false when the light stops it. */
  stepToward(tx, tz, speed, dt, beam) {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) return true;
    const base = Math.atan2(dz, dx);
    const step = Math.min(d, speed * dt);
    for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
      const a = base + off;
      const nx = this.x + Math.cos(a) * step;
      const nz = this.z + Math.sin(a) * step;
      const px = this.x + Math.cos(a) * 0.45;
      const pz = this.z + Math.sin(a) * 0.45;
      if (!this.glow.clearLine(this.level, this.x, this.z, px, pz)) continue;
      if (!this.isDark(px, pz, beam)) continue;
      this.x = nx;
      this.z = nz;
      this.stepAcc += step;
      if (this.stepAcc > 1.1) {
        this.stepAcc = 0;
        if (this.sound) this.sound.thingSound({ x: this.x, y: LEVELS[this.level].floor + 1.5, z: this.z }, 'tick', 0.28);
      }
      return true;
    }
    return false;
  }

  /** Out of the light: the nearest dark spot within two metres, or vanish to a corner. */
  flinch(beam, player, dt) {
    let best = null;
    for (let r = 0.5; r <= 2.0 && !best; r += 0.5) {
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const x = this.x + Math.cos(a) * r;
        const z = this.z + Math.sin(a) * r;
        if (this.glow.clearLine(this.level, this.x, this.z, x, z) && this.isDark(x, z, beam)) {
          best = { x, z };
          break;
        }
      }
    }
    if (best) {
      this.stepToward(best.x, best.z, FLINCH, dt, null);
      return;
    }
    const spot = pickHidingSpot(this.glow, (x, z) => this.isDark(x, z, beam), player, { house: HOUSE, near: 5, far: 10 });
    if (spot) {
      this.appearAt(spot.x, spot.z, player.level);
      if (this.sound) this.sound.thingSound({ x: spot.x, y: 1.5, z: spot.z }, 'exhale', 0.3);
    }
  }

  /**
   * One frame. `player` has x, z, level, look, move, moving; `beam` has pos, dir; `director`
   * says whether the night is quiet or hunting. Returns 'caught' when it reaches you.
   */
  update(dt, player, beam, director) {
    this.time += dt;
    if (!this.active) return null;
    const sameLevel = player.level === this.level;
    const dist = sameLevel ? Math.hypot(player.x - this.x, player.z - this.z) : Infinity;
    const lit = sameLevel && !this.isDark(this.x, this.z, beam);
    const seen = sameLevel && playerCanSee(this.glow, player, this.x, this.z);
    this.seenTime = seen ? this.seenTime + dt : 0;

    if (lit) {
      this.state = 'flinch';
      this.flinch(beam, player, dt);
    } else if (!director.hunting) {
      this.state = 'away';
      this.relocateTimer -= dt;
      if (this.relocateTimer <= 0 && !seen) {
        this.relocateTimer = 8;
        const spot = this.whereYouGo(player, beam) ?? pickHidingSpot(this.glow, (x, z) => this.isDark(x, z, beam), player, { house: HOUSE, near: 7, far: 13 });
        if (spot) this.appearAt(spot.x, spot.z, player.level);
      }
    } else {
      // Hunting: get to your room, then come at you through the dark.
      const myRoom = roomIdAt(this.x, this.z, this.level);
      const yourRoom = roomIdAt(player.x, player.z, player.level);
      if (!sameLevel || !myRoom || dist > 12) {
        this.relocateTimer -= dt;
        if (this.relocateTimer <= 0) {
          this.relocateTimer = 3;
          this.ambush(player, beam);
        }
      } else {
        let tx = player.x;
        let tz = player.z;
        if (myRoom !== yourRoom) {
          const link = nextLink(myRoom, yourRoom);
          if (link) {
            // Aim through the doorway, a step into the next room, not at the frame itself.
            const next = roomById(link.to);
            const cx = (next.x0 + next.x1) / 2 - link.x;
            const cz = (next.z0 + next.z1) / 2 - link.z;
            const cl = Math.hypot(cx, cz) || 1;
            const near = Math.hypot(link.x - this.x, link.z - this.z) < 0.6;
            tx = link.x + (near ? (cx / cl) * 1.2 : 0);
            tz = link.z + (near ? (cz / cl) * 1.2 : 0);
          }
        }
        const darkAround = this.glow.floorCharge(player.x, player.z, player.level, 0.5) < SPENT && !this.torch.on;
        const speed = director.phase === 'strike' || darkAround ? RUSH : STALK * (1 + director.pressure * 0.6) * (this.habits.has('narrowBeam') && this.torch.narrow ? 1.6 : 1);
        const moved = this.stepToward(tx, tz, speed, dt, beam);
        this.state = moved ? 'stalk' : 'wait';
        this.waitTime = moved ? 0 : this.waitTime + dt;
        if (dist < REACH) {
          this.caught = true;
          return 'caught';
        }
      }
    }
    return null;
  }

  /**
   * Where it has learned you go, if it has: a dark spot beside the door you use most, or in the
   * room where you rest (it takes them in turn), out of your sight and at least 4 m from you.
   */
  whereYouGo(player, beam) {
    const places = [];
    const door = this.habits.has('favouriteDoor') && DOOR_POINTS.find((d) => `${d.a}|${d.b}` === this.habits.detail('favouriteDoor') && d.level === player.level);
    if (door) places.push({ x: door.x, z: door.z, r0: 0.6, r1: 1.6 });
    const rest = this.habits.has('restingRoom') && roomById(this.habits.detail('restingRoom'));
    if (rest && rest.level === player.level) places.push({ x: (rest.x0 + rest.x1) / 2, z: (rest.z0 + rest.z1) / 2, r0: 0.5, r1: Math.min(rest.x1 - rest.x0, rest.z1 - rest.z0) / 2 - 0.4 });
    if (!places.length) return null;
    this.habitTurn = ((this.habitTurn ?? -1) + 1) % places.length;
    const p = places[this.habitTurn];
    for (let r = p.r0; r <= p.r1; r += 0.35) {
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2 + r;
        const x = p.x + Math.cos(a) * r;
        const z = p.z + Math.sin(a) * r;
        if (!roomIdAt(x, z, player.level) || Math.hypot(x - player.x, z - player.z) < 4) continue;
        if (this.isDark(x, z, beam) && !playerCanSee(this.glow, player, x, z)) return { x, z };
      }
    }
    return null;
  }

  /** The break in the quiet: it steps out at the edge of your light, on your blind side. */
  ambush(player, beam) {
    const side = this.habits.detail('unlitSide') ?? null;
    const spot = pickHidingSpot(this.glow, (x, z) => this.isDark(x, z, beam), player, { house: HOUSE, near: 2.8, far: 5.5, side, mustBeUnseen: true });
    if (spot) {
      this.appearAt(spot.x, spot.z, player.level);
      this.state = 'stalk';
      if (this.sound) this.sound.thingSound({ x: spot.x, y: 1.6, z: spot.z }, 'exhale', 0.45);
      return true;
    }
    return false;
  }

  /** Puts the figure where the Unlit is, facing the camera. */
  render(camera, nearGlow) {
    const y = LEVELS[this.level].floor;
    if (!this.poseLocked) {
      const d = Math.hypot(camera.position.x - this.x, camera.position.z - this.z);
      this.pose = d < 2.6 ? 2 : this.state === 'wait' ? 1 : 0;
    }
    this.figure.setPose(this.pose, POSE_SCALE[this.pose]);
    this.figure.place(this.x, y, this.z, camera, this.time);
    this.figure.uniforms.uRim.value = nearGlow;
    this.figure.mesh.visible = this.active;
  }
}
