import { githubApp } from '../../../../server/env';

export async function GET() {
  const app = githubApp();
  return Response.json({
    enabled: app !== null,
    installUrl: app ? `https://github.com/apps/${app.GITHUB_APP_SLUG}/installations/new` : null,
  });
}
