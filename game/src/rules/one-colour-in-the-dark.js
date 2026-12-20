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
uniform float uTime;
uniform vec2 uSize;
uniform float uDread;
varying vec2 vUv;
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture2D(tFrame, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // How much of this pixel is the paint's green rather than any other hue.
  float greenness = clamp((c.g - max(c.r, c.b)) / (l + 1e-3) * 1.6, 0.0, 1.0);
  vec3 cold = vec3(l) * vec3(0.9, 0.97, 1.0);
  c = mix(cold, c, smoothstep(0.08, 0.45, greenness));
  // The frame falls away at its edges, more so as the dread rises.
  float r = length((vUv - 0.5) * vec2(uSize.x / uSize.y, 1.0));
  c *= mix(1.0, smoothstep(1.05, 0.25, r), 0.55 + 0.25 * uDread);
  c += (grain(vUv * uSize + uTime * 61.0) - 0.5) * 0.018;
  gl_FragColor = vec4(max(c, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class OneColourGrade {
  constructor(renderer) {
    this.renderer = renderer;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { tFrame: { value: this.target.texture }, uTime: { value: 0 }, uSize: { value: size.clone() }, uDread: { value: 0 } },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.screen = new THREE.Scene();
    this.screen.add(this.quad);
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  resize() {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.target.setSize(size.x, size.y);
    this.material.uniforms.uSize.value.copy(size);
  }

  /** Draws the scene through the grade; `dread` (0..1) closes the frame in. */
  render(scene, camera, time, dread = 0) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uDread.value = dread;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.screen, this.flat);
  }
}
