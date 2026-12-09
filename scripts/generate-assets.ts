/**
 * Generates GitAsere's own assets: the music (synthesised from scratch, no samples),
 * the paper texture and the copies of the OFL fonts. Needs ffmpeg for the MP3.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const RATE = 44_100;
const BPM = 120;
const BEAT = 60 / BPM;
const BARS = 23;
const length = Math.ceil(BARS * 4 * BEAT * RATE);
const left = new Float64Array(length);
const right = new Float64Array(length);

/** Deterministic generator so the audio is reproducible. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}
const noise = random(53);

function play(
  start: number,
  duration: number,
  gain: number,
  pan: number,
  wave: (t: number) => number,
) {
  const first = Math.round(start * RATE);
  const total = Math.round(duration * RATE);
  for (let i = 0; i < total && first + i < length; i++) {
    const t = i / RATE;
    const attack = Math.min(1, t / 0.004);
    const release = Math.min(1, (duration - t) / 0.02);
    const sample = wave(t) * gain * attack * release;
    left[first + i] = (left[first + i] ?? 0) + sample * (1 - pan);
    right[first + i] = (right[first + i] ?? 0) + sample * (1 + pan);
  }
}

const sine = (frequency: number, t: number) => Math.sin(2 * Math.PI * frequency * t);
const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);

const clave = (at: number) =>
  play(at, 0.09, 0.2, -0.3, (t) => (sine(2450, t) + 0.4 * sine(3300, t)) * Math.exp(-t * 55));

const drum = (at: number, frequency: number, gain: number, pan: number) =>
  play(at, 0.2, gain, pan, (t) => {
    const slap = (noise() - 0.5) * Math.exp(-t * 90);
    return sine(frequency * (1 + 0.35 * Math.exp(-t * 40)), t) * Math.exp(-t * 18) + slap;
  });

const guiro = (at: number, duration: number) =>
  play(at, duration, 0.05, 0.45, (t) => (noise() - 0.5) * (sine(55, t) > 0 ? 1 : 0.15));

const bell = (at: number) =>
  play(
    at,
    0.16,
    0.06,
    0.25,
    (t) => (Math.sign(sine(560, t)) + Math.sign(sine(845, t))) * 0.5 * Math.exp(-t * 22),
  );

const bass = (at: number, note: number, beats: number) =>
  play(at, beats * BEAT, 0.24, 0, (t) => {
    const f = midi(note);
    return (sine(f, t) + 0.35 * sine(2 * f, t) + 0.12 * sine(3 * f, t)) * Math.exp(-t * 2.2);
  });

/** Bright plucked string, halfway between a Cuban tres and a piano. */
const pluck = (at: number, note: number, gain: number, pan: number) =>
  play(at, 0.45, gain, pan, (t) => {
    const f = midi(note);
    let sample = 0;
    for (let harmonic = 1; harmonic <= 6; harmonic++) {
      sample += (sine(f * harmonic * 1.001, t) / harmonic) * Math.exp(-t * (4 + harmonic * 2.5));
    }
    return sample;
  });

// i - iv - V - iv progression in A minor.
const chords = [
  { root: 45, notes: [69, 72, 76] },
  { root: 50, notes: [69, 74, 77] },
  { root: 52, notes: [68, 71, 76] },
  { root: 50, notes: [69, 74, 77] },
];

for (let bar = 0; bar < BARS; bar++) {
  const start = bar * 4 * BEAT;
  const chord = chords[bar % chords.length] ?? chords[0];
  if (!chord) continue;
  const eighth = (index: number) => start + (index * BEAT) / 2;
  const isIntro = bar < 2;
  const isOutro = bar === BARS - 1;

  // 3-2 son clave.
  for (const position of bar % 2 === 0 ? [0, 3, 6] : [2, 4]) clave(eighth(position));
  if (isOutro) {
    bass(start, chords[0]?.root ?? 45, 4);
    for (const [index, note] of [57, 64, 69, 72, 76].entries()) {
      pluck(start + index * 0.03, note, 0.12, (index - 2) * 0.2);
    }
    continue;
  }
  // Bongo martillo and güiro.
  for (let i = 0; i < 8; i++) {
    drum(eighth(i), i === 7 ? 190 : 330, i % 2 === 0 ? 0.11 : 0.055, 0.3);
  }
  for (let beat = 0; beat < 4; beat++) {
    guiro(start + beat * BEAT, BEAT * 0.45);
    guiro(start + (beat + 0.5) * BEAT, BEAT * 0.18);
  }
  if (isIntro) continue;
  // Tumbao: anticipates on the "and" of 2 and on 4.
  bass(eighth(3), chord.root, 1.4);
  bass(eighth(6), chord.root + 7, 1);
  drum(eighth(3), 150, 0.2, -0.15);
  drum(eighth(7), 150, 0.2, -0.15);
  for (let beat = 0; beat < 4; beat++) bell(start + beat * BEAT);
  // Syncopated montuno.
  const montuno = [0, 2, 1, 2, 0, 1, 2, 1];
  for (const [i, position] of [0, 1, 3, 5, 7].entries()) {
    const note = chord.notes[montuno[(i + bar) % montuno.length] ?? 0] ?? 69;
    pluck(eighth(position), note, 0.1, -0.35);
    pluck(eighth(position), note - 12, 0.07, 0.35);
  }
}

function wav(): Buffer {
  let peak = 0;
  for (let i = 0; i < length; i++) {
    peak = Math.max(peak, Math.abs(left[i] ?? 0), Math.abs(right[i] ?? 0));
  }
  const buffer = Buffer.alloc(44 + length * 4);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + length * 4, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(length * 4, 40);
  const scale = (0.89 / peak) * 32_767;
  for (let i = 0; i < length; i++) {
    buffer.writeInt16LE(Math.round((left[i] ?? 0) * scale), 44 + i * 4);
    buffer.writeInt16LE(Math.round((right[i] ?? 0) * scale), 46 + i * 4);
  }
  return buffer;
}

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

for (const folder of ['public/audio', 'public/fonts', 'public/textures']) {
  mkdirSync(folder, { recursive: true });
}

writeFileSync('public/audio/gitasere-son.wav', wav());
execFileSync(
  'ffmpeg',
  [
    '-y',
    '-v',
    'error',
    '-i',
    'public/audio/gitasere-son.wav',
    '-b:a',
    '160k',
    'public/audio/gitasere-son.mp3',
  ],
  { stdio: 'inherit' },
);
rmSync('public/audio/gitasere-son.wav');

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
console.log('Assets generated in public/.');
