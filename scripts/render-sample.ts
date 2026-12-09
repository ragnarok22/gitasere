/** Renders a sample video with made-up data to review the design. */
import path from 'node:path';
import { renderVideo } from '../src/server/render-video';
import { sampleStats } from './sample-stats';

const kind = (process.argv[2] ?? 'high') as Parameters<typeof sampleStats>[0];
const avatar =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="%230D6E6E"/><circle cx="50" cy="40" r="20" fill="%23F4A62A"/><circle cx="50" cy="100" r="36" fill="%23F4A62A"/></svg>';
const output = path.resolve(process.argv[3] ?? `tmp/sample-${kind}.mp4`);

await renderVideo({ stats: sampleStats(kind), avatarUrl: avatar }, output, (progress) =>
  process.stdout.write(`\r${Math.round(progress * 100)} %`),
);
console.log(`\n${output}`);
