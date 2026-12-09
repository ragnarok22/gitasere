'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ERROR_MESSAGES } from '../shared/errors';
import { type WrappedStats, wrappedStatsSchema } from '../stats/schema';
import { DownloadPanel } from './download-panel';
import { StatsSummary } from './stats-summary';
import { Button } from './ui/button';

const VideoPreview = dynamic(() => import('./video-preview'), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full bg-ink" />,
});

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; stats: WrappedStats };

async function loadStats(username: string, signal: AbortSignal): Promise<State> {
  const response = await fetch(`/api/stats/${username}`, { signal });
  const body = await response.json();
  if (!response.ok) {
    return { status: 'error', message: body.error?.message ?? ERROR_MESSAGES.upstream };
  }
  return { status: 'ready', stats: wrappedStatsSchema.parse(body) };
}

export function Wrapped({ username }: { username: string }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ status: 'loading' });
    const next = await loadStats(username, current.signal).catch(
      (): State => ({ status: 'error', message: ERROR_MESSAGES.upstream }),
    );
    if (!current.signal.aborted) setState(next);
  }, [username]);

  useEffect(() => {
    load();
    return () => controller.current?.abort();
  }, [load]);

  if (state.status === 'loading') {
    return (
      <div role="status" className="mt-16">
        <p className="font-slab text-4xl leading-tight">Aguanta ahí, @{username}</p>
        <p className="mt-3 text-2xl">
          Estamos revisando tu año mes por mes. Si metiste mucha mano, se demora un poquito.
        </p>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div role="alert" className="mt-16">
        <p className="max-w-2xl font-slab text-4xl leading-tight">{state.message}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={load}>Intentar otra vez</Button>
          <Button asChild variant="outline">
            <Link href="/">Probar con otro username</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { stats } = state;
  return (
    <div className="mt-8 grid items-start gap-10 md:grid-cols-[minmax(0,360px)_1fr]">
      <div className="mx-auto w-full max-w-[360px] border-4 border-ink shadow-[10px_10px_0_var(--color-ink)]">
        <VideoPreview stats={stats} />
      </div>
      <div className="flex flex-col gap-10">
        <div>
          <h1 className="font-slab text-5xl leading-tight">
            Tu {stats.year}
            <span className="block break-words text-2xl text-tomato">@{stats.username}</span>
          </h1>
          <div className="mt-6">
            <DownloadPanel stats={stats} />
          </div>
        </div>
        <StatsSummary stats={stats} />
      </div>
    </div>
  );
}
