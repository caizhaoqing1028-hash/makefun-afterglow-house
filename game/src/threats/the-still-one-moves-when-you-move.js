// The Still One (the third night): a shape under a dust sheet that came down from the attic. It
// moves only while you move, as far as you move, toward you; when you stand still, it stands
// still. Light does not trouble it. Its weakness is to stop, which is exactly what the Unlit
// waits for while your paint fades. In the attic it hides among sheeted furniture that looks
// just like it.
import { LEVELS } from '../house/house-plan.js';
import { roomIdAt, nextLink } from '../house/route-between-rooms.js';
import { HalfSeenFigure } from '../rules/one-thing-half-seen-in-the-dark.js';

const REACH = 0.8;
/** It covers this share of each metre you walk; hurrying makes it gain on you. */
const FOLLOW = 0.8;

export class TheStillOne {
  constructor({ glow, sound, torchUniforms }) {
    this.glow = glow;
    this.sound = sound;
    this.figure = new HalfSeenFigure('still', 2.25, torchUniforms);
    this.x = 4;
    this.z = 5;
    this.level = 'attic';
    this.active = false;
    this.time = 0;
    this.creak = 0;
  }

  /** One frame; `moved` is how far the player walked this frame (metres). Returns 'caught' at reach. */
  update(dt, player, moved, hurrying) {
    this.time += dt;
    if (!this.active) return null;
    if (player.level !== this.level) {
      // It follows you between storeys only while you are moving.
      if (moved > 0.01) {
        this.level = player.level;
        this.x = player.x - player.look.x * 7;
        this.z = player.z - player.look.z * 7;
      }
      return null;
    }
    if (moved <= 0.0005) return null;
    let tx = player.x;
    let tz = player.z;
    const myRoom = roomIdAt(this.x, this.z, this.level);
    const yourRoom = roomIdAt(player.x, player.z, this.level);
    if (myRoom && yourRoom && myRoom !== yourRoom) {
      const link = nextLink(myRoom, yourRoom);
      if (link) {
        tx = link.x;
        tz = link.z;
      }
    }
    const dx = tx - this.x;
    const dz = tz - this.z;
    const d = Math.hypot(dx, dz) || 1;
    const step = moved * FOLLOW * (hurrying ? 1.5 : 1);
    this.x += (dx / d) * Math.min(d, step);
    this.z += (dz / d) * Math.min(d, step);
    this.creak -= step;
    if (this.creak <= 0 && this.sound) {
      this.creak = 1.4;
      this.sound.creak({ x: this.x, y: LEVELS[this.level].floor + 0.3, z: this.z }, 0.35);
    }
    return Math.hypot(player.x - this.x, player.z - this.z) < REACH ? 'caught' : null;
  }

  render(camera, moving) {
    this.figure.place(this.x, LEVELS[this.level].floor, this.z, camera, this.time);
    this.figure.setPose(moving ? 1 : 0, 1);
    this.figure.mesh.visible = this.active;
  }
}
