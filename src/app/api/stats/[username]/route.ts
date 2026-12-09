import { getWrapped, parseUsername } from '../../../../server/get-wrapped';
import { errorResponse, limits } from '../../../../server/http';

export async function GET(request: Request, context: { params: Promise<{ username: string }> }) {
  try {
    const username = parseUsername((await context.params).username);
    limits.stats(request.headers);
    return Response.json(await getWrapped(username));
  } catch (error) {
    return errorResponse(error);
  }
}
