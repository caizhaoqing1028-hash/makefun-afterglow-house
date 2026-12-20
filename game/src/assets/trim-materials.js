// The small materials the builders share: painted mouldings, bare jamb wood, window glass, and
// the night that shows through every window (a painted view when one ships, else a dim sky
// and treeline drawn here).
import * as THREE from 'three';

const cache = new Map();

/** Painted view beyond the windows, once the art lands. */
export const NIGHT_VIEW = { url: './assets/textures/window-night.jpg' };

/** A night beyond the glass when no painted view has been shipped: dim sky, darker trees. */
function drawnNight() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#0a0f11');
  sky.addColorStop(0.65, '#121a1b');
  sky.addColorStop(1, '#040505');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#020303';
  for (let i = 0; i < 7; i += 1) {
    const x = 20 + i * 37;
    g.lineWidth = 2 + (i % 3);
    g.beginPath();
    g.moveTo(x, 256);
    g.bezierCurveTo(x + 10, 170, x - 14, 120, x + 6, 40 + (i % 4) * 15);
    g.stroke();
  }
  g.fillStyle = '#020303';
  g.beginPath();
  g.moveTo(0, 256);
  for (let x = 0; x <= 256; x += 8) g.lineTo(x, 200 + Math.sin(x * 0.11) * 10 + Math.cos(x * 0.05) * 8);
  g.lineTo(256, 256);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** The view through glass; `tiled` repeats it along a long glazed wall. */
export function nightWindowMaterial(tiled = false) {
  const key = `night:${tiled}`;
  if (cache.has(key)) return cache.get(key);
  const map = NIGHT_VIEW.url ? new THREE.TextureLoader().load(NIGHT_VIEW.url) : drawnNight();
  map.colorSpace = THREE.SRGBColorSpace;
  if (tiled) {
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.repeat.set(1 / 2.4, 1 / 2.4);
  }
  const m = new THREE.MeshBasicMaterial({ map, color: 0x5c6868, fog: false });
  cache.set(key, m);
  return m;
}

/** Old glass: almost clear, a cold sheen where the torch catches it. */
export function glassMaterial() {
  if (cache.has('glass')) return cache.get('glass');
  const m = new THREE.MeshStandardMaterial({ color: 0x9fb2ad, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false });
  cache.set('glass', m);
  return m;
}

const TRIMS = {
  'painted-wood': { color: 0x8a877e, roughness: 0.6 },
  jamb: { color: 0x5a554c, roughness: 0.75 },
  'dark-wood': { color: 0x33261c, roughness: 0.6 },
};

export function trimMaterial(name) {
  if (cache.has(name)) return cache.get(name);
  const spec = TRIMS[name] ?? TRIMS['painted-wood'];
  const m = new THREE.MeshStandardMaterial({ color: spec.color, roughness: spec.roughness, metalness: 0 });
  cache.set(name, m);
  return m;
}
