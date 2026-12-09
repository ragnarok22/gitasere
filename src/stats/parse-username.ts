// GitHub rules: 1-39 alphanumerics or hyphens. Double or trailing hyphens are accepted
// because some old accounts have them.
export const USERNAME_PATTERN = /^[a-z\d][a-z\d-]{0,38}$/i;

/** Surrounding spaces and a leading `@` are what people paste. */
export const normalizeUsername = (value: string): string => value.trim().replace(/^@/, '');

/** The same rules as `usernameSchema`, without sending Zod to the home page. */
export function parseUsername(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const username = normalizeUsername(value);
  return USERNAME_PATTERN.test(username) ? username : null;
}
