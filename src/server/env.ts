import 'server-only';
import { z } from 'zod';
import { AppError } from '../shared/errors';

const envSchema = z.object({
  GITHUB_TOKEN: z.string().trim().min(1),
  GITHUB_API_URL: z.url().default('https://api.github.com/graphql'),
});

export function githubEnv(): z.infer<typeof envSchema> {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) throw new AppError('misconfigured');
  return parsed.data;
}

const appSchema = z.object({
  GITHUB_APP_CLIENT_ID: z.string().trim().min(1),
  GITHUB_APP_CLIENT_SECRET: z.string().trim().min(1),
  GITHUB_APP_SLUG: z.string().regex(/^[a-z0-9-]+$/i),
  SESSION_SECRET: z.string().min(32),
  SITE_URL: z.url({ protocol: /^https?$/ }),
  GITHUB_OAUTH_URL: z.url().default('https://github.com/login/oauth'),
  GITHUB_REST_URL: z.url().default('https://api.github.com'),
});

/** Signing in is optional: without a configured GitHub App the site only reads public data. */
export function githubApp(): z.infer<typeof appSchema> | null {
  const parsed = appSchema.safeParse(process.env);
  if (parsed.success) return parsed.data;
  // Someone who set up the app expects the option to show: say why it does not. Names only.
  if (process.env.GITHUB_APP_CLIENT_ID) {
    const names = parsed.error.issues.map((issue) => issue.path.join('.'));
    console.warn(`Sign-in is disabled, check these variables: ${names.join(', ')}`);
  }
  return null;
}

export function requireGithubApp(): z.infer<typeof appSchema> {
  const app = githubApp();
  if (!app) throw new AppError('misconfigured');
  return app;
}

/** Where the user installs the app and chooses the repositories to share. */
export function installUrl(slug: string): string {
  return `https://github.com/apps/${slug}/installations/new`;
}

export function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
