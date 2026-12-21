// The Listener (from the second night): a thing that peeled itself off the nursery wallpaper, its
// head one great paper ear like a gramophone horn. It is blind; light means nothing to it. It
// goes to the last sound it heard: a footstep (loud when you hurry, louder on the wet cellar
// floor, almost nothing when you creep), the music box, a tin of paint opened. Near the sound it
// crouches and listens; if it hears you again close by, it rises and comes for you. Creep, or
// stand still and let it pass.
import { LEVELS } from '../house/house-plan.js';
import { nextLink, roomIdAt } from '../house/route-between-rooms.js';
import { HalfSeenFigure } from '../rules/one-thing-half-seen-in-the-dark.js';

const CRAWL = 1.2;
const RUSH = 2.7;
const REACH = 0.75;
/** How far each kind of sound carries, in metres. */
export const LOUDNESS = { creep: 1.0, walk: 4.5, hurry: 11, splash: 2.2, music: 40, tin: 3, ladder: 7 };

export class TheListener {
  constructor({ sound, torchUniforms }) {
    this.sound = sound;
    this.figure = new HalfSeenFigure('listener', 2.3, torchUniforms);
    this.active = false;
    this.level = 'cellar';
    this.x = 5;
    this.z = 12;
    this.heard = null;
    this.state = 'listening';
    this.time = 0;
    this.rustle = 0;
    this.noise = 0;
  }

  appearAt(x, z, level) {
    this.x = x;
    this.z = z;
    this.level = level;
    this.heard = null;
    this.state = 'listening';
  }

  /**
   * A sound at (x, z) on `level` that carries `range` metres. It hears it if it is close enough
   * (through floors only the loudest), and goes to it. Returns how loud the sound was, for the readout.
   */
  hear(x, z, level, range) {
    this.noise = Math.max(this.noise, Math.min(1, range / 11));
    if (!this.active) return;
    const d = Math.hypot(x - this.x, z - this.z);
    const reach = level === this.level ? range : range * 0.35;
    if (d > reach) return;
    this.heard = { x, z, level, at: this.time };
    // Heard again close by: it rises.
    if (level === this.level && d < 4.5 && this.state !== 'listening-far') this.state = 'rising';
    else this.state = 'going';
  }

  /** One frame. Returns 'caught' when it reaches the player. */
  update(dt, player) {
    this.time += dt;
    this.noise = Math.max(0, this.noise - dt * 1.5);
    if (!this.active) return null;
    if (this.heard && this.heard.level !== this.level && this.time - this.heard.at > 4) {
      // It comes up (or down) toward a sound loud enough to carry through the floor.
      this.level = this.heard.level;
      this.x = this.heard.x + 7;
      this.z = this.heard.z;
    }
    if (this.heard && this.heard.level === this.level) {
      let tx = this.heard.x;
      let tz = this.heard.z;
      const mine = roomIdAt(this.x, this.z, this.level);
      const theirs = roomIdAt(tx, tz, this.level);
      if (mine && theirs && mine !== theirs) {
        const link = nextLink(mine, theirs);
        if (link) {
          const ax = link.x - this.x;
          const az = link.z - this.z;
          const al = Math.hypot(ax, az) || 1;
          tx = al < 0.6 ? link.x + (ax / al) * 1.2 : link.x;
          tz = al < 0.6 ? link.z + (az / al) * 1.2 : link.z;
        }
      }
      const dx = tx - this.x;
      const dz = tz - this.z;
      const d = Math.hypot(dx, dz);
      const speed = this.state === 'rising' ? RUSH : CRAWL;
      if (d > 0.2) {
        this.x += (dx / d) * Math.min(d, speed * dt);
        this.z += (dz / d) * Math.min(d, speed * dt);
        this.rustle -= dt;
        if (this.rustle <= 0 && this.sound) {
          this.rustle = this.state === 'rising' ? 0.5 : 1.3;
          this.sound.creak({ x: this.x, y: LEVELS[this.level].floor + 0.4, z: this.z }, this.state === 'rising' ? 0.45 : 0.25);
        }
      } else if (this.time - this.heard.at > 6) {
        // Nothing more to hear: it crouches where it is and listens.
        this.heard = null;
        this.state = 'listening';
      }
    }
    if (player.level === this.level && Math.hypot(player.x - this.x, player.z - this.z) < REACH) return 'caught';
    return null;
  }

  render(camera) {
    this.figure.place(this.x, LEVELS[this.level].floor, this.z, camera, this.time);
    this.figure.setPose(this.state === 'rising' ? 1 : 0, 1);
    this.figure.mesh.visible = this.active;
  }
}
