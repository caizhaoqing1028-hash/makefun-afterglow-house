// A frame that is quiet and then not. A small director keeps the night's rhythm: long quiet
// stretches where nothing is near and the house only ticks and settles, a slow creep where
// something may come closer through the dark, then a break: the clocks stop, the beam
// stutters, a low sting, and something is standing at the edge of your light. After you drive
// it off the house goes quiet again, a little shorter each time. And when it reaches you, the
// last quiet breaks all at once: its blank face is in yours.
import * as THREE from 'three';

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

/**
 * The moment it reaches you: its face rushes from the dark into the lens and fills the screen
 * for half a second before the death card. A card in front of the camera, drawn over everything,
 * graded like the rest of the frame. `start(texture, aspect)`, then `update(dt, camera)` each
 * frame until it returns true.
 */
export class TheLunge {
  constructor(scene) {
    this.material = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, color: 0xd8d8d0 });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
    this.mesh.renderOrder = 50;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.time = 0;
    this.length = 0.62;
  }

  start(texture, aspect) {
    this.material.map = texture;
    this.material.needsUpdate = true;
    this.aspect = aspect;
    this.time = 0;
    this.mesh.visible = true;
  }

  update(dt, camera) {
    this.time += dt;
    const t = this.time;
    // Out of the dark in a fifth of a second, then held, trembling, close enough to touch.
    const rush = 1 - Math.pow(1 - Math.min(1, t / 0.2), 3);
    const distance = 2.4 - rush * 1.95;
    const tremble = t > 0.2 ? 0.012 : 0;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    this.mesh.position.copy(camera.position).addScaledVector(forward, distance)
      .addScaledVector(right, (Math.random() - 0.5) * tremble).addScaledVector(up, (Math.random() - 0.5) * tremble - 0.02 * rush);
    this.mesh.quaternion.copy(camera.quaternion);
    // Sized so that at its closest it overfills the view a little.
    const height = 2 * 0.45 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.3;
    this.mesh.scale.set(height * this.aspect, height, 1);
    this.material.opacity = Math.min(1, t / 0.06);
    if (t >= this.length) {
      this.mesh.visible = false;
      return true;
    }
    return false;
  }
}
