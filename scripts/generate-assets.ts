/**
 * Generates the paper texture and the copies of the OFL fonts. Both are committed, so run this
 * only when they change. Audio lives in generate-audio.ts.
 */
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { random } from './random';

/** Paper grain: nearly transparent ink dots. */
function grain(width: number, height: number): Buffer {
  const next = random(1959);
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = y * (width * 4 + 1) + 1 + x * 4;
      const value = next();
      const dark = value < 0.5;
      raw.fill(dark ? 20 : 255, offset, offset + 3);
      raw[offset + 3] = Math.round(Math.abs(value - 0.5) ** 3 * 360);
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
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const folder of ['public/fonts', 'public/textures']) {
  mkdirSync(folder, { recursive: true });
}

writeFileSync('public/textures/grain.png', grain(540, 960));

const fonts = [
  ['alfa-slab-one', 'latin-400-normal'],
  ['big-shoulders-display', 'latin-700-normal'],
  ['big-shoulders-display', 'latin-900-normal'],
  ['ibm-plex-mono', 'latin-500-normal'],
] as const;
for (const [family, variant] of fonts) {
  const source = `node_modules/@fontsource/${family}`;
  copyFileSync(
    `${source}/files/${family}-${variant}.woff2`,
    `public/fonts/${family}-${variant}.woff2`,
  );
  copyFileSync(`${source}/LICENSE`, `public/fonts/${family}.LICENSE.txt`);
}
console.log('Texture and fonts generated in public/.');
