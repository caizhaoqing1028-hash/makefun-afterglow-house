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
  'wall-darkroom': { painted: './assets/textures/darkroom-wall.jpg', draw: 'blackpaint', tile: 1.6, rough: 0.95, bump: 0.8 },
  'wall-conservatory': { painted: './assets/textures/cellar-brick.jpg', draw: 'brick', tile: 1.4, rough: 0.9, bump: 2.2 },
  'wall-parlour': { painted: null, draw: 'damask', tile: 0.9, rough: 0.9, bump: 0.5 },
  'wall-hall': { painted: null, draw: 'stripe', tile: 1.0, rough: 0.9, bump: 0.5 },
  'wall-dining': { painted: null, draw: 'regency', tile: 1.3, rough: 0.9, bump: 0.6 },
  'wall-shop': { painted: null, draw: 'panelling', tile: 1.6, rough: 0.7, bump: 1.4 },
  'wall-attic': { painted: './assets/textures/attic-boards.jpg', draw: 'boards-dark', tile: 2.0, rough: 0.85, bump: 1.6 },
  'wall-cellar': { painted: './assets/textures/cellar-brick.jpg', draw: 'brick', tile: 1.4, rough: 0.95, bump: 2.4 },
  'floor-boards': { painted: './assets/textures/floor-boards.jpg', draw: 'boards-pale', tile: 2.0, rough: 0.75, bump: 1.6 },
  'floor-boards-dark': { painted: null, draw: 'boards-dark', tile: 2.0, rough: 0.7, bump: 1.6 },
  'floor-lino': { painted: null, draw: 'checker', tile: 1.6, rough: 0.55, bump: 0.6 },
  'floor-tiles': { painted: null, draw: 'quarry', tile: 1.2, rough: 0.6, bump: 1.4 },
  'floor-entry': { painted: null, draw: 'geometric', tile: 1.0, rough: 0.45, bump: 1.0 },
  'floor-lawn': { painted: null, draw: 'lawn', tile: 2.0, rough: 0.95, bump: 2.2 },
  'floor-attic': { painted: './assets/textures/attic-boards.jpg', draw: 'boards-dark', tile: 2.0, rough: 0.85, bump: 1.8 },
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

/** Wallpaper ground: an even tint with vertical sun-fade and the seams between the drops. */
function paper(g, s, rand, [r, gr, b]) {
  g.fillStyle = `rgb(${r},${gr},${b})`;
  g.fillRect(0, 0, s, s);
  const fade = g.createLinearGradient(0, 0, s, 0);
  fade.addColorStop(0, 'rgba(255,255,255,0.03)');
  fade.addColorStop(0.5, 'rgba(0,0,0,0.05)');
  fade.addColorStop(1, 'rgba(255,255,255,0.03)');
  g.fillStyle = fade;
  g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(0, 0, 2, s);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  g.fillRect(2, 0, 2, s);
  for (let i = 0; i < 200; i += 1) {
    g.fillStyle = `rgba(0,0,0,${rand() * 0.04})`;
    g.fillRect(rand() * s, rand() * s, 1, 6 + rand() * 30);
  }
}

