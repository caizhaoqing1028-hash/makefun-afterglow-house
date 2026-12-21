// The afterglow: every wall, floor and ceiling in the house is coated in luminous paint. Where
// the torch beam falls, the paint drinks light (faster the closer and the more squarely it is
// lit) and then gives it back as a cold green glow that fades over about twenty seconds. The
// charge lives in a grid of quarter-metre cells over the whole house; walls stop the beam,
// so the far side of a corner never charges. Wet stone and glass hold almost nothing.
import * as THREE from 'three';

export const CELL = 0.25;
const CELL_Y = 0.35;
const MIN = new THREE.Vector3(-0.5, -3.4, -0.5);
// East to the end of the garden, south to the front of the house.
const NX = Math.ceil((26.5 - MIN.x) / CELL);
const NZ = Math.ceil((18.5 - MIN.z) / CELL);
const NY = Math.ceil((6.2 - MIN.y) / CELL_Y);
const SIZE = new THREE.Vector3(NX * CELL, NY * CELL_Y, NZ * CELL);

/** Seconds for the glow to fall to a third, and the slow linear bleed that ends it. */
const FADE_TAU = 9;
const FADE_BLEED = 0.011;
/** Below this charge the paint is spent: the dark is back, and the Unlit may stand there. */
export const SPENT = 0.12;
/** The one colour of the game: phosphor green, in linear light. */
export const GLOW_COLOUR = new THREE.Color('#8cffc0');

export class Afterglow {
  /** `house` gives the storeys and rooms ({ LEVELS, ROOMS }); `collision` the wall lines. */
  constructor(collision, house) {
    this.levels = house.LEVELS;
    this.rooms = house.ROOMS;
    this.charge = new Float32Array(NX * NY * NZ);
    this.hold = new Float32Array(NX * NY * NZ).fill(1);
    this.bytes = new Uint8Array(NX * NY * NZ);
    this.texture = new THREE.Data3DTexture(this.bytes, NX, NY, NZ);
    this.texture.format = THREE.RedFormat;
    this.texture.type = THREE.UnsignedByteType;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.unpackAlignment = 1;
    this.texture.needsUpdate = true;
    this.uniforms = {
      uGlow: { value: this.texture },
      uGlowMin: { value: MIN.clone() },
      uGlowSize: { value: SIZE.clone() },
      uGlowColour: { value: GLOW_COLOUR.clone() },
      uGlowGain: { value: 1.0 },
      uGlowMarks: { value: null },
    };
    this.walls = this.rasteriseWalls(collision);
    this.markHolding();
    this.paintedThisFrame = 0;
    this.totalPainted = 0;
  }

  index(ix, iy, iz) {
    return (iz * NY + iy) * NX + ix;
  }

  cellOf(x, y, z) {
    return [Math.floor((x - MIN.x) / CELL), Math.floor((y - MIN.y) / CELL_Y), Math.floor((z - MIN.z) / CELL)];
  }

  /** One blocking map per level: the cells a wall line passes through. */
  rasteriseWalls(collision) {
    const maps = {};
    for (const level of Object.keys(this.levels)) maps[level] = new Uint8Array(NX * NZ);
    for (const s of collision) {
      const map = maps[s.level];
      const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
      const steps = Math.max(1, Math.ceil(len / (CELL * 0.5)));
      for (let i = 0; i <= steps; i += 1) {
        const x = s.x0 + ((s.x1 - s.x0) * i) / steps;
        const z = s.z0 + ((s.z1 - s.z0) * i) / steps;
        const ix = Math.floor((x - MIN.x) / CELL);
        const iz = Math.floor((z - MIN.z) / CELL);
        if (ix >= 0 && ix < NX && iz >= 0 && iz < NZ) map[iz * NX + ix] = 1;
      }
    }
    return maps;
  }

  /** Wet cellar stone and the conservatory's glass barely take the paint. */
  markHolding() {
    for (const room of this.rooms) {
      const lv = this.levels[room.level];
      const [ix0, iy0, iz0] = this.cellOf(room.x0, lv.floor, room.z0);
      const [ix1, iy1, iz1] = this.cellOf(room.x1, lv.floor + lv.ceiling, room.z1);
      for (let iz = Math.max(0, iz0); iz <= Math.min(NZ - 1, iz1); iz += 1) {
        for (let ix = Math.max(0, ix0); ix <= Math.min(NX - 1, ix1); ix += 1) {
          for (let iy = Math.max(0, iy0); iy <= Math.min(NY - 1, iy1); iy += 1) {
            let hold = 1;
            if (room.wet && iy <= iy0 + 1) hold = 0.12;
            if (room.glass) {
              const x = MIN.x + (ix + 0.5) * CELL;
              const z = MIN.z + (iz + 0.5) * CELL;
              const y = MIN.y + (iy + 0.5) * CELL_Y - lv.floor;
              if (y > 0.75 && ((room.glass.includes('north') && z < room.z0 + 0.45) || (room.glass.includes('east') && x > room.x1 - 0.45))) hold = 0.05;
            }
            this.hold[this.index(ix, iy, iz)] = Math.min(this.hold[this.index(ix, iy, iz)], hold);
          }
        }
      }
    }
  }

