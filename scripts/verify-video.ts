/** Checks that an MP4 matches the promised format and decodes fully without errors. */
import { execFileSync } from 'node:child_process';

const file = process.argv[2];
if (!file) throw new Error('Usage: pnpm video:verify <file.mp4>');

type Probe = {
  format: { duration: string };
  streams: Record<string, string | number>[];
};
const probe = JSON.parse(
  execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], {
    encoding: 'utf8',
  }),
) as Probe;

const video = probe.streams.find((stream) => stream.codec_type === 'video');
const audio = probe.streams.find((stream) => stream.codec_type === 'audio');
const duration = Number(probe.format.duration);
const checks: [string, boolean, unknown][] = [
  ['H.264 video', video?.codec_name === 'h264', video?.codec_name],
  [
    '1080×1920',
    video?.width === 1080 && video?.height === 1920,
    `${video?.width}×${video?.height}`,
  ],
  ['30 fps', video?.avg_frame_rate === '30/1', video?.avg_frame_rate],
  // `yuvj420p` is the full-range flavour of 4:2:0 that some browser encoders produce.
  ['4:2:0 colour', ['yuv420p', 'yuvj420p'].includes(String(video?.pix_fmt)), video?.pix_fmt],
  ['AAC audio', audio?.codec_name === 'aac', audio?.codec_name],
  ['30–45 s', duration >= 30 && duration <= 45.1, duration],
];

// Decode the whole file: any corruption shows up on stderr.
execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-f', 'null', '-'], {
  stdio: 'inherit',
});

for (const [name, passed, actual] of checks) {
  console.log(`${passed ? 'OK ' : 'BAD'} ${name} (${actual})`);
}
if (checks.some(([, passed]) => !passed)) process.exit(1);
