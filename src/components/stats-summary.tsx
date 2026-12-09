import { formatDay, formatNumber, monthName, plural, weekdayName } from '../shared/format';
import type { WrappedStats } from '../stats/schema';
import { personaCopy } from '../video/copy';

export function StatsSummary({ stats }: { stats: WrappedStats }) {
  const { topRepos, busiestDay, busiestMonth, longestStreak, languages, favoriteWeekday } = stats;
  const rows: [string, string | null][] = [
    ['Commits públicos', formatNumber(stats.totalCommits)],
    ['Repositorios con commits', formatNumber(stats.reposCount)],
    ['Personaje del año', personaCopy(stats).title],
    [
      'Repos más activos',
      topRepos.length
        ? topRepos.map((repo) => `${repo.name} (${formatNumber(repo.commits)})`).join('\n')
        : null,
    ],
    ['Día favorito', favoriteWeekday === null ? null : weekdayName(favoriteWeekday)],
    ['Mes con más commits', busiestMonth && monthName(busiestMonth.month)],
    ['Día con más commits', busiestDay && formatDay(busiestDay.date)],
    ['Racha más larga', longestStreak && plural(longestStreak.days, 'día', 'días')],
    ['Commits en viernes', formatNumber(stats.fridays.commits)],
    ['Pull requests', stats.pullRequests === null ? null : formatNumber(stats.pullRequests)],
    ['Issues', stats.issues === null ? null : formatNumber(stats.issues)],
    [
      'Lenguajes (estimados)',
      languages.length
        ? languages.map((l) => `${l.name} ${Math.round(l.share * 100)} %`).join(', ')
        : null,
    ],
  ];

  return (
    <section aria-labelledby="stats-title">
      <h2 id="stats-title" className="font-slab text-2xl">
        Las cifras
      </h2>
      <dl className="mt-3 border-t-4 border-ink">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap justify-between gap-x-6 border-b-2 border-ink py-2"
          >
            <dt className="text-xl">{label}</dt>
            <dd className="max-w-full whitespace-pre-line break-words text-right text-xl font-black">
              {value ?? 'sin datos'}
            </dd>
          </div>
        ))}
      </dl>
      <details className="mt-4 text-lg leading-snug">
        <summary className="cursor-pointer text-xl font-bold">Cómo se calcula</summary>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
          <li>
            Datos de la API de GitHub desde el 1 de enero de {stats.year} hasta el{' '}
            {formatDay(stats.periodEnd)}.
          </li>
          <li>Solo repositorios públicos. Lo privado no se pide ni se cuenta.</li>
          <li>
            Los commits son los que GitHub contabiliza como contribución (rama principal, sin contar
            forks).
          </li>
          <li>La racha y los días de más actividad se miden solo con commits.</li>
          <li>
            El personaje del año sale del hábito que más destaca en tus cifras. Es para reírse, no
            una evaluación.
          </li>
          <li>
            Los lenguajes son una estimación: cada repo reparte tus commits según los bytes de
            código de cada lenguaje.
          </li>
        </ul>
      </details>
      {stats.isPartial && (
        <p className="mt-3 bg-mango px-4 py-2 text-lg">
          Hubo días con actividad en más de 100 repos y GitHub no los devuelve todos: las cifras
          pueden quedarse cortas.
        </p>
      )}
    </section>
  );
}