  /** True when the straight line between two floor points crosses no wall on `level`. */
  clearLine(level, ax, az, bx, bz) {
    const map = this.walls[level];
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    const steps = Math.ceil(dist / (CELL * 0.5));
    const tx = Math.floor((bx - MIN.x) / CELL);
    const tz = Math.floor((bz - MIN.z) / CELL);
    for (let i = 1; i < steps; i += 1) {
      const x = ax + (dx * i) / steps;
      const z = az + (dz * i) / steps;
      const ix = Math.floor((x - MIN.x) / CELL);
      const iz = Math.floor((z - MIN.z) / CELL);
      if (ix === tx && iz === tz) break;
      if (map[iz * NX + ix]) return false;
    }
    return true;
  }

  /**
   * Charges the paint the beam falls on this frame. `torch` gives candela, cone angle and lux;
   * `origin`/`dir` the beam; `level` the storey the player stands on.
   */
  chargeFromBeam(torch, origin, dir, level, dt) {
    this.paintedThisFrame = 0;
    const candela = torch.candela();
    if (candela <= 0) return;
    const lv = this.levels[level];
    const reach = Math.min(11, torch.reach() * 1.35 + 1);
    const cosCut = Math.cos(torch.angle);
    const [cx0, , cz0] = this.cellOf(origin.x - reach, 0, origin.z - reach);
    const [cx1, , cz1] = this.cellOf(origin.x + reach, 0, origin.z + reach);
    const iy0 = Math.max(0, Math.floor((lv.floor - MIN.y) / CELL_Y));
    const iy1 = Math.min(NY - 1, Math.floor((lv.floor + lv.ceiling + 0.1 - MIN.y) / CELL_Y));
    for (let iz = Math.max(0, cz0); iz <= Math.min(NZ - 1, cz1); iz += 1) {
      const z = MIN.z + (iz + 0.5) * CELL;
      for (let ix = Math.max(0, cx0); ix <= Math.min(NX - 1, cx1); ix += 1) {
        const x = MIN.x + (ix + 0.5) * CELL;
        const vx = x - origin.x;
        const vz = z - origin.z;
        const flat = Math.hypot(vx, vz);
        if (flat > reach) continue;
        if (this.walls[level][iz * NX + ix]) continue;
        let seen = null;
        for (let iy = iy0; iy <= iy1; iy += 1) {
          const y = MIN.y + (iy + 0.5) * CELL_Y;
          const vy = y - origin.y;
          const d = Math.hypot(flat, vy);
          if (d < 0.2) continue;
          const cos = (vx * dir.x + vy * dir.y + vz * dir.z) / d;
          if (cos < cosCut) continue;
          if (seen === null) seen = this.clearLine(level, origin.x, origin.z, x, z);
          if (!seen) break;
          const lux = torch.luxAt(d, Math.acos(Math.min(1, cos)));
          const k = this.index(ix, iy, iz);
          const before = this.charge[k];
          this.charge[k] = Math.min(1, before + dt * 0.3 * lux * this.hold[k]);
          this.paintedThisFrame += this.charge[k] - before;
        }
      }
    }
    this.totalPainted += this.paintedThisFrame;
  }

  /** Lets every cell's glow fall away, and writes the grid to the texture the materials read. */
  fade(dt) {
    const keep = Math.exp(-dt / FADE_TAU);
    const bleed = FADE_BLEED * dt;
    const c = this.charge;
    const b = this.bytes;
    for (let i = 0; i < c.length; i += 1) {
      let v = c[i];
      if (v <= 0) {
        b[i] = 0;
        continue;
      }
      v = v * keep - bleed;
      if (v < 0) v = 0;
      c[i] = v;
      b[i] = v * 255;
    }
    this.texture.needsUpdate = true;
  }

  /** Charge of the paint at a point (0 spent, 1 fresh). */
  chargeAt(x, y, z) {
    const [ix, iy, iz] = this.cellOf(x, y, z);
    if (ix < 0 || iy < 0 || iz < 0 || ix >= NX || iy >= NY || iz >= NZ) return 0;
    return this.charge[this.index(ix, iy, iz)];
  }

  /** The brightest charge in the floor-level cells around a point on a level. */
  floorCharge(x, z, level, radius = 0) {
    const y = this.levels[level].floor + 0.15;
    if (radius <= 0) return this.chargeAt(x, y, z);
    let best = 0;
    for (let dz = -radius; dz <= radius + 1e-6; dz += CELL) {
      for (let dx = -radius; dx <= radius + 1e-6; dx += CELL) best = Math.max(best, this.chargeAt(x + dx, y, z + dz));
    }
    return best;
  }

