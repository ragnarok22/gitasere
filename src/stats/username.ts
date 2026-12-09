import { z } from 'zod';
import { normalizeUsername, USERNAME_PATTERN } from './parse-username';

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(z.string().regex(USERNAME_PATTERN));
