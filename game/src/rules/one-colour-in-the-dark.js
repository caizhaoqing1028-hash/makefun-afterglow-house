// Its own palette of dark and one colour. Every frame is drawn into a buffer first and then graded:
// anything that is not the phosphor green of the paint is pressed toward a cold grey, the edges of
// the frame fall away into black, and a faint grain moves over it like dust in the beam. What is
// left is the dark and the one colour the house was painted in.
import * as THREE from 'three';

/** The one colour (the paint's glow) and the dark the house sits in. */
export const PALETTE = {
  glow: new THREE.Color('#8cffc0'),
  dark: new THREE.Color(0x010202),
  fogDensity: 0.04,
};

const vertexShader = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const fragmentShader = `
uniform sampler2D tFrame;
uniform sampler2D tBloom;
uniform float uBloom;
uniform float uTime;
uniform vec2 uSize;
uniform float uDread;
varying vec2 vUv;
// Grain from whole pixel coordinates (a sine hash of large numbers draws diagonal stripes).
float grain(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  vec3 c = texture2D(tFrame, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // How much of this pixel is the paint's green rather than any other hue.
  float greenness = clamp((c.g - max(c.r, c.b)) / (l + 1e-3) * 1.6, 0.0, 1.0);
  vec3 cold = vec3(l) * vec3(0.9, 0.97, 1.0);
  c = mix(cold, c, smoothstep(0.08, 0.45, greenness));
  // The paint's glow bleeds a little into the dark round it.
  c += texture2D(tBloom, vUv).rgb * uBloom;
  // The frame falls away at its edges, more so as the dread rises.
  float r = length((vUv - 0.5) * vec2(uSize.x / uSize.y, 1.0));
  c *= mix(1.0, smoothstep(1.05, 0.25, r), 0.55 + 0.25 * uDread);
  c += (grain(floor(vUv * uSize) + floor(fract(uTime * 0.37) * 997.0)) - 0.5) * 0.018;
  gl_FragColor = vec4(max(c, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;


// The glow's halo: the paint's green, taken from the frame at a quarter size and blurred twice.
const brightShader = `
uniform sampler2D tFrame;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tFrame, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float g = clamp((c.g - max(c.r, c.b)) / (l + 1e-3) * 1.6, 0.0, 1.0);
  gl_FragColor = vec4(c * g * smoothstep(0.05, 0.5, l), 1.0);
}`;
const blurShader = `
uniform sampler2D tSrc;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(tSrc, vUv).rgb * 0.227;
  sum += (texture2D(tSrc, vUv + uStep * 1.38).rgb + texture2D(tSrc, vUv - uStep * 1.38).rgb) * 0.316;
  sum += (texture2D(tSrc, vUv + uStep * 3.23).rgb + texture2D(tSrc, vUv - uStep * 3.23).rgb) * 0.070;
  gl_FragColor = vec4(sum, 1.0);
}`;

export class OneColourGrade {
  constructor(renderer) {
    this.renderer = renderer;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { tFrame: { value: this.target.texture }, tBloom: { value: null }, uBloom: { value: 0.85 }, uTime: { value: 0 }, uSize: { value: size.clone() }, uDread: { value: 0 } },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.screen = new THREE.Scene();
    this.screen.add(this.quad);
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const q = { x: Math.max(1, Math.floor(size.x / 4)), y: Math.max(1, Math.floor(size.y / 4)) };
    this.bloomA = new THREE.WebGLRenderTarget(q.x, q.y, { type: THREE.HalfFloatType });
    this.bloomB = new THREE.WebGLRenderTarget(q.x, q.y, { type: THREE.HalfFloatType });
    this.material.uniforms.tBloom.value = this.bloomA.texture;
    const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.bright = pass(brightShader, { tFrame: { value: this.target.texture } });
    this.blur = pass(blurShader, { tSrc: { value: null }, uStep: { value: new THREE.Vector2() } });
  }

  /** Draws the quad with `material` into `target`. */
  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.screen, this.flat);
  }

  resize() {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.target.setSize(size.x, size.y);
    this.material.uniforms.uSize.value.copy(size);
    this.bloomA.setSize(Math.max(1, Math.floor(size.x / 4)), Math.max(1, Math.floor(size.y / 4)));
    this.bloomB.setSize(Math.max(1, Math.floor(size.x / 4)), Math.max(1, Math.floor(size.y / 4)));
  }

  /** Draws the scene through the grade; `dread` (0..1) closes the frame in. */
  render(scene, camera, time, dread = 0) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uDread.value = dread;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    // The halo: bright green at a quarter size, blurred across and down, twice as wide the second time.
    const w = this.bloomA.width;
    const h = this.bloomA.height;
    this.pass(this.bright, this.bloomA);
    for (const spread of [1, 2.5]) {
      this.blur.uniforms.tSrc.value = this.bloomA.texture;
      this.blur.uniforms.uStep.value.set(spread / w, 0);
      this.pass(this.blur, this.bloomB);
      this.blur.uniforms.tSrc.value = this.bloomB.texture;
      this.blur.uniforms.uStep.value.set(0, spread / h);
      this.pass(this.blur, this.bloomA);
    }
    this.pass(this.material, null);
  }
}
