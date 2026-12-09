import { readFile } from 'node:fs/promises';
import { errorResponse } from '../../../../../server/http';
import { renderQueue } from '../../../../../server/render-service';
import { AppError } from '../../../../../shared/errors';

/** The file is served once and deleted: the browser keeps its own copy. */
export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const queue = renderQueue();
    const job = queue.get((await context.params).id);
    if (job?.state !== 'done') throw new AppError('not_found');
    const data = await readFile(job.filePath);
    await queue.remove(job.id);
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': `attachment; filename="${job.fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
