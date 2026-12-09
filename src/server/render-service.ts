import 'server-only';
import { videoFileName } from '../shared/format';
import { positiveInt } from './env';
import { getAvatar, getWrapped } from './get-wrapped';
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

/** The client only picks the username: the numbers in the video always come from the server. */
export async function startRender(username: string) {
  const [stats, avatar] = await Promise.all([getWrapped(username), getAvatar(username)]);
  const avatarUrl = `data:${avatar.type};base64,${Buffer.from(avatar.data).toString('base64')}`;
  return renderQueue().add(videoFileName(stats.username, stats.year), async (output, progress) => {
    const { renderVideo } = await import('./render-video');
    await renderVideo({ stats, avatarUrl }, output, progress);
  });
}
