import { COMPOSITION_ID, FPS, HEIGHT, videoDuration, WIDTH } from './scene-plan';
import { WrappedVideo, type WrappedVideoProps } from './wrapped-video';

export const composition = {
  id: COMPOSITION_ID,
  component: WrappedVideo,
  width: WIDTH,
  height: HEIGHT,
  fps: FPS,
};

export const compositionMetadata = ({ props }: { props: WrappedVideoProps }) => ({
  durationInFrames: videoDuration(props.stats),
});
