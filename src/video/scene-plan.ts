import type { WrappedStats } from '../stats/schema';

export const COMPOSITION_ID = 'gitasere';
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
/** The music runs at 120 BPM: cuts always land on a beat. */
export const BEAT_FRAMES = 15;
const MIN_BEATS = 62;

export type SceneId =
  | 'greeting'
  | 'commits'
  | 'calendar'
  | 'weekday'
  | 'friday'
  | 'repos'
  | 'languages'
  | 'persona'
  | 'card';

export type PlannedScene = { id: SceneId; from: number; duration: number };

export type Sound = 'whoosh' | 'count' | 'stamp' | 'finale';

/** Frames, relative to their scene, where something on screen makes a noise. */
export const CUES = {
  count: 6,
  fridayStamp: 36,
  personaReveal: 42,
  cardStamp: 40,
} as const;

export const SOUND_CUES: Partial<Record<SceneId, { sound: Sound; at: number }[]>> = {
  commits: [{ sound: 'count', at: CUES.count }],
  friday: [{ sound: 'stamp', at: CUES.fridayStamp }],
  persona: [{ sound: 'stamp', at: CUES.personaReveal }],
  card: [
    { sound: 'finale', at: 0 },
    { sound: 'stamp', at: CUES.cardStamp },
  ],
};

export function planScenes(stats: WrappedStats): PlannedScene[] {
  const hasCommits = stats.totalCommits > 0;
  const wanted: [SceneId, number, boolean][] = [
    ['greeting', 6, true],
    ['commits', 7, true],
    ['calendar', 14, hasCommits],
    ['weekday', 6, stats.favoriteWeekday !== null],
    ['friday', 8, true],
    ['repos', 8, stats.topRepos.length > 0],
    ['languages', 6, stats.languages.length > 0],
    ['persona', 7, true],
    ['card', 10, true],
  ];
  const scenes = wanted.filter(([, , visible]) => visible).map(([id, beats]) => ({ id, beats }));

  // Little activity means fewer scenes: stretch them until the video passes 30 seconds.
  let total = scenes.reduce((sum, scene) => sum + scene.beats, 0);
  for (let index = 0; total < MIN_BEATS; index++) {
    const scene = scenes[index % scenes.length];
    if (scene) scene.beats++;
    total++;
  }

  let from = 0;
  return scenes.map(({ id, beats }) => {
    const duration = beats * BEAT_FRAMES;
    const planned = { id, from, duration };
    from += duration;
    return planned;
  });
}

export const videoDuration = (stats: WrappedStats): number =>
  planScenes(stats).reduce((sum, scene) => sum + scene.duration, 0);
