/**
 * Generates the paper texture and the copies of the OFL fonts. Both are committed, so run this
 * only when they change. Audio lives in generate-audio.ts.
 */
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { random } from './random';

/**
 * Paper grain: nearly transparent ink dots. Visitors on slow connections download it, so it is an
 * indexed PNG with 16 colours (light and dark ink, 8 opacities each) at 4 bits per pixel.
 */
function grain(width: number, height: number): Buffer {
  const next = random(1959);
  const levels = 8;
  const maxAlpha = 45;
  const rowBytes = Math.ceil(width / 2) + 1;
  const raw = Buffer.alloc(rowBytes * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = next();
      const alpha = Math.abs(value - 0.5) ** 3 * 360;
      const index = (value < 0.5 ? 0 : levels) + Math.round((alpha / maxAlpha) * (levels - 1));
      const offset = y * rowBytes + 1 + (x >> 1);
      raw[offset] = (raw[offset] ?? 0) | (x % 2 === 0 ? index << 4 : index);
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([4, 3, 0, 0, 0], 8);
  const palette = [20, 255].flatMap((shade) => Array(levels * 3).fill(shade));
  const opacity = Array.from({ length: levels * 2 }, (_, index) =>
    Math.round(((index % levels) * maxAlpha) / (levels - 1)),
  );
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(palette)),
    chunk('tRNS', Buffer.from(opacity)),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const folder of ['public/fonts', 'public/textures']) {
  mkdirSync(folder, { recursive: true });
}

writeFileSync('public/textures/grain.png', grain(540, 960));

const fonts = [
  ['alfa-slab-one', 'latin-400-normal', ['woff2', 'woff']],
  ['big-shoulders-display', 'latin-700-normal', ['woff2']],
  ['big-shoulders-display', 'latin-900-normal', ['woff2']],
  ['ibm-plex-mono', 'latin-500-normal', ['woff2', 'woff']],
] as const;
for (const [family, variant, formats] of fonts) {
  const source = `node_modules/@fontsource/${family}`;
  for (const format of formats) {
    const filename = `${family}-${variant}.${format}`;
    copyFileSync(`${source}/files/${filename}`, `public/fonts/${filename}`);
  }
  copyFileSync(`${source}/LICENSE`, `public/fonts/${family}.LICENSE.txt`);
}
console.log('Texture and fonts generated in public/.');
