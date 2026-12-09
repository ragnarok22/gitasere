import { Audio } from '@remotion/media';
import type { ComponentType } from 'react';
import { AbsoluteFill, interpolate, Sequence, staticFile } from 'remotion';
import type { WrappedStats } from '../stats/schema';
import { Brand } from './primitives';
import { planScenes, type SceneId, SOUND_CUES, videoDuration } from './scene-plan';
import { Calendar } from './scenes/calendar';
import { Card } from './scenes/card';
import { Commits } from './scenes/commits';
import { Friday } from './scenes/friday';
import { Greeting } from './scenes/greeting';
import { Languages } from './scenes/languages';
import { Persona } from './scenes/persona';
import { Repos } from './scenes/repos';
import type { SceneProps } from './scenes/types';
import { Weekday } from './scenes/weekday';
import { colors, loadVideoFonts } from './theme';

export type WrappedVideoProps = { stats: WrappedStats; avatarUrl: string };

const scenes: Record<SceneId, ComponentType<SceneProps>> = {
  greeting: Greeting,
  commits: Commits,
  calendar: Calendar,
  weekday: Weekday,
  friday: Friday,
  repos: Repos,
  languages: Languages,
  persona: Persona,
  card: Card,
};

/** Watermark colour over each scene's background. The last scene already includes the brand. */
const brandColor: Partial<Record<SceneId, string>> = {
  greeting: colors.paper,
  commits: colors.ink,
  calendar: colors.paper,
  weekday: colors.paper,
  friday: colors.ink,
  repos: colors.ink,
  languages: colors.paper,
  persona: colors.paper,
};

export function WrappedVideo({ stats, avatarUrl }: WrappedVideoProps) {
  loadVideoFonts();
  const duration = videoDuration(stats);
  return (
    <AbsoluteFill style={{ backgroundColor: colors.ink }}>
      <Audio
        src={staticFile('audio/gitasere-son.mp3')}
        volume={(frame) =>
          interpolate(frame, [duration - 45, duration - 2], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        }
      />
      {planScenes(stats).map(({ id, from, duration: length }, index) => {
        const Scene = scenes[id];
        const brand = brandColor[id];
        const cues = [
          ...(index > 0 ? [{ sound: 'whoosh', at: 0 } as const] : []),
          ...(SOUND_CUES[id] ?? []),
        ];
        return (
          <Sequence key={id} from={from} durationInFrames={length} name={id}>
            <Scene stats={stats} avatarUrl={avatarUrl} />
            {brand && <Brand color={brand} />}
            {cues.map(({ sound, at }) => (
              <Sequence key={`${sound}-${at}`} from={at} layout="none">
                <Audio src={staticFile(`audio/${sound}.mp3`)} />
              </Sequence>
            ))}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
