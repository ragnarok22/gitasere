import { describe, expect, it } from 'vitest';
import { cardFileName, formatDay, formatNumber, videoFileName } from '../../src/shared/format';
import { computeStats } from '../../src/stats/compute-stats';
import { wrappedPeriod } from '../../src/stats/year';
import { videoCopy } from '../../src/video/copy';
import { FPS, planScenes, videoDuration } from '../../src/video/scene-plan';
import { activity, commit, repository } from './fixtures';

const period = wrappedPeriod(new Date('2026-12-09T12:00:00Z'));
const statsFor = (overrides: Parameters<typeof activity>[0]) =>
  computeStats(activity(overrides), period);

const cases = {
  busy: statsFor({
    repositories: [repository('one')],
    commitDays: Array.from({ length: 28 }, (_, i) =>
      commit('one', `2026-02-${String(i + 1).padStart(2, '0')}`, i === 1 ? 41 : 40),
    ),
    pullRequests: 30,
    issues: 5,
  }),
  quiet: statsFor({
    repositories: [repository('one', { languages: [] })],
    commitDays: [commit('one', '2026-02-02')],
  }),
  'PR-only': statsFor({ pullRequests: 2 }),
  idle: statsFor({}),
};

describe('planScenes', () => {
  it.each(Object.entries(cases))(
    'lasts between 30 and 45 seconds for a %s user',
    (_name, stats) => {
      const seconds = videoDuration(stats) / FPS;
      expect(seconds).toBeGreaterThanOrEqual(30);
      expect(seconds).toBeLessThanOrEqual(45);
    },
  );

  it('chains the scenes without gaps', () => {
    const scenes = planScenes(cases.busy);
    expect(scenes.map((scene) => scene.id)).toEqual([
      'greeting',
      'commits',
      'calendar',
      'weekday',
      'friday',
      'repos',
      'languages',
      'persona',
      'card',
    ]);
    expect(videoDuration(cases.busy) / FPS).toBe(36);
    for (const [index, scene] of scenes.slice(1).entries()) {
      expect(scene.from).toBe((scenes[index]?.from ?? 0) + (scenes[index]?.duration ?? 0));
    }
  });

  it('skips scenes without data', () => {
    expect(planScenes(cases.idle).map((scene) => scene.id)).toEqual([
      'greeting',
      'commits',
      'friday',
      'persona',
      'card',
    ]);
  });
});

describe('videoCopy', () => {
  it('adapts the message to the activity', () => {
    expect(videoCopy(cases.busy).commits).toBe('Asere, tú sí metiste mano');
    expect(videoCopy(cases.busy).streak).toBe('Estuviste 28 días sin soltar el teclado');
    expect(videoCopy(cases.idle).commits).toBe('El teclado cogió vacaciones');
    expect(videoCopy(cases.idle).friday).toContain('lo respetaste');
  });
});

describe('format', () => {
  it('uses thousands separators and Spanish dates', () => {
    expect(formatNumber(1245)).toBe('1.245');
    expect(formatDay('2026-03-04')).toBe('4 de marzo');
    expect(videoFileName('asere', 2026)).toBe('gitasere-asere-2026.mp4');
    expect(cardFileName('asere', 2026)).toBe('gitasere-carnet-asere-2026.png');
  });
});

describe('PR-only user', () => {
  const stats = cases['PR-only'];

  it('does not praise commits that do not exist', () => {
    expect(videoCopy(stats).commits).toBe('El teclado cogió vacaciones');
    expect(videoCopy(stats).outro).toBe('Suave también se llega');
  });

  it('lists only non-zero collaborations, in singular when there is one', () => {
    expect(videoCopy({ ...stats, pullRequests: 1, issues: 0 }).collaborations).toEqual([
      { kind: 'pullRequests', value: 1, label: 'pull request público' },
    ]);
    expect(videoCopy({ ...stats, pullRequests: null, issues: 2 }).collaborations).toEqual([
      { kind: 'issues', value: 2, label: 'issues públicos' },
    ]);
  });
});
