// Light that falls off: the torch is a real spotlight held at the right hand, its brightness
// dropping with the square of distance and softening toward the rim of its cone, throwing hard
// shadows off every chair leg and door frame. Its reach is the distance at which it still lights
// a wall enough to see, and that reach shrinks as the battery runs down.
import * as THREE from 'three';

/** Candela at a full battery, cone half-angles for the wide and the narrowed beam. */
const FULL_CANDELA = 210;
const WIDE_ANGLE = 0.52;
const NARROW_ANGLE = 0.27;
/** How quickly the beam catches up with where you look (per second): a held torch swings, it does not snap. */
const SWING = 7;
/** The illuminance (lux) below which a lit surface reads as dark. */
export const SEEN_LUX = 0.55;

/** A beam pattern for the lens: a hot core, a soft ring and the smudges of an old reflector. */
function drawBeamPattern() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  const core = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.32, 'rgba(235,235,235,0.95)');
  core.addColorStop(0.42, 'rgba(255,255,255,1)');
  core.addColorStop(0.5, 'rgba(170,170,170,0.7)');
  core.addColorStop(0.9, 'rgba(60,60,60,0.25)');
  core.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = core;
  g.fillRect(0, 0, size, size);
  // Smudges on the lens: darker soft blots inside the beam.
  let s = 7;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 14; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = rand() * size * 0.36;
    const x = size / 2 + Math.cos(a) * r;
    const y = size / 2 + Math.sin(a) * r;
    const rad = 8 + rand() * 26;
    const blot = g.createRadialGradient(x, y, 0, x, y, rad);
    blot.addColorStop(0, `rgba(0,0,0,${0.12 + rand() * 0.18})`);
    blot.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = blot;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class TorchBeam {
  constructor(camera, scene) {
    this.camera = camera;
    this.light = new THREE.SpotLight(0xdfe6e2, FULL_CANDELA, 0, WIDE_ANGLE, 0.55, 2);
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(1024, 1024);
    this.light.shadow.camera.near = 0.15;
    this.light.shadow.camera.far = 18;
    this.light.shadow.bias = -0.0006;
    this.light.shadow.normalBias = 0.02;
    // The old reflector's pattern: the painted lens when it loads, a drawn one until then.
    this.light.map = drawBeamPattern();
    new THREE.TextureLoader().load('./assets/textures/torch-gobo.png', (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      this.light.map = t;
    });
    // Held low at the right hand, pointing where the eye looks.
    this.light.position.set(0.22, -0.28, -0.1);
    this.light.target.position.set(0.0, -0.1, -4);
    camera.add(this.light);
    camera.add(this.light.target);
    // The spill: the dim wide ring every real torch throws around its hot spot.
    this.spill = new THREE.SpotLight(0xc9d4cf, FULL_CANDELA * 0.06, 0, 1.05, 1.0, 2);
    this.spill.position.copy(this.light.position);
    this.spill.target.position.copy(this.light.target.position);
    camera.add(this.spill);
    camera.add(this.spill.target);
    scene.add(camera);
    this.aim = new THREE.Vector3(0, 0, -1);
    this.aimReady = false;
    this.haze = this.makeHaze();
    camera.add(this.haze);
    this.on = true;
    this.narrow = false;
    this.charge = 1;
    this.flicker = 0;
    this.angle = WIDE_ANGLE;
  }

  /**
   * The beam made visible: a long cone of dust lit from inside, brightest at the lens and along
   * its axis, thinning to nothing at its rim and its far end, the way torchlight hangs in a
   * room that has been shut for twenty years.
   */
  makeHaze() {
    const length = 7;
    const geo = new THREE.ConeGeometry(Math.tan(WIDE_ANGLE) * length, length, 40, 1, true);
    geo.translate(0, -length / 2, 0);
    geo.rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uStrength: { value: 0.06 }, uLength: { value: length } },
      vertexShader: `varying vec3 vLocal; varying vec3 vView; varying vec3 vNormalV;
        void main() { vLocal = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = -mv.xyz; vNormalV = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uStrength; uniform float uLength; varying vec3 vLocal; varying vec3 vView; varying vec3 vNormalV;
        void main() {
          float along = clamp(-vLocal.z / uLength, 0.0, 1.0);
          float facing = abs(dot(normalize(vView), vNormalV));
          float a = uStrength * pow(1.0 - along, 2.2) * pow(facing, 1.5);
          gl_FragColor = vec4(vec3(0.85, 0.92, 0.88) * a, a);
        }`,
    });
    const haze = new THREE.Mesh(geo, material);
    haze.position.copy(this.light.position);
    haze.lookAt(this.light.target.position);
    haze.renderOrder = 10;
    haze.frustumCulled = false;
    return haze;
  }

  /** Candela now: full at a full battery, sagging steeply in the last fifth. */
  candela() {
    if (!this.on || this.charge <= 0) return 0;
    const sag = this.charge > 0.2 ? 0.55 + 0.45 * this.charge : 0.55 * (this.charge / 0.2) ** 0.7;
    const focus = this.narrow ? 2.6 : 1;
    return FULL_CANDELA * sag * focus * (1 - this.flicker);
  }

  /**
   * The reach of the beam: the distance at which a surface square to it still gets SEEN_LUX,
   * from E = I / d². This is the number the readout shows and the threat reads.
   */
  reach() {
    const i = this.candela();
    return i > 0 ? Math.sqrt(i / SEEN_LUX) * 0.34 : 0;
  }

  /** Illuminance (lux) the beam puts on a point at `distance` and `offAxis` radians off its axis. */
  luxAt(distance, offAxis) {
    if (offAxis > this.angle) return 0;
    const rim = offAxis < this.angle * 0.45 ? 1 : 1 - (offAxis - this.angle * 0.45) / (this.angle * 0.55);
    return (this.candela() * Math.max(0, rim)) / Math.max(0.25, distance * distance) * 0.176;
  }

  /** Swings the beam toward where the eye looks: it trails a fast turn by a moment. */
  swing(dt) {
    const cam = this.camera;
    cam.updateMatrixWorld();
    const lens = new THREE.Vector3();
    this.light.getWorldPosition(lens);
    const want = cam.localToWorld(new THREE.Vector3(0, -0.1, -4)).sub(lens).normalize();
    if (!this.aimReady) {
      this.aim.copy(want);
      this.aimReady = true;
    } else this.aim.lerp(want, 1 - Math.exp(-SWING * dt)).normalize();
    const far = lens.clone().addScaledVector(this.aim, 4);
    this.haze.lookAt(far);
    const local = cam.worldToLocal(far.clone());
    this.light.target.position.copy(local);
    this.spill.target.position.copy(local);
  }

  update(dt) {
    this.swing(dt);
    const target = this.narrow ? NARROW_ANGLE : WIDE_ANGLE;
    this.angle += (target - this.angle) * (1 - Math.exp(-10 * dt));
    this.light.angle = this.angle;
    this.light.penumbra = this.narrow ? 0.3 : 0.4;
    this.light.intensity = this.candela();
    this.spill.intensity = this.candela() * (this.narrow ? 0.02 : 0.06);
    this.haze.visible = this.candela() > 0;
    this.haze.material.uniforms.uStrength.value = 0.06 * (this.candela() / FULL_CANDELA);
    const spread = Math.tan(this.angle) / Math.tan(WIDE_ANGLE);
    this.haze.scale.set(spread, spread, 1);
  }

  /** World position and direction of the beam this frame. */
  ray(outPos, outDir) {
    this.light.getWorldPosition(outPos);
    const t = new THREE.Vector3();
    this.light.target.getWorldPosition(t);
    outDir.copy(t).sub(outPos).normalize();
  }
}
