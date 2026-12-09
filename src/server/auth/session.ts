import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { AppError } from '../../shared/errors';
import { githubApp } from '../env';

export const SESSION_COOKIE = 'gitasere_session';

const sessionSchema = z.object({
  /** GitHub App user access token. It only lives inside the encrypted cookie. */
  token: z.string().min(1),
  login: z.string().min(1),
  /** GraphQL node id of the user, to filter commits by author. */
  userId: z.string().min(1),
  expiresAt: z.number(),
});

export type Session = z.infer<typeof sessionSchema>;

const keyFrom = (secret: string) => createHash('sha256').update(secret).digest();

export function sealSession(session: Session, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFrom(secret), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(session)), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64url')).join('.');
}

export function openSession(value: string, secret: string, now = Date.now()): Session | null {
  try {
    const [iv, tag, data] = value.split('.').map((part) => Buffer.from(part, 'base64url'));
    if (!iv || !tag || !data) return null;
    const decipher = createDecipheriv('aes-256-gcm', keyFrom(secret), iv, { authTagLength: 16 });
    decipher.setAuthTag(tag);
    const text = Buffer.concat([decipher.update(data), decipher.final()]).toString();
    const session = sessionSchema.parse(JSON.parse(text));
    return session.expiresAt > now ? session : null;
  } catch {
    // A cookie that was tampered with, or sealed with another secret, is just no session.
    return null;
  }
}

export function readCookie(request: Request, name: string): string | undefined {
  const pairs = request.headers.get('cookie')?.split(';') ?? [];
  const pair = pairs.map((item) => item.trim()).find((item) => item.startsWith(`${name}=`));
  return pair?.slice(name.length + 1);
}

export function serializeCookie(
  name: string,
  value: string,
  { maxAge, path = '/' }: { maxAge: number; path?: string },
): string {
  const secure = process.env.SITE_URL?.startsWith('https:') ? '; Secure' : '';
  return `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}

export function getSession(request: Request): Session | null {
  const app = githubApp();
  const value = readCookie(request, SESSION_COOKIE);
  return app && value ? openSession(value, app.SESSION_SECRET) : null;
}

export function requireSession(request: Request): Session {
  const session = getSession(request);
  if (!session) throw new AppError('session_expired');
  return session;
}
