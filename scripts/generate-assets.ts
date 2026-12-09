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
let length = Math.ceil(BARS * 4 * BEAT * RATE);
let left = new Float64Array(length);
let right = new Float64Array(length);

/** Starts an empty track; `play` always writes into the current one. */
function newTrack(seconds: number) {
  length = Math.ceil(seconds * RATE);
  left = new Float64Array(length);
  right = new Float64Array(length);
}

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
  play(at, 0.09, 0.17, -0.3, (t) => (sine(2450, t) + 0.4 * sine(3300, t)) * Math.exp(-t * 55));

const drum = (at: number, frequency: number, gain: number, pan: number) =>
  play(at, 0.2, gain, pan, (t) => {
    const slap = (noise() - 0.5) * Math.exp(-t * 90);
    return sine(frequency * (1 + 0.35 * Math.exp(-t * 40)), t) * Math.exp(-t * 18) + slap;
  });

/** Open conga tone: rounder and longer than the bongo. */
const conga = (at: number, frequency: number, gain: number) =>
  play(at, 0.32, gain, 0.2, (t) => {
    const tone = sine(frequency * (1 + 0.12 * Math.exp(-t * 30)), t);
    return (tone + 0.25 * sine(frequency * 1.6, t) * Math.exp(-t * 20)) * Math.exp(-t * 11);
  });

const guiro = (at: number, duration: number) =>
  play(at, duration, 0.05, 0.45, (t) => (noise() - 0.5) * (sine(55, t) > 0 ? 1 : 0.15));

const maraca = (at: number, gain: number) => {
  let previous = 0;
  play(at, 0.07, gain, -0.5, (t) => {
    const white = noise() - 0.5;
    const bright = white - previous;
    previous = white;
    return bright * Math.min(1, t / 0.015) * Math.exp(-t * 60);
  });
};

/** Bongo bell: `open` is the low stroke on the mouth, otherwise the dry one on the neck. */
const bell = (at: number, open = true) =>
  play(
    at,
    open ? 0.24 : 0.1,
    open ? 0.07 : 0.04,
    0.25,
    (t) =>
      (Math.sign(sine(560, t)) + Math.sign(sine(845, t))) * 0.5 * Math.exp(-t * (open ? 14 : 34)),
  );

/** Timbal shell and rim, for the fills that announce a new section. */
const timbal = (at: number, frequency: number, gain: number) =>
  play(at, 0.25, gain, -0.15, (t) => {
    const ring = sine(frequency, t) + 0.6 * sine(frequency * 2.31, t);
    return ring * Math.exp(-t * 16) + (noise() - 0.5) * Math.exp(-t * 70);
  });

const bass = (at: number, note: number, beats: number) =>
  play(at, beats * BEAT, 0.24, 0, (t) => {
    const f = midi(note);
    return (sine(f, t) + 0.35 * sine(2 * f, t) + 0.12 * sine(3 * f, t)) * Math.exp(-t * 2.2);
  });

/** Plucked string (Karplus-Strong). */
function string(at: number, note: number, gain: number, pan: number) {
  const period = RATE / midi(note) - 0.5;
  const whole = Math.floor(period);
  const fraction = period - whole;
  const samples = new Float64Array(Math.round(0.5 * RATE));
  for (let i = 0; i < samples.length; i++) {
    const at0 = samples[i - whole] ?? 0;
    const at1 = samples[i - whole - 1] ?? 0;
    const at2 = samples[i - whole - 2] ?? 0;
    const delayed = (at0 + at1) * (1 - fraction) + (at1 + at2) * fraction;
    samples[i] = i <= whole ? noise() - 0.5 : delayed * 0.498;
  }
  play(at, 0.5, gain, pan, (t) => samples[Math.round(t * RATE)] ?? 0);
}

/** Cuban tres: each course is doubled in octaves and strummed a few milliseconds apart. */
const tres = (at: number, note: number) => {
  string(at, note, 0.17, -0.35);
  string(at + 0.012, note - 12, 0.12, -0.2);
};

const piano = (at: number, note: number) => {
  for (const [octave, pan] of [
    [0, 0.3],
    [-12, 0.15],
  ] as const) {
    play(at, 0.3, 0.045, pan, (t) => {
      const f = midi(note + octave);
      return (sine(f, t) + 0.5 * sine(2 * f, t) + 0.2 * sine(3 * f, t)) * Math.exp(-t * 7);
    });
  }
};

