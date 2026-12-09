'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState, useTransition } from 'react';
import { ERROR_MESSAGES } from '../shared/errors';
import { parseUsername } from '../stats/parse-username';
import { Button } from './ui/button';
import { Input } from './ui/input';

export function UsernameForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = parseUsername(new FormData(event.currentTarget).get('username'));
    if (username === null) {
      setError(ERROR_MESSAGES.invalid_username);
      return;
    }
    setError(null);
    startTransition(() => router.push(`/u/${username}`));
  }

  return (
    <form action="/u" onSubmit={submit} noValidate>
      <label htmlFor="username" className="mb-2 block text-2xl font-bold">
        Tu username de GitHub
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          id="username"
          name="username"
          placeholder="octocat"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={40}
          aria-invalid={error !== null}
          aria-describedby={error ? 'username-error' : undefined}
        />
        <Button type="submit" disabled={isPending} className="shrink-0">
          ¡Dale, asere!
        </Button>
      </div>
      {error && (
        <p id="username-error" role="alert" className="mt-3 bg-ink px-4 py-2 text-xl text-paper">
          {error}
        </p>
      )}
    </form>
  );
}
