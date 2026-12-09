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

export function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
