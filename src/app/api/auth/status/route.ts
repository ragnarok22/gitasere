import { githubApp, installUrl } from '../../../../server/env';

export async function GET() {
  const app = githubApp();
  return Response.json({
    enabled: app !== null,
    installUrl: app ? installUrl(app.GITHUB_APP_SLUG) : null,
  });
}
