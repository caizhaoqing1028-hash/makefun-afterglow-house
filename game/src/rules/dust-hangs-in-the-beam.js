// Dust hangs in the beam: twenty years of it, stirred by your walking. Motes drift in the air
// all round you, but you only ever see the ones inside the torch's cone, bright near the lens and
// gone where the light falls off; walls hide the rest. They follow you through the house.
import * as THREE from 'three';

const COUNT = 9000;
const BOX = new THREE.Vector3(7, 3, 7);

export class DustInTheBeam {
  /** `torchUniforms` is the shared beam (position, direction, cone, candela). */
  constructor(scene, torchUniforms) {
    const pos = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT);
    let s = 12345;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < COUNT; i += 1) {
      pos[i * 3] = (rnd() - 0.5) * BOX.x;
      pos[i * 3 + 1] = (rnd() - 0.5) * BOX.y;
      pos[i * 3 + 2] = (rnd() - 0.5) * BOX.z;
      seed[i] = rnd();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.uniforms = { ...torchUniforms, uCentre: { value: new THREE.Vector3() }, uBox: { value: BOX.clone() }, uTime: { value: 0 }, uScale: { value: 600 } };
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float seed;
        uniform vec3 uCentre; uniform vec3 uBox; uniform float uTime; uniform float uScale;
        uniform vec3 uTorchPos; uniform vec3 uTorchDir; uniform float uTorchCos; uniform float uTorchCandela;
        varying float vLight;
        void main() {
          // Drift slowly, sinking a little, and wrap round the box that moves with you.
          vec3 drift = vec3(sin(uTime * 0.13 + seed * 40.0) * 0.25, -uTime * 0.015 * (0.5 + seed), cos(uTime * 0.11 + seed * 23.0) * 0.25);
          vec3 p = position + drift - uCentre;
          p = mod(p + uBox * 0.5, uBox) - uBox * 0.5 + uCentre;
          vec3 v = p - uTorchPos;
          float d = length(v);
          float cosA = dot(v / max(d, 0.001), uTorchDir);
          float rim = smoothstep(uTorchCos, mix(uTorchCos, 1.0, 0.45), cosA);
          float lux = uTorchCandela * 0.176 * rim / max(0.35, d * d);
          float twinkle = 0.55 + 0.45 * sin(uTime * (0.7 + seed * 1.6) + seed * 60.0);
          vLight = clamp(lux * 0.1, 0.0, 1.0) * twinkle * smoothstep(0.25, 0.7, d) * smoothstep(5.0, 2.0, d);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(1.5, (0.007 + 0.012 * seed) * uScale / max(0.2, -mv.z));
        }`,
      fragmentShader: `
        varying float vLight;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float a = smoothstep(0.5, 0.1, length(c)) * vLight;
          if (a < 0.003) discard;
          gl_FragColor = vec4(vec3(0.92, 0.97, 0.94) * a, a);
        }`,
    });
    this.points = new THREE.Points(geo, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 9;
    scene.add(this.points);
  }

  /** Each frame: the box follows the camera; `scale` is the screen's pixels per metre at 1 m. */
  update(dt, camera, height) {
    this.uniforms.uTime.value += dt;
    camera.getWorldPosition(this.uniforms.uCentre.value);
    this.uniforms.uScale.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  }
}
