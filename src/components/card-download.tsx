'use client';

import { useEffect, useRef, useState } from 'react';
import { createCardImage } from '../lib/render-card-client';
import { cardFileName } from '../shared/format';
import type { WrappedStats } from '../stats/schema';
import { Button } from './ui/button';

type Status = 'idle' | 'working' | 'error';

function save(blob: Blob, fileName: string) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    link.download = fileName;
    link.click();
  } finally {
    // Revoking right away can cancel the download in some browsers.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

export function CardDownload({ stats }: { stats: WrappedStats }) {
  const [status, setStatus] = useState<Status>('idle');
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  async function download() {
    controller.current = new AbortController();
    const { signal } = controller.current;
    setStatus('working');
    try {
      save(await createCardImage(stats, signal), cardFileName(stats.username, stats.year));
      setStatus('idle');
    } catch (error) {
      if (signal.aborted) return;
      console.error('Card render failed:', error);
      setStatus('error');
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="mango" onClick={download} disabled={status === 'working'}>
        {status === 'working' ? 'Plastificando el carnet…' : 'Descargar mi carnet'}
      </Button>
      {status === 'error' && (
        <p role="alert" className="bg-ink px-4 py-2 text-center text-xl text-paper">
          Se trabó la plastificadora. Inténtalo otra vez.
        </p>
      )}
    </div>
  );
}
