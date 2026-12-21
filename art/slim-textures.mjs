// Re-encodes the PNG textures packed inside our GLB models as JPEG, so forty-odd pieces of
// furniture fit in the game's size budget. Geometry is copied untouched; every buffer view is
// re-laid end to end on four-byte boundaries. Needs ffmpeg on the PATH.
//   node art/slim-textures.mjs <models dir> [quality 2-31, default 4]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = process.argv[2];
const quality = process.argv[3] ?? '4';
const scratch = mkdtempSync(join(tmpdir(), 'slim-'));

function toJpeg(png, name) {
  const src = join(scratch, `${name}.png`);
  const out = join(scratch, `${name}.jpg`);
  writeFileSync(src, png);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-q:v', quality, out]);
  return readFileSync(out);
}

function pad4(n) {
  return (n + 3) & ~3;
}

let before = 0;
let after = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith('.glb'))) {
  const glb = readFileSync(join(dir, file));
  const jsonLen = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen));
  const replaced = new Map();
  (json.images ?? []).forEach((img, i) => {
    if (img.mimeType !== 'image/png' || img.bufferView == null) return;
    const view = json.bufferViews[img.bufferView];
    const png = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    // Keep a PNG that carries real transparency (its colour type has alpha).
    if (png[25] === 6 || png[25] === 4) return;
    replaced.set(img.bufferView, toJpeg(png, `${file}-${i}`));
    img.mimeType = 'image/jpeg';
  });
  if (!replaced.size) continue;
  const parts = [];
  let offset = 0;
  json.bufferViews.forEach((view, i) => {
    const bytes = replaced.get(i) ?? bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    const start = pad4(offset);
    if (start > offset) parts.push(Buffer.alloc(start - offset));
    view.byteOffset = start;
    view.byteLength = bytes.length;
    parts.push(bytes);
    offset = start + bytes.length;
  });
  const newBin = Buffer.concat([...parts, Buffer.alloc(pad4(offset) - offset)]);
  json.buffers[0].byteLength = newBin.length;
  let jsonBytes = Buffer.from(JSON.stringify(json), 'utf8');
  jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc(pad4(jsonBytes.length) - jsonBytes.length, 0x20)]);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonBytes.length + 8 + newBin.length, 8);
  const chunk = (len, type) => {
    const b = Buffer.alloc(8);
    b.writeUInt32LE(len, 0);
    b.writeUInt32LE(type, 4);
    return b;
  };
  const out = Buffer.concat([header, chunk(jsonBytes.length, 0x4e4f534a), jsonBytes, chunk(newBin.length, 0x004e4942), newBin]);
  writeFileSync(join(dir, file), out);
  before += glb.length;
  after += out.length;
  console.log(`${file}: ${glb.length} -> ${out.length}`);
}
console.log(`total ${before} -> ${after}`);
