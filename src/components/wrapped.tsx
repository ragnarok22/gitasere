'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ERROR_MESSAGES, type ErrorCode } from '../shared/errors';
import { type WrappedStats, wrappedStatsSchema } from '../stats/schema';
import { CardDownload } from './card-download';
import { DownloadPanel } from './download-panel';
import { LoadingPoster } from './loading-poster';
import { StatsSummary } from './stats-summary';
import { Button } from './ui/button';

const VideoPreview = dynamic(() => import('./video-preview'), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full bg-ink" />,
});

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string; code?: ErrorCode }
  | { status: 'ready'; stats: WrappedStats };

async function loadStats(url: string, signal: AbortSignal): Promise<State> {
  const response = await fetch(url, { signal });
  const body = await response.json();
  if (!response.ok) {
    const { code, message = ERROR_MESSAGES.upstream } = body.error ?? {};
    return { status: 'error', code, message };
  }
  return { status: 'ready', stats: wrappedStatsSchema.parse(body) };
}

type Props = {
  url: string;
  /** Shown while loading, when it is already known. */
  username?: string;
  /** Replaces the retry buttons for errors the page can solve some other way. */
  errorActions?: (code?: ErrorCode) => ReactNode;
};

export function Wrapped({ url, username, errorActions }: Props) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ status: 'loading' });
    const next = await loadStats(url, current.signal).catch(
      (): State => ({ status: 'error', message: ERROR_MESSAGES.upstream }),
    );
    if (!current.signal.aborted) setState(next);
  }, [url]);

  useEffect(() => {
    load();
    return () => controller.current?.abort();
  }, [load]);

  if (state.status === 'loading') return <LoadingPoster username={username} />;

  if (state.status === 'error') {
    return (
      <div role="alert" className="mt-16">
        <p className="max-w-2xl font-slab text-4xl leading-tight">{state.message}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {errorActions?.(state.code) ?? (
            <>
              <Button onClick={load}>Intentar otra vez</Button>
              <Button asChild variant="outline">
                <Link href="/">Probar con otro username</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  const { stats } = state;
  // The video column shrinks on short screens so video and buttons always fit while stuck.
  return (
    <div className="mt-8 grid items-start gap-10 pb-56 md:grid-cols-[clamp(220px,calc((100dvh_-_18rem)*9/16),360px)_1fr] md:pb-0">
      <div className="mx-auto flex w-full max-w-[360px] flex-col gap-6 md:sticky md:top-6">
        <div className="border-4 border-ink shadow-[10px_10px_0_var(--color-ink)]">
          <VideoPreview stats={stats} />
        </div>
        {/* On phones the video would fill the screen, so only the buttons stay put. */}
        <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-3 border-t-4 border-ink bg-paper p-4 md:static md:border-0 md:bg-transparent md:p-0">
          <DownloadPanel stats={stats} />
          <CardDownload stats={stats} />
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <h1 className="flex flex-wrap items-baseline justify-between gap-x-6 font-slab text-5xl leading-tight">
          Tu {stats.year}
          <span className="min-w-0 break-words text-2xl text-tomato">@{stats.username}</span>
        </h1>
        <StatsSummary stats={stats} />
      </div>
    </div>
  );
}
