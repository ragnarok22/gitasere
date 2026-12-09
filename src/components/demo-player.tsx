'use client';

import { Player } from '@remotion/player';
import { useMemo } from 'react';
import { demoStats } from '../stats/demo-stats';
import { FPS, HEIGHT, videoDuration, WIDTH } from '../video/scene-plan';
import { WrappedVideo } from '../video/wrapped-video';

/** Only rendered in the browser, so it can read the visitor's date and motion preference. */
export default function DemoPlayer() {
  const inputProps = useMemo(
    () => ({ stats: demoStats(new Date()), avatarUrl: '/demo-avatar.svg' }),
    [],
  );
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <Player
      component={WrappedVideo}
      inputProps={inputProps}
      durationInFrames={videoDuration(inputProps.stats)}
      compositionWidth={WIDTH}
      compositionHeight={HEIGHT}
      fps={FPS}
      // A still visitor gets the greeting already in place, not the opening curtain.
      initialFrame={reducedMotion ? 60 : 0}
      autoPlay={!reducedMotion}
      initiallyMuted
      loop
      controls
      style={{ width: '100%', aspectRatio: '9 / 16', display: 'block' }}
      acknowledgeRemotionLicense
    />
  );
}
