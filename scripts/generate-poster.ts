/**
 * Renders the still the home page shows before anyone asks for the example video. It is committed,
 * so run this only when the greeting scene changes. Needs `pnpm video:bundle` first and ImageMagick.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ensureBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { demoStats } from '../src/stats/demo-stats';
import { COMPOSITION_ID } from '../src/video/scene-plan';

const serveUrl = path.resolve('build/video-bundle');
const avatar = readFileSync('public/demo-avatar.svg', 'base64');
const inputProps = {
  stats: demoStats(new Date()),
  avatarUrl: `data:image/svg+xml;base64,${avatar}`,
};

const still = path.join(tmpdir(), 'gitasere-poster.png');

await ensureBrowser();
const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps });
await renderStill({
  serveUrl,
  composition,
  inputProps,
  // The greeting is settled and the line with the year, which would go stale, is not in yet.
  frame: 30,
  imageFormat: 'png',
  output: still,
  licenseKey: 'free-license',
});
// The paper grain is noise that barely compresses: smooth it out before encoding.
execFileSync('magick', [
  still,
  ...['-resize', '480x', '-blur', '0x0.6', '-quality', '65'],
  'public/demo-poster.webp',
]);
