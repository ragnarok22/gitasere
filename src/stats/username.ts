import { z } from 'zod';

// GitHub rules: 1-39 alphanumerics or hyphens. Double or trailing hyphens are accepted
// because some old accounts have them.
export const usernameSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/^@/, ''))
  .pipe(z.string().regex(/^[a-z\d][a-z\d-]{0,38}$/i));