/** Trumpet: bright harmonics that open up after the attack, with a late vibrato. */
const trumpet = (at: number, note: number, eighths: number, gain: number, pan: number) => {
  const duration = (eighths * BEAT) / 2 - 0.03;
  play(at, duration, gain, pan, (t) => {
    const f = midi(note);
    const vibrato = 0.004 * Math.min(1, t * 3) * sine(5.5, t);
    const brightness = 0.45 + 0.4 * Math.min(1, t / 0.06);
    let sample = 0;
    for (let harmonic = 1; harmonic <= 8; harmonic++) {
      const phase = harmonic * (f * t + (f * vibrato) / (2 * Math.PI * 5.5));
      sample += Math.sin(2 * Math.PI * phase) * brightness ** (harmonic - 1);
    }
    return sample * Math.min(1, t / 0.025) * (0.8 + 0.2 * Math.exp(-t * 9));
  });
};

// i - iv - V - iv progression in A minor.
const chords = [
  { root: 45, notes: [69, 72, 76] },
  { root: 50, notes: [69, 74, 77] },
  { root: 52, notes: [68, 71, 76] },
  { root: 50, notes: [69, 74, 77] },
];
const chordAt = (bar: number) => chords[bar % chords.length] ?? { root: 45, notes: [69, 72, 76] };

type Phrase = readonly (readonly [position: number, note: number, eighths: number])[];

/** Trumpet theme, one phrase per chord. */
const theme: readonly Phrase[] = [
  [
    [1, 76, 1],
    [2, 81, 1],
    [3, 84, 2],
    [6, 81, 2],
  ],
  [
    [0, 81, 1],
    [1, 77, 1],
    [3, 74, 4],
  ],
  [
    [1, 76, 1],
    [2, 80, 1],
    [3, 83, 2],
    [5, 80, 1],
    [6, 76, 2],
  ],
  [
    [0, 77, 1],
    [1, 76, 1],
    [3, 74, 3],
  ],
];

/** The chord tone right under a note, for the second trumpet. */
const below = (note: number, notes: number[]) =>
  Math.max(...notes.flatMap((tone) => [tone - 12, tone, tone + 12]).filter((t) => t < note - 2));

// Two-bar patterns, in eighths, following the 3-2 clave: [three side, two side].
const clavePattern = [
  [0, 3, 6],
  [2, 4],
];
const guajeo = [
  [
    [0, 0],
    [1, 1],
    [3, 2],
    [4, 0],
    [5, 1],
    [7, 2],
  ],
  [
    [1, 0],
    [2, 1],
    [3, 2],
    [5, 1],
    [6, 0],
    [7, 2],
  ],
] as const;

