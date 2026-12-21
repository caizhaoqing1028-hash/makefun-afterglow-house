// One thing in the dark that is only half seen: each of the things is a painted silhouette card
// that always turns to face you (so it never shows a paper-thin edge), drawn darker than the
// dark around it. You see it as a hole against the glowing paint behind it. Where the torch
// beam lands on it, it burns away in ragged holes, so even in your light you catch only half.
import * as THREE from 'three';

/** A stand-in silhouette until the painted cards land: tall, thin, smoky edged, a pale ring face. */
function drawStandIn(kind) {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(3,5,5,1)';
  g.filter = 'blur(3px)';
  g.beginPath();
  if (kind === 'still') {
    // A figure under a sheet: a rounded head and a long falling drape.
    g.moveTo(w * 0.5, h * 0.12);
    g.bezierCurveTo(w * 0.7, h * 0.12, w * 0.72, h * 0.28, w * 0.66, h * 0.32);
    g.bezierCurveTo(w * 0.86, h * 0.45, w * 0.9, h * 0.8, w * 0.95, h);
    g.lineTo(w * 0.05, h);
    g.bezierCurveTo(w * 0.1, h * 0.8, w * 0.14, h * 0.45, w * 0.34, h * 0.32);
    g.bezierCurveTo(w * 0.28, h * 0.28, w * 0.3, h * 0.12, w * 0.5, h * 0.12);
    g.fill();
  } else if (kind === 'moth') {
    g.ellipse(w * 0.5, h * 0.5, w * 0.12, h * 0.3, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.3);
    g.bezierCurveTo(w * 0.0, h * 0.1, w * 0.0, h * 0.7, w * 0.45, h * 0.75);
    g.moveTo(w * 0.5, h * 0.3);
    g.bezierCurveTo(w * 1.0, h * 0.1, w * 1.0, h * 0.7, w * 0.55, h * 0.75);
    g.fill();
  } else {
    // The Unlit: a narrow head, sloped shoulders, arms hanging past the knees.
    g.ellipse(w * 0.5, h * 0.09, w * 0.07, h * 0.05, 0.12, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(w * 0.46, h * 0.13);
    g.bezierCurveTo(w * 0.3, h * 0.17, w * 0.26, h * 0.2, w * 0.24, h * 0.3);
    g.lineTo(w * 0.17, h * 0.66);
    g.lineTo(w * 0.2, h * 0.67);
    g.lineTo(w * 0.31, h * 0.34);
    g.lineTo(w * 0.36, h * 0.55);
    g.lineTo(w * 0.38, h * 1.0);
    g.lineTo(w * 0.46, h * 1.0);
    g.lineTo(w * 0.5, h * 0.62);
    g.lineTo(w * 0.54, h * 1.0);
    g.lineTo(w * 0.62, h * 1.0);
    g.lineTo(w * 0.64, h * 0.55);
    g.lineTo(w * 0.69, h * 0.34);
    g.lineTo(w * 0.8, h * 0.7);
    g.lineTo(w * 0.83, h * 0.69);
    g.lineTo(w * 0.76, h * 0.3);
    g.bezierCurveTo(w * 0.74, h * 0.2, w * 0.7, h * 0.17, w * 0.54, h * 0.13);
    g.closePath();
    g.fill();
    g.filter = 'none';
    g.strokeStyle = 'rgba(150,160,155,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(w * 0.5, h * 0.088, w * 0.035, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Painted cards by kind and pose, filled in as the art lands (urls under game/assets/). */
export const PAINTED_CARDS = {
  unlit: ['./assets/figures/unlit-standing.png', './assets/figures/unlit-doorframe.png', './assets/figures/unlit-reaching.png'],
  moth: ['./assets/figures/moth-resting.png', './assets/figures/moth-spread.png'],
  still: ['./assets/figures/still-standing.png', './assets/figures/still-reaching.png'],
  decoy: ['./assets/figures/sheet-armchair.png', './assets/figures/sheet-coatrack.png'],
  listener: ['./assets/figures/listener-listening.png', './assets/figures/listener-rising.png'],
};
/** Card width over height for each kind's painted cards. */
const CARD_ASPECT = { unlit: 2 / 3, moth: 3 / 4, still: 3 / 8, decoy: 3 / 8, listener: 3 / 4 };
/** How far below the card's bottom edge the painted feet stand, as a fraction of its height. */
const CARD_FOOT = { unlit: 0, moth: 0, still: 0.067, decoy: 0.067, listener: 0.05 };

const loader = new THREE.TextureLoader();

/**
 * A thing's figure: a card `height` metres tall standing on its feet, turning about its own
 * vertical axis to face the camera, eaten away where the torch lights it.
 */
let shroudMap = null;
/** A soft oval of dark, densest at its middle, for the shroud behind the Unlit. */
function shroudTexture() {
  if (shroudMap) return shroudMap;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.translate(64, 128);
  g.scale(1, 2);
  const grd = g.createRadialGradient(0, 0, 4, 0, 0, 62);
  grd.addColorStop(0, 'rgba(255,255,255,0.75)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.4)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(-64, -64, 128, 128);
  shroudMap = new THREE.CanvasTexture(c);
  return shroudMap;
}

export class HalfSeenFigure {
  constructor(kind, height, torchUniforms) {
    this.kind = kind;
    const cards = PAINTED_CARDS[kind];
    this.poses = cards.length ? cards.map((url) => {
      const t = loader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }) : [drawStandIn(kind)];
    const aspect = cards.length ? CARD_ASPECT[kind] : 0.5;
    this.geometry = new THREE.PlaneGeometry(height * aspect, height);
    this.geometry.translate(0, height / 2 - (cards.length ? CARD_FOOT[kind] : 0) * height, 0);
    // The Unlit burns away in the beam; the Moth and the Still One are only lit by it.
    const burnable = kind === 'unlit' ? 1 : 0;
    this.uniforms = { ...torchUniforms, uBurnable: { value: burnable }, uTorchLit: { value: 1 - burnable }, uTime: { value: 0 }, uRim: { value: 0 } };
    this.material = new THREE.MeshBasicMaterial({ map: this.poses[0], transparent: true, depthWrite: false, color: 0xffffff, side: THREE.DoubleSide, fog: false });
    const uniforms = this.uniforms;
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorld;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vWorld;
uniform vec3 uTorchPos;
uniform vec3 uTorchDir;
uniform float uTorchCos;
uniform float uTorchCandela;
uniform float uTime;
uniform float uRim;
uniform float uBurnable;
uniform float uTorchLit;
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}`)
        .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
{
  vec3 v = vWorld - uTorchPos;
  float d = length(v);
  float cosA = dot(v / d, uTorchDir);
  float rim = smoothstep(uTorchCos, mix(uTorchCos, 1.0, 0.5), cosA);
  float lux = uTorchCandela * 0.176 * rim / max(0.25, d * d);
  float n = vnoise(vWorld * 7.0 + vec3(0.0, uTime * 0.7, 0.0)) * 0.6 + vnoise(vWorld * 19.0 - uTime) * 0.4;
  float burn = smoothstep(0.15, 1.4, lux) * uBurnable;
  if (n < burn) discard;
  float edge = smoothstep(burn + 0.12, burn, n) * step(0.01, burn);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 1.0, 0.75) * 1.4, edge);
  diffuseColor.rgb *= 0.8 + 0.4 * uRim;
  diffuseColor.rgb *= mix(1.0, 0.1 + min(1.3, lux * 0.8), uTorchLit);
  diffuseColor.a *= (1.0 - 0.0 * burn);
}`);
    };
    this.material.customProgramCacheKey = () => `half-seen-${kind}`;
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.renderOrder = 5;
    // A faint haze of spent light behind the Unlit, so its dark body stands out against it the way
    // a figure does in a doorway: you see the shape, never the face.
    if (kind === 'unlit') {
      const shroud = new THREE.Mesh(this.geometry.clone().scale(1.9, 1.15, 1), new THREE.MeshBasicMaterial({ map: shroudTexture(), color: 0x7f9a8c, transparent: true, opacity: 0.32, depthWrite: false, fog: false }));
      shroud.position.z = -0.06;
      shroud.renderOrder = 4;
      shroud.frustumCulled = false;
      this.mesh.add(shroud);
      this.shroud = shroud;
    }
    this.mesh.frustumCulled = false;
    this.pose = 0;
  }

  /** Shows pose `i`, at `scale` of the figure's full height (a stoop, a lean). */
  setPose(i, scale = 1) {
    this.pose = Math.max(0, Math.min(this.poses.length - 1, i));
    this.material.map = this.poses[this.pose];
    this.mesh.scale.setScalar(scale);
  }

  /** Stands the card at (x, y, z) and turns it to the camera about the vertical only. */
  place(x, y, z, camera, time) {
    this.mesh.position.set(x, y, z);
    this.mesh.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), 0);
    this.uniforms.uTime.value = time;
    if (this.shroud) {
      // The haze goes as the beam burns the figure away, the same way and at the same light.
      const u = this.uniforms;
      const dx = x - u.uTorchPos.value.x;
      const dy = y + 1.2 - u.uTorchPos.value.y;
      const dz = z - u.uTorchPos.value.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      const cosA = (dx * u.uTorchDir.value.x + dy * u.uTorchDir.value.y + dz * u.uTorchDir.value.z) / d;
      const t = Math.min(1, Math.max(0, (cosA - u.uTorchCos.value) / ((1 - u.uTorchCos.value) * 0.5)));
      const lux = (u.uTorchCandela.value * 0.176 * t * t * (3 - 2 * t)) / Math.max(0.25, d * d);
      this.shroud.material.opacity = 0.32 * Math.min(1, Math.max(0, 1 - (lux - 0.15) / 1.25));
    }
  }
}

/** The torch's beam as shader uniforms, shared by every figure; call `sync` each frame. */
export function torchUniforms() {
  return {
    uTorchPos: { value: new THREE.Vector3() },
    uTorchDir: { value: new THREE.Vector3(0, 0, -1) },
    uTorchCos: { value: 0.9 },
    uTorchCandela: { value: 0 },
  };
}

export function syncTorchUniforms(u, torch, pos, dir) {
  u.uTorchPos.value.copy(pos);
  u.uTorchDir.value.copy(dir);
  u.uTorchCos.value = Math.cos(torch.angle);
  u.uTorchCandela.value = torch.candela();
}