  /** Takes charge out of the paint around a point (the Moth drinks it); returns what it took. */
  drain(x, y, z, radius, amount) {
    let taken = 0;
    const [ix0, iy0, iz0] = this.cellOf(x - radius, y - radius, z - radius);
    const [ix1, iy1, iz1] = this.cellOf(x + radius, y + radius, z + radius);
    for (let iz = Math.max(0, iz0); iz <= Math.min(NZ - 1, iz1); iz += 1) {
      for (let iy = Math.max(0, iy0); iy <= Math.min(NY - 1, iy1); iy += 1) {
        for (let ix = Math.max(0, ix0); ix <= Math.min(NX - 1, ix1); ix += 1) {
          const k = this.index(ix, iy, iz);
          const t = Math.min(this.charge[k], amount);
          this.charge[k] -= t;
          taken += t;
        }
      }
    }
    return taken;
  }

  /** Lights a patch of paint directly, as a wound music box or a lamp does. */
  glowPatch(x, y, z, radius, level = 1) {
    const [ix0, iy0, iz0] = this.cellOf(x - radius, y - radius, z - radius);
    const [ix1, iy1, iz1] = this.cellOf(x + radius, y + radius, z + radius);
    for (let iz = Math.max(0, iz0); iz <= Math.min(NZ - 1, iz1); iz += 1) {
      for (let iy = Math.max(0, iy0); iy <= Math.min(NY - 1, iy1); iy += 1) {
        for (let ix = Math.max(0, ix0); ix <= Math.min(NX - 1, ix1); ix += 1) {
          const k = this.index(ix, iy, iz);
          this.charge[k] = Math.max(this.charge[k], level * this.hold[k]);
        }
      }
    }
  }

  /** Clears every cell (a new night). */
  reset() {
    this.charge.fill(0);
    this.bytes.fill(0);
    this.texture.needsUpdate = true;
  }

  /**
   * Teaches a house material to glow where its paint holds charge: world position and normal
   * go to the fragment shader, which samples the grid a little in front of the surface and
   * adds green light, brightest where the father's brush marks are.
   */
  paint(material) {
    if (material.userData.glowPainted) return;
    material.userData.glowPainted = true;
    const uniforms = this.uniforms;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlowPos;\nvarying vec3 vGlowNormal;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGlowPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvGlowNormal = normalize(mat3(modelMatrix) * objectNormal);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vGlowPos;
varying vec3 vGlowNormal;
uniform highp sampler3D uGlow;
uniform vec3 uGlowMin;
uniform vec3 uGlowSize;
uniform vec3 uGlowColour;
uniform float uGlowGain;
uniform sampler2D uGlowMarks;
float brushMarks(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0));
  w /= (w.x + w.y + w.z);
  float a = texture2D(uGlowMarks, p.zy * 0.34).r;
  float b = texture2D(uGlowMarks, p.xz * 0.34).r;
  float c = texture2D(uGlowMarks, p.xy * 0.34).r;
  return a * w.x + b * w.y + c * w.z;
}
float dustHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float dustNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dustHash(i), dustHash(i + vec2(1.0, 0.0)), f.x), mix(dustHash(i + vec2(0.0, 1.0)), dustHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
{
  // Twenty years of dust on everything that faces up: patchy on the boards, thick in drifts.
  float up = smoothstep(0.55, 0.95, normalize(vGlowNormal).y);
  float drift = dustNoise(vGlowPos.xz * 1.7) * 0.6 + dustNoise(vGlowPos.xz * 6.0) * 0.4;
  float dust = up * smoothstep(0.25, 0.85, drift) * 0.42;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.59, 0.56), dust);
}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec3 gp = (vGlowPos + normalize(vGlowNormal) * 0.13 - uGlowMin) / uGlowSize;
  float charge = texture(uGlow, gp).r;
  float marks = brushMarks(vGlowPos, normalize(vGlowNormal));
  float onFloor = step(0.7, normalize(vGlowNormal).y);
  float floorDim = mix(1.0, 0.3, onFloor);
  float lit = charge * charge * (0.035 + 1.35 * marks) * floorDim;
  // The edge of the light on the floor: the line where the glow is just spent, which it may cross.
  float edge = smoothstep(0.085, 0.12, charge) * (1.0 - smoothstep(0.12, 0.16, charge));
  lit += edge * onFloor * (0.3 + 0.8 * marks);
  totalEmissiveRadiance += uGlowColour * lit * uGlowGain;
}`);
    };
    material.customProgramCacheKey = () => 'afterglow';
    material.needsUpdate = true;
  }
}

export { MIN as GLOW_MIN, SIZE as GLOW_SIZE, NX as GLOW_NX, NZ as GLOW_NZ };
