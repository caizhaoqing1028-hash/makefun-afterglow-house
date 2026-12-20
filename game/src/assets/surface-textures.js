// The surfaces of the house: wallpaper, boards, tiles, plaster, brick. Each set is a colour map
// painted for the house (under game/assets/textures/) when one is shipped, else a stand-in
// drawn here on a canvas; either way its relief is derived in the game from the colour's
// brightness, so the torch rakes real grooves across every wall and floor and nothing is baked.
import * as THREE from 'three';
import { normalMapFromBrightness } from './normal-from-brightness.js';

/**
 * Every surface set: the painted map if there is one, the stand-in to draw otherwise, metres
 * per repeat, roughness and relief depth.
 */
export const SURFACES = {
  'wall-nursery': { painted: './assets/textures/wall-nursery.jpg', draw: 'stars', tile: 1.4, rough: 0.88, bump: 0.6 },
  'wall-darkroom': { painted: null, draw: 'blackpaint', tile: 2.0, rough: 0.95, bump: 0.8 },
  'wall-conservatory': { painted: null, draw: 'brick', tile: 1.6, rough: 0.9, bump: 2.2 },
  'wall-parlour': { painted: null, draw: 'damask', tile: 1.2, rough: 0.9, bump: 0.8 },
  'wall-hall': { painted: null, draw: 'stripe', tile: 1.0, rough: 0.9, bump: 0.5 },
  'wall-dining': { painted: null, draw: 'damask', tile: 1.0, rough: 0.9, bump: 0.8 },
  'wall-shop': { painted: null, draw: 'panelling', tile: 1.6, rough: 0.7, bump: 1.4 },
  'wall-attic': { painted: null, draw: 'boards-dark', tile: 2.0, rough: 0.85, bump: 1.6 },
  'wall-cellar': { painted: null, draw: 'brick', tile: 1.4, rough: 0.95, bump: 2.4 },
  'floor-boards': { painted: './assets/textures/floor-boards.jpg', draw: 'boards-pale', tile: 2.0, rough: 0.75, bump: 1.6 },
  'floor-boards-dark': { painted: null, draw: 'boards-dark', tile: 2.0, rough: 0.7, bump: 1.6 },
  'floor-lino': { painted: null, draw: 'checker', tile: 1.6, rough: 0.55, bump: 0.6 },
  'floor-tiles': { painted: null, draw: 'checker', tile: 1.2, rough: 0.5, bump: 1.4 },
  'floor-attic': { painted: null, draw: 'boards-dark', tile: 2.4, rough: 0.85, bump: 1.8 },
  'floor-cellar': { painted: null, draw: 'flags', tile: 2.0, rough: 0.35, bump: 2.0 },
  plaster: { painted: './assets/textures/plaster.jpg', draw: 'plaster', tile: 2.4, rough: 0.95, bump: 0.7 },
  wainscot: { painted: './assets/textures/wainscot.jpg', draw: 'panelling', tile: 1.6, rough: 0.65, bump: 2.0 },
  'tiles-white': { painted: null, draw: 'tiles', tile: 1.2, rough: 0.35, bump: 1.6 },
  rafters: { painted: null, draw: 'boards-dark', tile: 2.0, rough: 0.85, bump: 1.6 },
};

const loader = new THREE.TextureLoader();
const cache = new Map();

/** A seeded pseudo-random source so the stand-ins look the same every run. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Grime: soft dark blotches and speckle, laid over any stand-in so no wall reads as clean. */
function grime(g, size, rand, amount) {
  for (let i = 0; i < 40 * amount; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * size * 0.18;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(10,10,8,${0.05 + rand() * 0.1})`);
    grad.addColorStop(1, 'rgba(10,10,8,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 900 * amount; i += 1) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${rand() * 0.05})`;
    g.fillRect(rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2);
  }
}

/** Floorboards: long planks with grain streaks and dark gaps between them. */
function boards(g, s, rand, base) {
  const planks = 6;
  for (let i = 0; i < planks; i += 1) {
    const y0 = (i / planks) * s;
    const h = s / planks;
    const tone = base + (rand() - 0.5) * 24;
    g.fillStyle = `rgb(${tone},${tone * 0.95},${tone * 0.88})`;
    g.fillRect(0, y0, s, h);
    for (let k = 0; k < 26; k += 1) {
      const gy = y0 + rand() * h;
      g.strokeStyle = `rgba(0,0,0,${0.05 + rand() * 0.12})`;
      g.lineWidth = 1 + rand() * 2;
      g.beginPath();
      g.moveTo(0, gy);
      g.bezierCurveTo(s * 0.3, gy + (rand() - 0.5) * 6, s * 0.7, gy + (rand() - 0.5) * 6, s, gy);
      g.stroke();
    }
    const joint = rand() * s;
    g.fillStyle = 'rgba(0,0,0,0.7)';
    g.fillRect(joint, y0, 3, h);
    g.fillRect(0, y0, s, 3);
  }
  grime(g, s, rand, 0.8);
}

