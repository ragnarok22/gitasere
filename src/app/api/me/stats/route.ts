import { requireSession } from '../../../../server/auth/session';
import { getPrivateWrapped } from '../../../../server/get-wrapped';
import { errorResponse, limits } from '../../../../server/http';

export async function GET(request: Request) {
  let response: Response;
  try {
    const session = requireSession(request);
    limits.stats(request.headers);
    response = Response.json(await getPrivateWrapped(session));
  } catch (error) {
    response = errorResponse(error);
  }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