/** Foxing: small rust-brown spots and a tide line of damp along the bottom of the paper. */
function foxing(g, s, rand, amount) {
  for (let i = 0; i < 70 * amount; i += 1) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 1 + rand() * 5;
    g.fillStyle = `rgba(60,42,25,${0.1 + rand() * 0.2})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  grime(g, s, rand, amount);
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
    // Tone-on-tone damask: a flame-and-scroll motif a shade lighter than the paper, half-drop
    // repeat, faded where the sun reached it and foxed with brown spots.
    paper(g, s, rand, [74, 76, 68]);
    const motif = (cx, cy, k) => {
      g.save();
      g.translate(cx, cy);
      g.scale(k, k);
      g.beginPath();
      g.moveTo(0, -70);
      g.bezierCurveTo(22, -40, 30, -10, 0, 30);
      g.bezierCurveTo(-30, -10, -22, -40, 0, -70);
      for (const side of [-1, 1]) {
        g.moveTo(0, 10);
        g.bezierCurveTo(side * 30, 0, side * 58, 18, side * 48, 48);
        g.bezierCurveTo(side * 40, 64, side * 18, 56, side * 24, 40);
        g.bezierCurveTo(side * 30, 30, side * 40, 40, side * 34, 48);
        g.moveTo(0, -24);
        g.bezierCurveTo(side * 24, -40, side * 46, -30, side * 44, -8);
        g.bezierCurveTo(side * 40, 6, side * 26, 0, side * 30, -10);
      }
      g.moveTo(0, 30);
      g.lineTo(-10, 70);
      g.lineTo(10, 70);
      g.closePath();
      g.restore();
    };
    g.fillStyle = 'rgba(150,150,138,0.22)';
    g.strokeStyle = 'rgba(20,20,18,0.25)';
    g.lineWidth = 2;
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [0.75, -0.25], [-0.25, 0.75], [1.25, 0.25], [0.25, 1.25]]) {
      motif(x * s, y * s, s / 300);
      g.fill();
      g.stroke();
    }
    foxing(g, s, rand, 1);
  },
  regency(g, s, rand) {
    // Regency stripe for the dining room: broad and narrow bands, a small sprig in the broad.
    paper(g, s, rand, [70, 72, 66]);
    for (let i = 0; i < 4; i += 1) {
      const x = (i / 4) * s;
      g.fillStyle = 'rgba(160,160,148,0.16)';
      g.fillRect(x, 0, s / 8, s);
      g.fillStyle = 'rgba(15,15,14,0.22)';
      g.fillRect(x + s / 8 + s / 32, 0, s / 64, s);
      g.fillRect(x + s / 8 + s / 12, 0, s / 64, s);
      for (let k = 0; k < 4; k += 1) {
        const cx = x + s / 16;
        const cy = (k + (i % 2) * 0.5) * (s / 4) + s / 8;
        g.fillStyle = 'rgba(25,25,22,0.3)';
        g.beginPath();
        g.ellipse(cx, cy, 4, 12, 0, 0, Math.PI * 2);
        g.ellipse(cx - 8, cy + 6, 3, 8, -0.8, 0, Math.PI * 2);
        g.ellipse(cx + 8, cy + 6, 3, 8, 0.8, 0, Math.PI * 2);
        g.fill();
      }
    }
    foxing(g, s, rand, 1.2);
  },
  quarry(g, s, rand) {
    // Quarry tiles: square, each its own shade, worn hollow in the middle, crazed and chipped.
    g.fillStyle = '#1d1b19';
    g.fillRect(0, 0, s, s);
    const n = 4;
    const t = s / n;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const v = 62 + rand() * 26;
        const grad = g.createRadialGradient(x * t + t / 2, y * t + t / 2, 4, x * t + t / 2, y * t + t / 2, t * 0.7);
        grad.addColorStop(0, `rgb(${v + 8},${v + 4},${v})`);
        grad.addColorStop(1, `rgb(${v - 14},${v - 16},${v - 18})`);
        g.fillStyle = grad;
        g.fillRect(x * t + 3, y * t + 3, t - 6, t - 6);
        if (rand() < 0.35) {
          g.strokeStyle = 'rgba(10,10,10,0.5)';
          g.lineWidth = 1;
          g.beginPath();
          let px = x * t + rand() * t;
          let py = y * t + 3;
          g.moveTo(px, py);
          for (let k = 0; k < 5; k += 1) {
            px += (rand() - 0.5) * 30;
            py += t / 5;
            g.lineTo(px, py);
          }
          g.stroke();
        }
      }
    }
    grime(g, s, rand, 2.2);
  },
  geometric(g, s, rand) {
    // The front hall's encaustic floor: dark diamonds in pale squares, a border of small black
    // squares, worn grey along the path from the door.
    const n = 4;
    const t = s / n;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const v = 96 + rand() * 16;
        g.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
        g.fillRect(x * t, y * t, t, t);
        g.fillStyle = `rgb(${30 + rand() * 8},${30},${28})`;
        g.beginPath();
        g.moveTo(x * t + t / 2, y * t + 6);
        g.lineTo(x * t + t - 6, y * t + t / 2);
        g.lineTo(x * t + t / 2, y * t + t - 6);
        g.lineTo(x * t + 6, y * t + t / 2);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(120,118,110,0.5)';
        g.fillRect(x * t + t / 2 - 6, y * t + t / 2 - 6, 12, 12);
        g.strokeStyle = 'rgba(0,0,0,0.5)';
        g.strokeRect(x * t, y * t, t, t);
      }
    }
    grime(g, s, rand, 2);
  },
  stripe(g, s, rand) {
    // The hall's paper: a faded tone-on-tone stripe, darker where hands brushed along it.
    paper(g, s, rand, [80, 80, 74]);
    for (let i = 0; i < 8; i += 1) {
      g.fillStyle = i % 2 ? 'rgba(25,24,22,0.14)' : 'rgba(200,196,186,0.05)';
      g.fillRect((i / 8) * s, 0, s / 16, s);
      g.fillStyle = 'rgba(25,24,22,0.1)';
      g.fillRect((i / 8) * s + s / 12, 0, 2, s);
    }
    const hands = g.createLinearGradient(0, s * 0.45, 0, s * 0.7);
    hands.addColorStop(0, 'rgba(0,0,0,0)');
    hands.addColorStop(0.5, 'rgba(10,9,8,0.12)');
    hands.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hands;
    g.fillRect(0, s * 0.45, s, s * 0.25);
    foxing(g, s, rand, 1);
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
  lawn(g, s, rand) {
    // The lawn gone to seed: dead grass in tussocks, bare earth between, fallen leaves.
    g.fillStyle = '#1c1d17';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i += 1) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 20 + rand() * 60;
      const grad = g.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, 'rgba(12,11,9,0.7)');
      grad.addColorStop(1, 'rgba(12,11,9,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2600; i += 1) {
      const x = rand() * s;
      const y = rand() * s;
      const v = 40 + rand() * 50;
      g.strokeStyle = `rgba(${v},${v + 4},${v - 10},${0.35 + rand() * 0.4})`;
      g.lineWidth = 1 + rand();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rand() - 0.5) * 10, y - 6 - rand() * 14);
      g.stroke();
    }
    for (let i = 0; i < 60; i += 1) {
      g.fillStyle = `rgba(${60 + rand() * 30},${50 + rand() * 20},30,0.6)`;
      g.beginPath();
      g.ellipse(rand() * s, rand() * s, 3 + rand() * 5, 1.5 + rand() * 2, rand() * 3, 0, Math.PI * 2);
      g.fill();
    }
  },
  checker(g, s, rand) {
    // Lino in dull squares, the pattern half worn away, scuffed and lifting at the seams.
    const n = 6;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const dark = (x + y) % 2 === 0;
        const v = dark ? 30 + rand() * 8 : 70 + rand() * 14;
        g.fillStyle = `rgb(${v},${v},${v - 3})`;
        g.fillRect(x * (s / n), y * (s / n), s / n, s / n);
      }
    }
    for (let i = 0; i < 60; i += 1) {
      g.strokeStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '160,160,150'},${0.05 + rand() * 0.08})`;
      g.lineWidth = 1 + rand() * 3;
      g.beginPath();
      const x = rand() * s;
      const y = rand() * s;
      g.moveTo(x, y);
      g.quadraticCurveTo(x + (rand() - 0.5) * 80, y + (rand() - 0.5) * 30, x + (rand() - 0.5) * 120, y + (rand() - 0.5) * 40);
      g.stroke();
    }
    grime(g, s, rand, 2.4);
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