const DRAW = {
  stars(g, s, rand) {
    g.fillStyle = '#6a6f70';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 28; i += 1) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 6 + rand() * 9;
      g.fillStyle = 'rgba(205,210,200,0.5)';
      g.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = k % 2 === 0 ? r : r * 0.45;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.fill();
    }
    grime(g, s, rand, 1);
  },
  damask(g, s, rand) {
    g.fillStyle = '#55524d';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(30,28,26,0.55)';
    g.lineWidth = 5;
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const cx = (col + (row % 2) * 0.5) * (s / 3) + s / 6;
        const cy = row * (s / 3) + s / 6;
        for (let k = 0; k < 4; k += 1) {
          g.beginPath();
          g.ellipse(cx, cy, s * 0.06 + k * 6, s * 0.13 - k * 7, 0, 0, Math.PI * 2);
          g.stroke();
        }
      }
    }
    grime(g, s, rand, 1.3);
  },
  stripe(g, s, rand) {
    g.fillStyle = '#5e5d58';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i += 1) {
      g.fillStyle = i % 2 ? 'rgba(25,24,22,0.35)' : 'rgba(200,196,186,0.12)';
      g.fillRect((i / 8) * s, 0, s / 16, s);
    }
    grime(g, s, rand, 1.2);
  },
  blackpaint(g, s, rand) {
    g.fillStyle = '#1c1d1d';
    g.fillRect(0, 0, s, s);
    grime(g, s, rand, 2);
  },
  panelling(g, s, rand) {
    boards(g, s, rand, 68);
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    g.lineWidth = 8;
    g.strokeRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84);
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    g.lineWidth = 3;
    g.strokeRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8);
  },
  tiles(g, s, rand) {
    g.fillStyle = '#3a3b3a';
    g.fillRect(0, 0, s, s);
    const n = 8;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const v = 150 + rand() * 30;
        g.fillStyle = `rgb(${v},${v + 2},${v})`;
        g.fillRect(x * (s / n) + 2, y * (s / n) + 2, s / n - 4, s / n - 4);
      }
    }
    grime(g, s, rand, 1.4);
  },
  checker(g, s, rand) {
    const n = 6;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const dark = (x + y) % 2 === 0;
        const v = dark ? 40 + rand() * 10 : 130 + rand() * 20;
        g.fillStyle = `rgb(${v},${v},${v - 4})`;
        g.fillRect(x * (s / n), y * (s / n), s / n, s / n);
        g.strokeStyle = 'rgba(0,0,0,0.6)';
        g.strokeRect(x * (s / n), y * (s / n), s / n, s / n);
      }
    }
    grime(g, s, rand, 1.4);
  },
  brick(g, s, rand) {
    g.fillStyle = '#2c2b29';
    g.fillRect(0, 0, s, s);
    const rows = 8;
    for (let r = 0; r < rows; r += 1) {
      const offset = r % 2 ? s / 8 : 0;
      for (let c = -1; c < 4; c += 1) {
        const v = 70 + rand() * 30;
        g.fillStyle = `rgb(${v},${v * 0.96},${v * 0.9})`;
        g.fillRect(c * (s / 4) + offset + 3, r * (s / rows) + 3, s / 4 - 6, s / rows - 6);
      }
    }
    grime(g, s, rand, 2);
  },
  flags(g, s, rand) {
    g.fillStyle = '#262625';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9; i += 1) {
      const x = (i % 3) * (s / 3);
      const y = Math.floor(i / 3) * (s / 3);
      const v = 60 + rand() * 25;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x + 4, y + 4, s / 3 - 8, s / 3 - 8);
    }
    grime(g, s, rand, 2.5);
  },
  'boards-pale'(g, s, rand) {
    boards(g, s, rand, 110);
  },
  'boards-dark'(g, s, rand) {
    boards(g, s, rand, 66);
  },
  plaster(g, s, rand) {
    g.fillStyle = '#77756f';
    g.fillRect(0, 0, s, s);
    grime(g, s, rand, 2);
  },
};

/** The colour map of a set and the drawable its relief is read from. */
function colourMap(name, spec, onReady) {
  if (spec.painted) {
    const tex = loader.load(spec.painted, (t) => onReady(t.image));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  (DRAW[spec.draw] ?? DRAW.plaster)(c.getContext('2d'), size, seeded(name.length * 977 + name.charCodeAt(0)));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  onReady(c);
  return tex;
}

/**
 * A material for a surface set, tiled by world metres (the builders write UVs in metres and
 * the texture repeats once per `tile`).
 */
export function surfaceMaterial(name) {
  if (cache.has(name)) return cache.get(name);
  const spec = SURFACES[name] ?? SURFACES.plaster;
  const material = new THREE.MeshStandardMaterial({ roughness: spec.rough, metalness: 0 });
  const normal = new THREE.Texture();
  const tex = colourMap(name, spec, (drawable) => {
    normalMapFromBrightness(drawable, spec.bump, normal);
    material.needsUpdate = true;
  });
  for (const t of [tex, normal]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / spec.tile, 1 / spec.tile);
    t.anisotropy = 8;
  }
  material.map = tex;
  material.normalMap = normal;
  material.userData.surface = name;
  cache.set(name, material);
  return material;
}
