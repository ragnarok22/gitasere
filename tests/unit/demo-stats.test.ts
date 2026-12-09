import { describe, expect, it } from 'vitest';
import { demoStats } from '../../src/stats/demo-stats';
import { wrappedStatsSchema } from '../../src/stats/schema';
import { planScenes } from '../../src/video/scene-plan';

describe('demoStats', () => {
  it.each(['2026-01-15', '2026-03-01', '2026-12-09'])('shows every scene on %s', (today) => {
    const stats = demoStats(new Date(`${today}T12:00:00Z`));

    expect(wrappedStatsSchema.parse(stats)).toEqual(stats);
    expect(planScenes(stats)).toHaveLength(9);
  });

  it('covers the year the recap would show', () => {
    expect(demoStats(new Date('2027-01-15T12:00:00Z')).year).toBe(2026);
    expect(demoStats(new Date('2027-02-15T12:00:00Z')).year).toBe(2027);
  });
});
