import { formatNumber, monthName, plural, weekdayPlural } from '../shared/format';
import { countedLanguages, PR_MACHINE_MIN } from '../stats/persona';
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

function collaborations({ pullRequests, issues, includesPrivate }: WrappedStats) {
  const blocks = [
    { kind: 'pullRequests', value: pullRequests ?? 0, one: 'pull request', many: 'pull requests' },
    { kind: 'issues', value: issues ?? 0, one: 'issue', many: 'issues' },
  ] as const;
  return blocks
    .filter(({ value }) => value > 0)
    .map(({ kind, value, one, many }) => ({
      kind,
      value,
      label: includesPrivate
        ? value === 1
          ? one
          : many
        : value === 1
          ? `${one} público`
          : `${many} públicos`,
    }));
}

const stamps = { high: 'CANDELA', medium: 'EN TALLA', low: 'SUAVE', none: 'EN REPOSO' } as const;

/** The video fonts only ship Latin glyphs, and a long name would push the card off screen. */
const DRAWABLE_NAME = /^[\u0020-\u007e\u00a0-\u00ff]{1,28}$/;

export const cardName = ({ name, username }: WrappedStats): string =>
  name && DRAWABLE_NAME.test(name) ? name : username;

/** Persona titles avoid articles so they fit anyone. Every reason quotes a real number. */
export function personaCopy(stats: WrappedStats): { title: string; reason: string } {
  const { totalCommits, fridays, weekdayCommits, pullRequests, issues } = stats;
  const percent = (value: number) => Math.round((value / totalCommits) * 100);
  const weekend = (weekdayCommits[5] ?? 0) + (weekdayCommits[6] ?? 0);
  const commits = plural(totalCommits, 'commit', 'commits');
  const where = stats.includesPrivate ? '' : ' en repos públicos';
  switch (stats.persona) {
    case 'resting':
      return {
        title: 'Cogiendo impulso',
        reason: `Sin actividad${stats.includesPrivate ? '' : ' pública'}: energía guardada para el año que viene`,
      };
    case 'relaxed':
      return { title: 'Suave con sazón', reason: `${commits}, sin estrés y sin apuro` };
    case 'builder':
      return {
        title: 'Mano en la masa',
        reason: `${commits} en ${plural(stats.reposCount, 'repo', 'repos')}, sin mucha bulla`,
      };
    case 'collaborator':
      return pullRequests
        ? {
            title: pullRequests >= PR_MACHINE_MIN ? 'Máquina de PRs' : 'Mano amiga',
            reason: `${plural(pullRequests, 'pull request', 'pull requests')}${where}`,
          }
        : {
            title: 'Voz que avisa',
            reason: `${plural(issues ?? 0, 'issue', 'issues')}${where}`,
          };
    case 'friday':
      return {
        title: 'Terror de los viernes',
        reason: `El ${percent(fridays.commits)} % de tus commits cayó en viernes`,
      };
    case 'weekend':
      return {
        title: 'Candela de fin de semana',
        reason: `El ${percent(weekend)} % de tus commits cayó en sábado o domingo`,
      };
    case 'polyglot':
      return {
        title: 'Políglota del barrio',
        reason: `${countedLanguages(stats.languages)} lenguajes con peso propio`,
      };
    case 'consistent':
      return {
        title: 'Pura constancia',
        reason: `${plural(stats.activeDays, 'día', 'días')} con commits este año`,
      };
    case 'unstoppable':
      return {
        title: 'Sin freno',
        reason: `${plural(stats.longestStreak?.days ?? 0, 'día', 'días')} seguidos sin soltar el teclado`,
      };
    case 'marathon':
      return {
        title: 'Maratón con patas',
        reason: `${formatNumber(stats.busiestDay?.commits ?? 0)} commits en un solo día`,
      };
  }
}

export function videoCopy(stats: WrappedStats) {
  const { tier, longestStreak, busiestMonth, fridays, favoriteWeekday } = stats;
  const days = longestStreak?.days ?? 0;
  return {
    // A user with only PRs or issues is not in the `none` tier, but still has no commits.
    commits: byTier[stats.totalCommits === 0 ? 'none' : tier].commits,
    collaborations: collaborations(stats),
    outro: byTier[tier].outro,
    stamp: stamps[tier],
    weekday:
      favoriteWeekday === null
        ? 'Todavía no tienes día favorito'
        : `Los ${weekdayPlural(favoriteWeekday)} son lo tuyo`,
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
