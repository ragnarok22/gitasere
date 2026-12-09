'use client';

import { Player } from '@remotion/player';
import { useMemo } from 'react';
import type { WrappedStats } from '../stats/schema';
import { FPS, HEIGHT, videoDuration, WIDTH } from '../video/scene-plan';
import { WrappedVideo } from '../video/wrapped-video';

export default function VideoPreview({ stats }: { stats: WrappedStats }) {
  const inputProps = useMemo(
    () => ({ stats, avatarUrl: `/api/avatar/${stats.username}` }),
    [stats],
  );
  return (
    <Player
      component={WrappedVideo}
      inputProps={inputProps}
      durationInFrames={videoDuration(stats)}
      compositionWidth={WIDTH}
      compositionHeight={HEIGHT}
      fps={FPS}
      // A frame with the greeting already in place, instead of the opening curtain.
      initialFrame={60}
      controls
      style={{ width: '100%', aspectRatio: '9 / 16', display: 'block' }}
      acknowledgeRemotionLicense
    />
  );
}
