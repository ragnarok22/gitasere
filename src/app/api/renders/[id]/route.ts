import { errorResponse } from '../../../../server/http';
import { findJob } from '../../../../server/render-service';
import { AppError } from '../../../../shared/errors';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const job = findJob(request, (await context.params).id);
  if (!job) return errorResponse(new AppError('not_found'));
  return Response.json({ state: job.state, progress: job.progress });
}
