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
  | 'month'
  | 'streak'
  | 'friday'
  | 'repo'
  | 'languages'
  | 'collaboration'
  | 'summary';

export type PlannedScene = { id: SceneId; from: number; duration: number };

export function planScenes(stats: WrappedStats): PlannedScene[] {
  const hasCommits = stats.totalCommits > 0;
  const wanted: [SceneId, number, boolean][] = [
    ['greeting', 8, true],
    ['commits', 10, true],
    ['calendar', 10, hasCommits],
    ['month', 8, hasCommits],
    ['streak', 8, hasCommits],
    ['friday', 10, true],
    ['repo', 8, stats.topRepo !== null],
    ['languages', 8, stats.languages.length > 0],
    ['collaboration', 6, (stats.pullRequests ?? 0) + (stats.issues ?? 0) > 0],
    ['summary', 12, true],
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
