// The father's brush marks: where he laid the luminous paint on thickest, as a tiling white-on-
// black mask (stars, crescents, dial numerals, sweeps of the brush). The afterglow shader reads
// it so a charged wall glows brightest in his hand-painted shapes. A painted mask replaces the
// drawn one when it ships.
import * as THREE from 'three';

export const PAINTED_MARKS = { url: './assets/textures/brush-marks.png' };

function drawMarks() {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, s, s);
  let seed = 11;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  g.strokeStyle = '#fff';
  g.fillStyle = '#fff';
  g.lineCap = 'round';
  // Five-pointed stars, uneven, some half finished. Drawn in all 9 wrap positions so they tile.
  const wrapDraw = (fn) => {
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.save(); g.translate(ox, oy); fn(); g.restore(); }
  };
  for (let i = 0; i < 14; i += 1) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 10 + rand() * 22;
    const turn = rand() * Math.PI;
    const solid = rand() < 0.6;
    wrapDraw(() => {
      g.beginPath();
      for (let k = 0; k <= 10; k += 1) {
        const a = turn + (k / 10) * Math.PI * 2;
        const rr = k % 2 === 0 ? r : r * 0.42;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.lineWidth = 3;
      if (solid) g.fill();
      else g.stroke();
    });
  }
  // Crescent moons.
  for (let i = 0; i < 4; i += 1) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 16 + rand() * 14;
    wrapDraw(() => {
      g.beginPath();
      g.arc(x, y, r, 0.3, Math.PI * 1.7, false);
      g.arc(x + r * 0.45, y, r * 0.82, Math.PI * 1.62, 0.38, true);
      g.fill();
    });
  }
  // Dial numerals, as a dial painter would letter them.
  g.font = 'bold 30px Georgia';
  for (let i = 0; i < 6; i += 1) {
    const n = String(1 + Math.floor(rand() * 12));
    const x = rand() * s;
    const y = rand() * s;
    wrapDraw(() => g.fillText(n, x, y));
  }
  // Sweeps of the brush.
  for (let i = 0; i < 5; i += 1) {
    const x = rand() * s;
    const y = rand() * s;
    const len = 60 + rand() * 120;
    const a = rand() * Math.PI;
    wrapDraw(() => {
      g.lineWidth = 6 + rand() * 6;
      g.globalAlpha = 0.55;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + 20, y + Math.sin(a) * len * 0.5 - 20, x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
      g.globalAlpha = 1;
    });
  }
  return c;
}

export function brushMarksTexture() {
  const tex = PAINTED_MARKS.url ? new THREE.TextureLoader().load(PAINTED_MARKS.url) : new THREE.CanvasTexture(drawMarks());
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}
