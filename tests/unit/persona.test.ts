import { describe, expect, it } from 'vitest';
import { pickPersona } from '../../src/stats/persona';
import type { WrappedStats } from '../../src/stats/schema';
import { cardName, personaCopy } from '../../src/video/copy';

type Input = Parameters<typeof pickPersona>[0];

const base: Input = {
  includesPrivate: false,
  username: 'asere',
  name: null,
  year: 2026,
  periodEnd: '2026-12-31',
  isYearComplete: true,
  totalCommits: 200,
  reposCount: 1,
  topRepos: [],
  busiestDay: { date: '2026-03-02', commits: 10 },
  busiestMonth: { month: 3, commits: 40 },
  monthlyCommits: Array.from({ length: 12 }, () => 0),
  weekdayCommits: [60, 40, 40, 30, 20, 5, 5],
  favoriteWeekday: 0,
  longestStreak: { days: 4, start: '2026-03-01', end: '2026-03-04' },
  activeDays: 50,
  fridays: { commits: 20, busiest: null },
  days: [],
  languages: [{ name: 'TypeScript', color: null, share: 1 }],
  pullRequests: 5,
  issues: 0,
  isPartial: false,
  tier: 'medium',
};

const persona = (overrides: Partial<Input>): WrappedStats['persona'] =>
  pickPersona({ ...base, ...overrides });

describe('pickPersona', () => {
  it.each<[WrappedStats['persona'], Partial<Input>]>([
    ['builder', {}],
    ['relaxed', { tier: 'low', totalCommits: 10 }],
    ['resting', { tier: 'none', totalCommits: 0, pullRequests: 0 }],
    ['collaborator', { tier: 'low', totalCommits: 0, pullRequests: 1 }],
    ['collaborator', { pullRequests: 80 }],
    // Plenty of PRs, but small next to the commits: not what stands out.
    ['builder', { totalCommits: 3000, pullRequests: 200 }],
    ['friday', { fridays: { commits: 90, busiest: null } }],
    ['weekend', { weekdayCommits: [20, 20, 20, 20, 20, 50, 50] }],
    [
      'polyglot',
      {
        languages: ['A', 'B', 'C', 'D'].map((name) => ({ name, color: null, share: 0.25 })),
      },
    ],
    ['consistent', { activeDays: 300 }],
    ['unstoppable', { longestStreak: { days: 100, start: '', end: '' } }],
    ['marathon', { busiestDay: { date: '2026-03-02', commits: 120 } }],
  ])('picks %s', (expected, overrides) => {
    expect(persona(overrides)).toBe(expected);
  });

  it('needs a long streak, not just a good month', () => {
    expect(persona({ longestStreak: { days: 33, start: '', end: '' } })).toBe('builder');
  });

  it('does not read habits into a handful of commits', () => {
    expect(persona({ tier: 'low', totalCommits: 5, fridays: { commits: 5, busiest: null } })).toBe(
      'relaxed',
    );
  });
});

describe('personaCopy', () => {
  const personas: WrappedStats['persona'][] = [
    'resting',
    'relaxed',
    'builder',
    'collaborator',
    'friday',
    'weekend',
    'polyglot',
    'consistent',
    'unstoppable',
    'marathon',
  ];

  it.each(personas)('has a title and a reason for %s', (name) => {
    const copy = personaCopy({ ...base, persona: name });
    expect(copy.title).not.toBe('');
    expect(copy.reason).not.toMatch(/undefined|NaN/);
  });

  it('does not call someone a PR machine over one pull request', () => {
    const copy = personaCopy({
      ...base,
      persona: 'collaborator',
      totalCommits: 0,
      pullRequests: 1,
    });
    expect(copy).toEqual({ title: 'Mano amiga', reason: '1 pull request en repos públicos' });
  });

  it('talks about issues when there are no pull requests', () => {
    const copy = personaCopy({
      ...base,
      persona: 'collaborator',
      totalCommits: 0,
      pullRequests: 0,
      issues: 1,
    });
    expect(copy).toEqual({ title: 'Voz que avisa', reason: '1 issue en repos públicos' });
  });
});

describe('cardName', () => {
  const named = (name: string | null) => cardName({ ...base, persona: 'builder', name });

  it('shows the display name when the video fonts can draw it', () => {
    expect(named('José Núñez')).toBe('José Núñez');
  });

  it.each([null, 'Дмитрий', '王小明', 'Asere 🚀', 'a'.repeat(40)])(
    'falls back to the username for %j',
    (name) => {
      expect(named(name)).toBe('asere');
    },
  );
});
