import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AppError } from '../shared/errors';

export type RenderState = 'queued' | 'rendering' | 'done' | 'error';

export type RenderJob = {
  id: string;
  state: RenderState;
  progress: number;
  fileName: string;
  filePath: string;
  /** Set for private recaps: only this user may follow or download the job. */
  ownerId?: string;
};

type Task = (outputPath: string, onProgress: (progress: number) => void) => Promise<void>;
type Entry = { job: RenderJob; directory: string; task: Task; timer?: NodeJS.Timeout };

/** In-memory queue: limits concurrent renders and deletes temporary files. */
export class RenderQueue {
  private readonly entries = new Map<string, Entry>();
  private readonly waiting: Entry[] = [];
  private running = 0;
  private reserved = 0;

  constructor(
    private readonly options: { concurrency: number; maxPending: number; ttlMs: number },
  ) {}

  async add(fileName: string, task: Task, ownerId?: string): Promise<RenderJob> {
    // Reserve the slot before any await so no extra jobs slip in.
    if (this.pending() >= this.options.maxPending) throw new AppError('render_busy');
    this.reserved++;
    try {
      const directory = await mkdtemp(path.join(tmpdir(), 'gitasere-'));
      const id = randomUUID();
      const job: RenderJob = {
        id,
        state: 'queued',
        progress: 0,
        fileName,
        filePath: path.join(directory, 'video.mp4'),
        ownerId,
      };
      const entry: Entry = { job, directory, task };
      this.entries.set(id, entry);
      this.waiting.push(entry);
      this.next();
      return job;
    } finally {
      this.reserved--;
    }
  }

  get(id: string): RenderJob | undefined {
    return this.entries.get(id)?.job;
  }

  async remove(id: string): Promise<void> {
    const entry = this.entries.get(id);
    // A running render cannot be removed: it is deleted when it expires.
    if (!entry || entry.job.state === 'rendering') return;
    clearTimeout(entry.timer);
    this.entries.delete(id);
    const position = this.waiting.indexOf(entry);
    if (position >= 0) this.waiting.splice(position, 1);
    await rm(entry.directory, { recursive: true, force: true });
  }

  private pending(): number {
    return this.waiting.length + this.running + this.reserved;
  }

  private next(): void {
    if (this.running >= this.options.concurrency) return;
    const entry = this.waiting.shift();
    if (!entry) return;
    this.running++;
    void this.run(entry);
  }

  private async run(entry: Entry): Promise<void> {
    const { job, task, directory } = entry;
    job.state = 'rendering';
    try {
      await task(job.filePath, (progress) => {
        job.progress = progress;
      });
      job.state = 'done';
      job.progress = 1;
    } catch (error) {
      console.error('A render failed:', error);
      job.state = 'error';
      await rm(directory, { recursive: true, force: true });
    } finally {
      this.running--;
      entry.timer = setTimeout(() => void this.remove(job.id), this.options.ttlMs);
      entry.timer.unref();
      this.next();
    }
  }
}
