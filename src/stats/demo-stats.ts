import { computeStats } from './compute-stats';
import type { WrappedStats } from './schema';
import { wrappedPeriod } from './year';

const REPOSITORIES = [
  { name: 'la-bodega', languages: ['TypeScript', 'CSS'] },
  { name: 'guagua-api', languages: ['Python', 'Shell'] },
  { name: 'dotfiles', languages: ['Shell'] },
];

/** A made-up year for the example video on the home page. The page labels it as invented. */
export function demoStats(now: Date): WrappedStats {
  const { year } = wrappedPeriod(now);
  // One day in nine is left empty so the calendar and the streak look lived in.
  const commitDays = Array.from({ length: 330 }, (_, day) => ({
    repositoryId: String(day % 3 === 0 ? 1 : day % 11 === 0 ? 2 : 0),
    occurredAt: new Date(Date.UTC(year, 0, 1 + day)).toISOString(),
    commitCount: 1 + ((day * 7) % 9),
  })).filter((_, day) => day % 9 !== 8);

  return computeStats(
    {
      login: 'tu-username',
      name: null,
      repositories: REPOSITORIES.map(({ name, languages }, id) => ({
        id: String(id),
        nameWithOwner: `tu-username/${name}`,
        isPrivate: false,
        visibility: 'PUBLIC',
        languages: languages.map((language, rank) => ({
          name: language,
          color: null,
          size: 60 - rank * 40,
        })),
      })),
      commitDays,
      pullRequests: 42,
      issues: 17,
      isPartial: false,
    },
    // The whole year, whatever today is, so the example never looks half empty.
    wrappedPeriod(new Date(Date.UTC(year, 11, 31, 23))),
  );
}
