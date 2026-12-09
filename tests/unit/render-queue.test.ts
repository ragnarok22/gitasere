import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { RenderQueue } from '../../src/server/render-queue';

const options = { concurrency: 1, maxPending: 2, ttlMs: 60_000 };

function gate() {
  let open = () => {};
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { promise, open };
}

describe('RenderQueue', () => {
  it('renders one at a time and rejects when full', async () => {
    const queue = new RenderQueue(options);
    const first = gate();
    const secondTask = vi.fn(async () => {});
    const one = await queue.add('a.mp4', () => first.promise);
    const two = await queue.add('b.mp4', secondTask);
    await expect(queue.add('c.mp4', async () => {})).rejects.toMatchObject({ code: 'render_busy' });
    expect(secondTask).not.toHaveBeenCalled();
    first.open();
    await vi.waitFor(() => expect(queue.get(two.id)?.state).toBe('done'));
    expect(queue.get(one.id)?.state).toBe('done');
  });

  it('does not over-admit simultaneous requests', async () => {
    const queue = new RenderQueue(options);
    const block = gate();
    const results = await Promise.allSettled(
      ['a', 'b', 'c', 'd'].map((name) => queue.add(name, () => block.promise)),
    );
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(2);
    block.open();
  });

  it('deletes temporary files when a job is removed', async () => {
    const queue = new RenderQueue(options);
    const job = await queue.add('a.mp4', async (output, progress) => {
      progress(0.5);
      await writeFile(output, 'mp4');
    });
    await vi.waitFor(() => expect(queue.get(job.id)?.state).toBe('done'));
    await queue.remove(job.id);
    expect(queue.get(job.id)).toBeUndefined();
    expect(existsSync(path.dirname(job.filePath))).toBe(false);
  });

  it('deletes temporary files and frees the queue when a render fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const queue = new RenderQueue(options);
    const job = await queue.add('a.mp4', async () => Promise.reject(new Error('boom')));
    await vi.waitFor(() => expect(queue.get(job.id)?.state).toBe('error'));
    expect(existsSync(path.dirname(job.filePath))).toBe(false);
    await expect(queue.add('b.mp4', async () => {})).resolves.toBeDefined();
  });
});
