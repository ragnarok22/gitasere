import 'server-only';
import { videoFileName } from '../shared/format';
import type { WrappedStats } from '../stats/schema';
import { getSession, type Session } from './auth/session';
import { positiveInt } from './env';
import { getAvatar, getPrivateWrapped, getWrapped } from './get-wrapped';
import { RenderQueue } from './render-queue';

const store = globalThis as typeof globalThis & { gitasereRenderQueue?: RenderQueue };

export const renderQueue = (): RenderQueue => {
  store.gitasereRenderQueue ??= new RenderQueue({
    concurrency: positiveInt(process.env.RENDER_CONCURRENCY, 1),
    maxPending: positiveInt(process.env.RENDER_QUEUE_LIMIT, 4),
    ttlMs: 10 * 60_000,
  });
  return store.gitasereRenderQueue;
};

async function queueRender(stats: WrappedStats, ownerId?: string) {
  const avatar = await getAvatar(stats.username.toLowerCase());
  const avatarUrl = `data:${avatar.type};base64,${Buffer.from(avatar.data).toString('base64')}`;
  return renderQueue().add(
    videoFileName(stats.username, stats.year),
    async (output, progress) => {
      const { renderVideo } = await import('./render-video');
      await renderVideo({ stats, avatarUrl }, output, progress);
    },
    ownerId,
  );
}

/** The client only picks the username: the numbers in the video always come from the server. */
export async function startRender(username: string) {
  return queueRender(await getWrapped(username));
}

export async function startPrivateRender(session: Session) {
  return queueRender(await getPrivateWrapped(session), session.userId);
}

/** A private job does not exist for anyone but its owner. */
export function findJob(request: Request, id: string) {
  const job = renderQueue().get(id);
  if (job?.ownerId && getSession(request)?.userId !== job.ownerId) return undefined;
  return job;
}
