import { existsSync } from 'node:fs';
import path from 'node:path';
import { ensureBrowser, renderMedia, selectComposition } from '@remotion/renderer';
// React-free modules only: the composition is loaded from the prebuilt video bundle.
import { COMPOSITION_ID } from '../video/scene-plan';
import type { WrappedVideoProps } from '../video/wrapped-video';

const bundleDirectory = () => path.join(process.cwd(), 'build', 'video-bundle');

export async function renderVideo(
  inputProps: WrappedVideoProps,
  outputLocation: string,
  onProgress: (progress: number) => void,
): Promise<void> {
  const serveUrl = bundleDirectory();
  if (!existsSync(path.join(serveUrl, 'index.html'))) {
    throw new Error('Missing video bundle: run `pnpm video:bundle`.');
  }
  await ensureBrowser();
  const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps });
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: 'h264',
    audioCodec: 'aac',
    // The AAC/H.264 files social networks accept best.
    pixelFormat: 'yuv420p',
    outputLocation,
    timeoutInMilliseconds: 60_000,
    onProgress: ({ progress }) => onProgress(progress),
    licenseKey: 'free-license',
  });
}
