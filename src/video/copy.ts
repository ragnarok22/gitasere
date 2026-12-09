import { formatNumber, monthName } from '../shared/format';
import type { WrappedStats } from '../stats/schema';

const byTier = {
  high: {
    commits: 'Asere, tú sí metiste mano',
    outro: 'Este año estuviste en talla',
  },
  medium: {
    commits: 'Pasito a pasito, tremendo avance',
    outro: 'Buen año, mi gente. Se vio el trabajo',
  },
  low: {
    commits: 'Pocos, pero con sazón',
    outro: 'Suave también se llega',
  },
  none: {
    commits: 'El teclado cogió vacaciones',
    outro: 'El año que viene la partimos',
  },
} as const;

function collaborations({ pullRequests, issues }: WrappedStats) {
  const blocks = [
    { kind: 'pullRequests', value: pullRequests ?? 0, one: 'pull request', many: 'pull requests' },
    { kind: 'issues', value: issues ?? 0, one: 'issue', many: 'issues' },
  ] as const;
  return blocks
    .filter(({ value }) => value > 0)
    .map(({ kind, value, one, many }) => ({
      kind,
      value,
      label: value === 1 ? `${one} público` : `${many} públicos`,
    }));
}

export function videoCopy(stats: WrappedStats) {
  const { tier, longestStreak, busiestMonth, fridays } = stats;
  const days = longestStreak?.days ?? 0;
  return {
    // A user with only PRs or issues is not in the `none` tier, but still has no commits.
    commits: byTier[stats.totalCommits === 0 ? 'none' : tier].commits,
    collaborations: collaborations(stats),
    outro: byTier[tier].outro,
    month: busiestMonth
      ? `En ${monthName(busiestMonth.month)} te pusiste pa' las cosas`
      : 'Todavía no hay mes que destacar',
    streakTitle: days >= 7 ? 'Ni los apagones te pararon' : 'Tu mejor tirada',
    streak:
      days >= 7
        ? `Estuviste ${formatNumber(days)} días sin soltar el teclado`
        : days > 1
          ? `${formatNumber(days)} días seguidos. Por algo se empieza`
          : 'Un día a la vez, sin apuro',
    fridayTitle: fridays.commits > 0 ? '¿Commits un viernes?' : 'Los viernes no se despliega',
    friday:
      fridays.commits > 0
        ? 'Asere, los viernes no se despliega'
        : 'Y tú lo respetaste como nadie. Fenómeno',
  };
}
