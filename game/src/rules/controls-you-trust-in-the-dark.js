// Controls a player would trust in the dark: mouse to look, WASD to walk, Shift to hurry, and a
// body that never sticks on a door frame. Speed eases in and out, the walls are slid along rather
// than stopped at, and every step is a sound the house can hear.
import * as THREE from 'three';

const EYE_HEIGHT = 1.62;
const RADIUS = 0.28;
const WALK = 1.55;
const HURRY = 3.1;
const CREEP = 0.7;
const EASE = 9;
const TURN_RATE = 2.2;

/** Pushes the circle (x, z, r) out of every segment it overlaps; returns the new position. */
export function slideOutOfWalls(x, z, r, segments) {
  for (let pass = 0; pass < 3; pass += 1) {
    for (const s of segments) {
      const dx = s.x1 - s.x0;
      const dz = s.z1 - s.z0;
      const len2 = dx * dx + dz * dz;
      let t = len2 > 0 ? ((x - s.x0) * dx + (z - s.z0) * dz) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const px = s.x0 + dx * t;
      const pz = s.z0 + dz * t;
      const ox = x - px;
      const oz = z - pz;
      const d2 = ox * ox + oz * oz;
      if (d2 < r * r && d2 > 1e-10) {
        const d = Math.sqrt(d2);
        x = px + (ox / d) * r;
        z = pz + (oz / d) * r;
      }
    }
  }
  return { x, z };
}

export class TrustedControls {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.yaw = 0;
    this.pitch = 0;
    this.position = new THREE.Vector3(9, EYE_HEIGHT, 16);
    this.velocity = new THREE.Vector2();
    this.keys = new Set();
    this.enabled = false;
    this.sensitivity = 0.0022;
    this.bobPhase = 0;
    this.stepDistance = 0;
    this.onStep = null;
    this.moving = 0;
    this.pace = 'walk';
    this.collision = [];
    this.floorY = 0;
    this.lookDelta = 0;
    this.bindEvents();
  }

  bindEvents() {
    document.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
    });
    document.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      // With the pointer captured the mouse turns the head; where the browser refuses to
      // capture it, dragging with the left button does the same.
      if (document.pointerLockElement === this.dom || (e.buttons & 1)) this.turn(e.movementX * this.sensitivity, e.movementY * this.sensitivity);
    });
  }

  /** Turn by yaw/pitch radians; pitch is held short of straight up and down. */
  turn(dYaw, dPitch) {
    this.yaw -= dYaw;
    this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - dPitch));
    this.lookDelta += Math.abs(dYaw) + Math.abs(dPitch);
  }

  lock() {
    // Where the page may not lock the mouse (inside a frame), drag-to-look and the arrows still turn.
    if (this.dom.requestPointerLock) Promise.resolve(this.dom.requestPointerLock()).catch(() => {});
  }

  placeAt(x, z, yaw, pitch = 0, floorY = this.floorY) {
    this.floorY = floorY;
    this.position.set(x, floorY + EYE_HEIGHT, z);
    this.yaw = yaw;
    this.pitch = pitch;
    this.velocity.set(0, 0);
    this.apply(0);
  }

  /** The wish to move this frame from the keys, in the player's own frame. */
  wish() {
    const k = this.keys;
    let f = 0;
    let s = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) f += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) f -= 1;
    if (k.has('KeyD')) s += 1;
    if (k.has('KeyA')) s -= 1;
    const len = Math.hypot(f, s) || 1;
    return { f: f / len, s: s / len, any: f !== 0 || s !== 0 };
  }

  update(dt) {
    if (!this.enabled) {
      this.velocity.multiplyScalar(Math.max(0, 1 - EASE * dt));
      this.apply(dt);
      return;
    }
    // The arrow keys turn the head too, for a trackpad or a browser that will not lend the mouse.
    const turnKeys = (this.keys.has('ArrowLeft') ? 1 : 0) - (this.keys.has('ArrowRight') ? 1 : 0);
    if (turnKeys) this.turn(-turnKeys * TURN_RATE * dt, 0);
    const w = this.wish();
    this.pace = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 'hurry' : this.keys.has('ControlLeft') || this.keys.has('KeyC') ? 'creep' : 'walk';
    const speed = this.pace === 'hurry' ? HURRY : this.pace === 'creep' ? CREEP : WALK;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    // Forward is -z at yaw 0.
    const tx = (-sin * w.f + cos * w.s) * speed;
    const tz = (-cos * w.f - sin * w.s) * speed;
    const ease = 1 - Math.exp(-EASE * dt);
    this.velocity.x += (tx - this.velocity.x) * ease;
    this.velocity.y += (tz - this.velocity.y) * ease;
    this.apply(dt);
  }

  apply(dt) {
    const nx = this.position.x + this.velocity.x * dt;
    const nz = this.position.z + this.velocity.y * dt;
    const slid = slideOutOfWalls(nx, nz, RADIUS, this.collision);
    const moved = Math.hypot(slid.x - this.position.x, slid.z - this.position.z);
    this.position.x = slid.x;
    this.position.z = slid.z;
    this.moving = dt > 0 ? moved / dt : 0;
    // Head bob and footfalls: one step every 0.75 m walked.
    this.bobPhase += moved * 4.2;
    this.stepDistance += moved;
    const stride = this.pace === 'hurry' ? 0.95 : 0.72;
    if (this.stepDistance > stride) {
      this.stepDistance -= stride;
      // A step is as loud as it was fast, not as the keys say: easing to a stop is quiet.
      const speed = dt > 0 ? moved / dt : 0;
      const pace = speed > (WALK + HURRY) / 2 ? 'hurry' : speed > (CREEP + WALK) / 2 ? 'walk' : 'creep';
      if (this.onStep) this.onStep(pace);
    }
    const bob = Math.sin(this.bobPhase) * 0.025 * Math.min(1, this.moving / WALK);
    this.camera.position.set(this.position.x, this.position.y + bob, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, Math.sin(this.bobPhase * 0.5) * 0.004, 'YXZ');
  }

  /** The direction the player looks, flattened to the floor. */
  facing() {
    return { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
  }
}

export { EYE_HEIGHT, RADIUS };
