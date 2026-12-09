import type { WrappedStats } from './schema';

type PersonaInput = Omit<WrappedStats, 'persona'>;

const DAY_MS = 86_400_000;
/** Below this many commits, percentages say nothing about anyone's habits. */
const MIN_COMMITS_FOR_HABITS = 30;

/**
 * Each trait scores how far the user is past its threshold (1 = just there). The strongest one
 * wins, so two users only share a persona when the same habit really stands out for both.
 */
export function pickPersona(stats: PersonaInput): WrappedStats['persona'] {
  const { totalCommits, activeDays, fridays, weekdayCommits, languages, pullRequests } = stats;
  const prs = pullRequests ?? 0;
  if (totalCommits === 0) {
    return stats.tier === 'none' ? 'resting' : 'collaborator';
  }

  const habits = totalCommits >= MIN_COMMITS_FOR_HABITS;
  const weekend = (weekdayCommits[5] ?? 0) + (weekdayCommits[6] ?? 0);
  const elapsed = (Date.parse(stats.periodEnd) - Date.parse(`${stats.year}-01-01`)) / DAY_MS + 1;

  const scores: [WrappedStats['persona'], number][] = [
    ['friday', habits ? fridays.commits / totalCommits / 0.2 : 0],
    ['weekend', habits ? weekend / totalCommits / 0.35 : 0],
    ['collaborator', prs / 80],
    ['polyglot', habits ? languages.filter((language) => language.share >= 0.05).length / 3 : 0],
    // Early in the year a handful of days would already look constant.
    ['consistent', activeDays >= 60 ? activeDays / elapsed / 0.55 : 0],
    ['unstoppable', (stats.longestStreak?.days ?? 0) / 30],
    ['marathon', habits ? (stats.busiestDay?.commits ?? 0) / totalCommits / 0.2 : 0],
  ];
  const [persona, score] = scores.reduce((best, next) => (next[1] > best[1] ? next : best));
  if (score >= 1) return persona;
  return stats.tier === 'low' ? 'relaxed' : 'builder';
}
