// Scarce light that forces choices. The torch runs on one battery at a time and there are only a
// few spares in the house each night. A wide beam lights more of the room at less cost; the
// narrowed beam throws twice as far and paints faster, but drains nearly three times as quick
// and leaves both sides of you dark. Switching it off saves the battery and hides you from the
// Moth, while every patch of paint you charged keeps fading. The last fifth of a battery sags.
// And there are Father's tins of luminous paint, one or two a night: a daub on the floor ahead
// glows by itself for forty seconds, a patch where it cannot stand, bright enough to pull the
// Moth off your torch. Where you spend a tin is the choice.
import * as THREE from 'three';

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

/** Seconds a daub of fresh paint glows at full strength before it starts to fade. */
export const DAUB_SECONDS = 40;
const DAUB_RADIUS = 0.8;

/** A splash of brush strokes for the fresh paint on the floor, drawn once. */
function splashTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2 + Math.sin(i * 7.1) * 0.3;
    const r0 = 10 + (i % 5) * 6;
    const r1 = 70 + ((i * 37) % 45);
    g.strokeStyle = `rgba(160,255,200,${0.35 + ((i * 13) % 10) / 20})`;
    g.lineWidth = 6 + ((i * 5) % 9);
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    g.quadraticCurveTo(128 + Math.cos(a + 0.3) * r1 * 0.6, 128 + Math.sin(a + 0.3) * r1 * 0.6, 128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Father's paint: tins in hand, daubs on the floor. `daub` spends a tin at a floor point; each
 * frame `update` keeps fresh daubs glowing through `glowPatch(x, y, z, radius, level)`.
 */
export class LuminousPaint {
  constructor(scene) {
    this.scene = scene;
    this.tins = 0;
    this.daubs = [];
    this.material = new THREE.MeshBasicMaterial({ map: splashTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x6dffad, fog: false });
  }

  reset(tins) {
    this.tins = tins;
    for (const d of this.daubs) this.scene.remove(d.mesh);
    this.daubs = [];
  }

  daub(x, y, z, level) {
    if (this.tins <= 0) return false;
    this.tins -= 1;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(DAUB_RADIUS * 2.2, DAUB_RADIUS * 2.2), this.material.clone());
    mesh.rotation.set(-Math.PI / 2, 0, Math.random() * Math.PI * 2);
    mesh.position.set(x, y + 0.012, z);
    mesh.userData.unpainted = true;
    this.scene.add(mesh);
    this.daubs.push({ x, y, z, level, left: DAUB_SECONDS, mesh });
    return true;
  }

  /** The daubs still glowing, for the things drawn to light and for the plan. */
  fresh() {
    return this.daubs.filter((d) => d.left > 0);
  }

  update(dt, glowPatch) {
    for (const d of this.daubs) {
      d.left -= dt;
      const strength = Math.max(0, Math.min(1, d.left / 10));
      d.mesh.material.opacity = 0.15 + strength * 0.85;
      if (d.left > 0) glowPatch(d.x, d.y + 0.15, d.z, DAUB_RADIUS, strength);
    }
  }
}
