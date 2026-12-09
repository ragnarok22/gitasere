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

export function videoCopy(stats: WrappedStats) {
  const { tier, longestStreak, busiestMonth, fridays } = stats;
  const days = longestStreak?.days ?? 0;
  return {
    commits: byTier[tier].commits,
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