for (let bar = 0; bar < BARS; bar++) {
  const start = bar * 4 * BEAT;
  const chord = chordAt(bar);
  const next = chordAt(bar + 1);
  const side = bar % 2;
  const eighth = (index: number) => start + (index * BEAT) / 2;

  if (bar === BARS - 1) {
    // Cha-cha-chá to close.
    for (const position of [0, 1, 2]) {
      const at = eighth(position);
      bass(at, 45, position === 2 ? 4 : 0.5);
      drum(at, 190, 0.2, -0.15);
      for (const note of [57, 64, 69, 72, 76]) string(at, note, 0.09, (note - 66) / 40);
      trumpet(at, 81, position === 2 ? 4 : 1, 0.07, -0.2);
      trumpet(at, 76, position === 2 ? 4 : 1, 0.05, 0.2);
    }
    bell(eighth(2));
    continue;
  }

  for (const position of clavePattern[side] ?? []) clave(eighth(position));

  // Tres guajeo; the last note already belongs to the next chord.
  for (const [position, tone] of guajeo[side] ?? []) {
    const notes = position === 7 ? next.notes : chord.notes;
    tres(eighth(position), notes[tone] ?? 69);
  }
  // The tres opens alone with the clave.
  if (bar === 0) {
    for (const [position, frequency] of [
      [5, 300],
      [6, 260],
      [7, 220],
    ] as const) {
      timbal(eighth(position), frequency, 0.12);
    }
    continue;
  }

  const montuno = bar >= 8;
  for (let i = 0; i < 8; i++) {
    maraca(eighth(i), i % 2 === 0 ? 0.07 : 0.11);
    // Bongo martillo until the bongo player switches to the bell.
    if (!montuno) drum(eighth(i), i === 7 ? 190 : 330, i % 2 === 0 ? 0.11 : 0.055, 0.3);
  }
  for (let beat = 0; beat < 4; beat++) {
    guiro(start + beat * BEAT, BEAT * 0.45);
    guiro(start + (beat + 0.5) * BEAT, BEAT * 0.18);
  }

  // Bass tumbao: the "and" of 2, then beat 4 anticipates the next chord and ties over.
  bass(eighth(3), chord.root + 7, 1.4);
  bass(eighth(6), next.root, 2.4);

  if (bar < 4) continue;
  // Conga tumbao: slap on 2, open tones on 4 and its "and".
  play(eighth(2), 0.08, 0.14, 0.2, (t) => (noise() - 0.5) * Math.exp(-t * 60));
  conga(eighth(6), 196, 0.22);
  conga(eighth(7), 196, 0.18);
  for (const position of [0, 1, 3, 4, 5]) drum(eighth(position), 240, 0.025, 0.2);

  if (montuno) {
    for (let beat = 0; beat < 4; beat++) {
      bell(start + beat * BEAT);
      bell(start + (beat + 0.5) * BEAT, false);
    }
    for (const [position, tone] of guajeo[side] ?? []) {
      const notes = position === 7 ? next.notes : chord.notes;
      piano(eighth(position), (notes[tone] ?? 69) + 12);
    }
  }

  // The horns take turns: eight bars of theme (4-7, 12-15), then short mambo riffs.
  const hasTheme = Math.floor((bar - 4) / 4) % 2 === 0;
  if (hasTheme) {
    for (const [position, note, eighths] of theme[bar % theme.length] ?? []) {
      trumpet(eighth(position), note, eighths, 0.075, -0.15);
      if (bar >= 12) trumpet(eighth(position), below(note, chord.notes), eighths, 0.05, 0.3);
    }
  } else {
    for (const position of side === 0 ? [1, 3, 6] : [2, 3, 5]) {
      for (const [voice, note] of chord.notes.entries()) {
        trumpet(eighth(position), note, position === 6 ? 2 : 1, 0.03, (voice - 1) * 0.35);
      }
    }
  }

  // Timbal fill into the next section.
  if (bar % 4 === 3) {
    for (const [step, position] of [4, 5, 6, 6.5, 7, 7.5].entries()) {
      timbal(eighth(position), 330 - step * 22, 0.07 + step * 0.012);
    }
  }
}

function wav(volume: number): Buffer {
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
  const scale = (volume / peak) * 32_767;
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

function saveMp3(name: string, volume: number) {
  const source = `public/audio/${name}.wav`;
  writeFileSync(source, wav(volume));
  execFileSync(
    'ffmpeg',
    ['-y', '-v', 'error', '-i', source, '-b:a', '160k', `public/audio/${name}.mp3`],
    { stdio: 'inherit' },
  );
  rmSync(source);
}

saveMp3('gitasere-son', 0.61);

// Transition: noise that swells and fades.
newTrack(0.35);
let smooth = 0;
play(0, 0.35, 1, 0, (t) => {
  smooth += (noise() - 0.5 - smooth) * (0.04 + t * 1.1);
  return smooth * Math.sin((Math.PI * t) / 0.35) ** 2;
});
saveMp3('whoosh', 0.35);

// Counter: clicks that speed up and then settle, like the number on screen.
newTrack(1.7);
for (let tick = 0; tick < 26; tick++) {
  const at = 1.55 * (1 - Math.cbrt(1 - tick / 26));
  play(at, 0.035, 0.5, 0, (t) => sine(1500 + tick * 30, t) * Math.exp(-t * 140));
}
saveMp3('count', 0.4);

// Rubber stamp: a low thud with a slap on top.
newTrack(0.45);
drum(0, 70, 1, 0);
play(0, 0.12, 0.9, 0, (t) => (noise() - 0.5) * Math.exp(-t * 55));
saveMp3('stamp', 0.9);

// Closing hit: the tonic chord rolled over a cowbell.
newTrack(2.2);
bell(0);
bass(0, 45, 4);
for (const [index, note] of [57, 64, 69, 72, 76, 81].entries()) {
  play(index * 0.035, 2, 0.1, (index - 2.5) * 0.15, (t) => {
    const f = midi(note);
    return (sine(f, t) + 0.4 * sine(2 * f, t)) * Math.exp(-t * 2.4);
  });
}
saveMp3('finale', 0.75);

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
