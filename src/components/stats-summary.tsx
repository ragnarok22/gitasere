import type { ReactNode } from 'react';
import { formatDay, formatNumber, MONTHS, monthName } from '../shared/format';
import type { WrappedStats } from '../stats/schema';
import { personaCopy } from '../video/copy';

const LANGUAGE_COLORS = ['bg-tomato', 'bg-mango', 'bg-teal', 'bg-pink', 'bg-ink'];

function Figure({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div data-stat={id} className="flex min-w-24 flex-1 flex-col-reverse bg-paper px-3 py-3">
      <dt className="text-lg leading-tight">{label}</dt>
      <dd className="font-slab text-3xl">{value}</dd>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-paper px-4 py-4">
      <h3 className="mb-3 text-xl font-black">{title}</h3>
      {children}
    </div>
  );
}

/** The year at a glance. The long version of the story is what the video is for. */
export function StatsSummary({ stats }: { stats: WrappedStats }) {
  const { totalCommits, reposCount, longestStreak, pullRequests, busiestMonth } = stats;
  const persona = personaCopy(stats);
  const peakMonth = Math.max(...stats.monthlyCommits, 1);

  return (
    <section aria-labelledby="stats-title">
      <h2 id="stats-title" className="sr-only">
        Las cifras
      </h2>
      <div className="flex flex-col gap-1 border-4 border-ink bg-ink">
        <dl className="flex flex-wrap gap-1">
          <div data-stat="commits" className="flex basis-full flex-col-reverse bg-tomato px-4 py-4">
            <dt className="text-2xl font-black text-ink">
              {totalCommits === 1 ? 'commit público' : 'commits públicos'}
            </dt>
            <dd className="font-slab text-7xl leading-none text-paper sm:text-8xl">
              {formatNumber(totalCommits)}
            </dd>
          </div>
          {reposCount > 0 && (
            <Figure
              id="repos"
              label={reposCount === 1 ? 'repo' : 'repos'}
              value={formatNumber(reposCount)}
            />
          )}
          {longestStreak && (
            <Figure
              id="streak"
              label={longestStreak.days === 1 ? 'día de racha' : 'días de racha'}
              value={formatNumber(longestStreak.days)}
            />
          )}
          {!!pullRequests && (
            <Figure
              id="pull-requests"
              label={pullRequests === 1 ? 'pull request' : 'pull requests'}
              value={formatNumber(pullRequests)}
            />
          )}
          <div data-stat="persona" className="flex basis-full flex-col bg-mango px-4 py-4">
            <dt className="sr-only">Personaje del año</dt>
            <dd className="font-slab text-3xl leading-tight">{persona.title}</dd>
            <dd className="text-lg">{persona.reason}</dd>
          </div>
        </dl>

        {busiestMonth && (
          <Panel title={`Tu mes más fuerte: ${monthName(busiestMonth.month)}`}>
            <div aria-hidden="true" className="flex h-24 items-end gap-1">
              {stats.monthlyCommits.map((commits, index) => (
                <div key={MONTHS[index]} className="flex h-full flex-1 flex-col justify-end">
                  <div
                    className={index + 1 === busiestMonth.month ? 'bg-tomato' : 'bg-teal'}
                    style={{ height: `${Math.max(3, (commits / peakMonth) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <div aria-hidden="true" className="mt-1 flex gap-1 font-mono text-xs">
              {MONTHS.map((month) => (
                <span key={month} className="flex-1 text-center uppercase">
                  {month.slice(0, 1)}
                </span>
              ))}
            </div>
          </Panel>
        )}

        {stats.topRepos.length > 0 && (
          <Panel title="Donde más diste candela">
            <ol className="flex flex-col gap-2">
              {stats.topRepos.map((repo, index) => {
                const [owner = '', name = ''] = repo.name.split('/');
                const isOwn = owner.toLowerCase() === stats.username.toLowerCase();
                return (
                  <li key={repo.name} className="flex items-baseline gap-3 text-xl">
                    <span className="font-slab text-tomato">{index + 1}</span>
                    <span className="min-w-0 flex-1 break-words font-black">
                      {isOwn ? name : repo.name}
                    </span>
                    <span title="commits">{formatNumber(repo.commits)}</span>
                  </li>
                );
              })}
            </ol>
          </Panel>
        )}

        {stats.languages.length > 0 && (
          <Panel title="Lenguajes">
            {/* The shaded remainder is every language outside the top five. */}
            <div aria-hidden="true" className="flex h-6 gap-0.5 bg-ink/15">
              {stats.languages.map((language, index) => (
                <div
                  key={language.name}
                  className={LANGUAGE_COLORS[index]}
                  style={{ flexGrow: language.share }}
                />
              ))}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-4 text-lg">
              {stats.languages.map((language, index) => (
                <li key={language.name} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={`size-3 ${LANGUAGE_COLORS[index]}`} />
                  {language.name} {Math.round(language.share * 100)} %
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>

      <details className="mt-4 text-lg leading-snug">
        <summary className="cursor-pointer text-xl font-bold">Cómo se calcula</summary>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
          <li>
            Datos de la API de GitHub desde el 1 de enero de {stats.year} hasta el{' '}
            {formatDay(stats.periodEnd)}.
          </li>
          <li>Solo repositorios públicos. Lo privado no se pide ni se cuenta.</li>
          <li>
            Los commits son los que GitHub cuenta como contribución (rama principal, sin forks).
          </li>
          <li>La racha se mide solo con commits.</li>
          <li>El personaje sale del hábito que más destaca. Es para reírse, no una evaluación.</li>
          <li>Los lenguajes son una estimación según el código de cada repo y tus commits.</li>
        </ul>
      </details>
      {stats.isPartial && (
        <p className="mt-3 bg-mango px-4 py-2 text-lg">
          Hubo días con más de 100 repos activos: las cifras pueden quedarse cortas.
        </p>
      )}
    </section>
  );
}
