import { readFile } from 'node:fs/promises';
import { errorResponse } from '../../../../../server/http';
import { findJob, renderQueue } from '../../../../../server/render-service';
import { AppError } from '../../../../../shared/errors';

/** The file is served once and deleted: the browser keeps its own copy. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const job = findJob(request, (await context.params).id);
    if (job?.state !== 'done') throw new AppError('not_found');
    const data = await readFile(job.filePath);
    await renderQueue().remove(job.id);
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
