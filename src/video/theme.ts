import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

export const colors = {
  paper: '#F2E6CC',
  ink: '#17130F',
  tomato: '#DD3F26',
  teal: '#0D6E6E',
  mango: '#F4A62A',
  pink: '#EC8FA6',
} as const;

export const fonts = {
  slab: 'GitAsere Slab',
  poster: 'GitAsere Poster',
  mono: 'GitAsere Mono',
} as const;

/** Margins kept clear of the buttons and text social apps overlay. */
export const safe = { top: 190, bottom: 300, side: 90 } as const;
export const CONTENT_WIDTH = 900;

const faces = [
  [fonts.slab, 'alfa-slab-one-latin-400-normal', '400'],
  [fonts.poster, 'big-shoulders-display-latin-700-normal', '700'],
  [fonts.poster, 'big-shoulders-display-latin-900-normal', '900'],
  [fonts.mono, 'ibm-plex-mono-latin-500-normal', '500'],
] as const;

let fontsLoading: Promise<unknown> | null = null;

export function loadVideoFonts() {
  fontsLoading ??= Promise.all(
    faces.map(([family, file, weight]) =>
      loadFont({ family, url: staticFile(`fonts/${file}.woff2`), weight }),
    ),
  );
  return fontsLoading;
}

/** Font size that fits a single line, based on each typeface's average glyph width. */
export function fitSize(text: string, maxSize: number, ratio: number, width = CONTENT_WIDTH) {
  return Math.min(maxSize, Math.floor(width / (Math.max(text.length, 1) * ratio)));
}

/** For usernames and repositories: wraps them when they cannot fit one readable line. */
export const nameSize = (text: string, maxSize: number, width = CONTENT_WIDTH) =>
  Math.max(fitSize(text, maxSize, 0.72, width), Math.min(maxSize, 64));
