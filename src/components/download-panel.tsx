'use client';

import { useEffect, useRef, useState } from 'react';
import { createVideo } from '../lib/render-video-client';
import { videoFileName } from '../shared/format';
import type { WrappedStats } from '../stats/schema';
import { Button, buttonVariants } from './ui/button';
import { Progress } from './ui/progress';

type State =
  | { status: 'idle' }
  | { status: 'working'; progress: number; label: string }
  | { status: 'done'; url: string }
  | { status: 'error'; message: string };

export function DownloadPanel({ stats }: { stats: WrappedStats }) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const controller = useRef<AbortController | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const fileName = videoFileName(stats.username, stats.year);
  const url = state.status === 'done' ? state.url : null;

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!url) return;
    link.current?.click();
    return () => URL.revokeObjectURL(url);
  }, [url]);

  async function generate() {
    controller.current = new AbortController();
    const { signal } = controller.current;
    setState({ status: 'working', progress: 0, label: 'Preparando los instrumentos' });
    try {
      const blob = await createVideo(
        stats,
        (progress, label) => setState({ status: 'working', progress, label }),
        signal,
      );
      setState({ status: 'done', url: URL.createObjectURL(blob) });
    } catch (error) {
      if (signal.aborted) return;
      setState({ status: 'error', message: (error as Error).message });
    }
  }

  if (state.status === 'working') {
    return (
      <div className="flex flex-col gap-3">
        <Progress value={state.progress} label={state.label} />
        <p className="text-xl">No cierres ni cambies de pestaña mientras se cocina.</p>
      </div>
    );
  }

  if (state.status === 'done') {
    return (
      <div className="flex flex-col items-start gap-3">
        <a ref={link} href={state.url} download={fileName} className={buttonVariants()}>
          Descargar MP4
        </a>
        <p className="text-xl">
          Listo: <span className="break-all font-mono text-base">{fileName}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <Button onClick={generate}>Crear mi video</Button>
      {state.status === 'error' ? (
        <p role="alert" className="bg-ink px-4 py-2 text-xl text-paper">
          {state.message}
        </p>
      ) : (
        <p className="text-xl">MP4 vertical de 1080 × 1920, con música.</p>
      )}
    </div>
  );
}
