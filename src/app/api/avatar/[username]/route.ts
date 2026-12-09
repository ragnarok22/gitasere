import { getAvatar, parseUsername } from '../../../../server/get-wrapped';
import { errorResponse, limits } from '../../../../server/http';

export async function GET(request: Request, context: { params: Promise<{ username: string }> }) {
  try {
    const username = parseUsername((await context.params).username);
    limits.avatar(request.headers);
    const { type, data } = await getAvatar(username);
    return new Response(data, {
      headers: {
        'Content-Type': type,
        'Cache-Control': 'public, max-age=3600',
        'Content-Security-Policy': "default-src 'none'",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
