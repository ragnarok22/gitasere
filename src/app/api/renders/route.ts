import { z } from 'zod';
import { requireSession } from '../../../server/auth/session';
import { parseUsername } from '../../../server/get-wrapped';
import { errorResponse, limits } from '../../../server/http';
import { startPrivateRender, startRender } from '../../../server/render-service';
import { AppError } from '../../../shared/errors';

const bodySchema = z.union([
  z.object({ private: z.literal(true) }),
  z.object({ username: z.string().max(100) }),
]);

export async function POST(request: Request) {
  try {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new AppError('invalid_username');
    let start: () => ReturnType<typeof startRender>;
    if ('private' in body.data) {
      const session = requireSession(request);
      start = () => startPrivateRender(session);
    } else {
      const username = parseUsername(body.data.username);
      start = () => startRender(username);
    }
    limits.render(request.headers);
    const job = await start();
    return Response.json({ id: job.id }, { status: 202 });
  } catch (error) {
    return errorResponse(error);
  }
}
