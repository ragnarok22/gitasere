import type { WrappedStats } from '../stats/schema';

/**
 * The card image is the last frame of the video, so both always match. It only needs a canvas, not
 * a video encoder, so it renders in the browser everywhere.
 */
export async function createCardImage(stats: WrappedStats, signal: AbortSignal): Promise<Blob> {
  const [{ renderStillOnWeb }, { composition }, { videoDuration }] = await Promise.all([
    import('@remotion/web-renderer'),
    import('../video/composition'),
    import('../video/scene-plan'),
  ]);
  const durationInFrames = videoDuration(stats);
  const inputProps = { stats, avatarUrl: `/api/avatar/${stats.username}` };
  const still = await renderStillOnWeb({
    composition: { ...composition, durationInFrames, defaultProps: inputProps },
    inputProps,
    frame: durationInFrames - 1,
    signal,
  });
  return still.blob({ format: 'png' });
}
