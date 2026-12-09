import { ERROR_MESSAGES } from '../shared/errors';
import type { WrappedStats } from '../stats/schema';

export type ProgressHandler = (progress: number, label: string) => void;

/** Renders in the browser itself. Returns `null` if it cannot encode H.264 + AAC. */
async function renderInBrowser(
  stats: WrappedStats,
  onProgress: ProgressHandler,
  signal: AbortSignal,
): Promise<Blob | null> {
  const [{ canRenderMediaOnWeb, renderMediaOnWeb }, { composition }, { videoDuration }] =
    await Promise.all([
      import('@remotion/web-renderer'),
      import('../video/composition'),
      import('../video/scene-plan'),
    ]);

  const format = { container: 'mp4', videoCodec: 'h264', audioCodec: 'aac' } as const;
  const support = await canRenderMediaOnWeb({
    ...format,
    width: composition.width,
    height: composition.height,
  });
  if (!support.canRender) return null;

  const inputProps = { stats, avatarUrl: `/api/avatar/${stats.username}` };
  const result = await renderMediaOnWeb({
    ...format,
    composition: {
      ...composition,
      durationInFrames: videoDuration(stats),
      defaultProps: inputProps,
    },
    inputProps,
    licenseKey: 'free-license',
    signal,
    onProgress: ({ progress }) => onProgress(progress, 'Empaquetando tu peliculón'),
  });
  return result.getBlob();
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function readRenderError(response: Response): Promise<Error> {
  const body = await response.json().catch((error: unknown) => {
    if (error instanceof SyntaxError) return null;
    throw error;
  });
  const message = body?.error?.message;
  return new Error(typeof message === 'string' ? message : ERROR_MESSAGES.render_failed);
}

async function readJson(response: Response) {
  if (!response.ok) throw await readRenderError(response);
  return response.json();
}

async function renderOnServer(
  stats: WrappedStats,
  onProgress: ProgressHandler,
  signal: AbortSignal,
): Promise<Blob> {
  onProgress(0, 'Marcando en la cola');
  const { id } = await readJson(
    await fetch('/api/renders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        stats.includesPrivate ? { private: true } : { username: stats.username },
      ),
      signal,
    }),
  );
  for (;;) {
    await wait(1000);
    signal.throwIfAborted();
    const job = await readJson(await fetch(`/api/renders/${id}`, { signal }));
    if (job.state === 'error') throw new Error(ERROR_MESSAGES.render_failed);
    if (job.state === 'done') break;
    onProgress(
      job.progress,
      job.state === 'queued'
        ? 'Haciendo la cola, ¿quién es el último?'
        : 'Empaquetando tu peliculón',
    );
  }
  const file = await fetch(`/api/renders/${id}/file`, { method: 'POST', signal });
  if (!file.ok) throw await readRenderError(file);
  return file.blob();
}

export async function createVideo(
  stats: WrappedStats,
  onProgress: ProgressHandler,
  signal: AbortSignal,
): Promise<Blob> {
  // `?render=server` forces the fallback, to test it or for devices that struggle.
  const forceServer = new URLSearchParams(window.location.search).get('render') === 'server';
  if (!forceServer) {
    try {
      const blob = await renderInBrowser(stats, onProgress, signal);
      if (blob) return blob;
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn('Browser render failed; trying the server.', error);
    }
  }
  return renderOnServer(stats, onProgress, signal);
}
