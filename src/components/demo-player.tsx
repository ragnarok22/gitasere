'use client';

import { Player } from '@remotion/player';
import { useMemo } from 'react';
import { demoStats } from '../stats/demo-stats';
import { FPS, HEIGHT, videoDuration, WIDTH } from '../video/scene-plan';
import { WrappedVideo } from '../video/wrapped-video';

/** Only rendered in the browser, once the visitor asks for it, so it can read their date. */
export default function DemoPlayer() {
  const inputProps = useMemo(
    () => ({ stats: demoStats(new Date()), avatarUrl: '/demo-avatar.svg' }),
    [],
  );
  return (
    <Player
      component={WrappedVideo}
      inputProps={inputProps}
      durationInFrames={videoDuration(inputProps.stats)}
      compositionWidth={WIDTH}
      compositionHeight={HEIGHT}
      fps={FPS}
      autoPlay
      initiallyMuted
      loop
      controls
      style={{ width: '100%', aspectRatio: '9 / 16', display: 'block' }}
      acknowledgeRemotionLicense
    />
  );
}
