// Relief for flat art: reads a colour map's brightness as height and turns its slopes into a
// tangent-space normal map, so painted grooves between boards and tiles catch the torch at a
// raking angle.
import * as THREE from 'three';

/** Sobel slopes of the brightness of `pixels` (RGBA, w×h), wrapped at the edges, into `out`. */
function slopesToNormals(pixels, w, h, strength, out) {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    lum[i] = (pixels[i * 4] * 0.299 + pixels[i * 4 + 1] * 0.587 + pixels[i * 4 + 2] * 0.114) / 255;
  }
  const at = (x, y) => lum[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -dx * strength;
      let ny = dy * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const o = (y * w + x) * 4;
      out[o] = (nx * 0.5 + 0.5) * 255;
      out[o + 1] = (ny * 0.5 + 0.5) * 255;
      out[o + 2] = (nz * 0.5 + 0.5) * 255;
      out[o + 3] = 255;
    }
  }
}

/** Fills `texture` with the normal map of `drawable` (a canvas, image or bitmap). */
export function normalMapFromBrightness(drawable, strength, texture = new THREE.Texture()) {
  const w = Math.min(512, drawable.width);
  const h = Math.min(512, drawable.height);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(drawable, 0, 0, w, h);
  const src = g.getImageData(0, 0, w, h);
  const dst = g.createImageData(w, h);
  slopesToNormals(src.data, w, h, strength, dst.data);
  g.putImageData(dst, 0, 0);
  texture.image = c;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}
