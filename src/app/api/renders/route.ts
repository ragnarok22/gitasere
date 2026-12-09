import { z } from 'zod';
import { parseUsername } from '../../../server/get-wrapped';
import { errorResponse, limits } from '../../../server/http';
import { startRender } from '../../../server/render-service';
import { AppError } from '../../../shared/errors';

const bodySchema = z.object({ username: z.string().max(100) });

export async function POST(request: Request) {
  try {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new AppError('invalid_username');
    const username = parseUsername(body.data.username);
    limits.render(request.headers);
    const job = await startRender(username);
    return Response.json({ id: job.id }, { status: 202 });
  } catch (error) {
    return errorResponse(error);
  }
}
