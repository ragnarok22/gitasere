'use client';

import { Button } from './ui/button';
import { useAuthStatus } from './use-auth-status';

/** The second way in, next to the username form: sign in to count private repositories too. */
export function ConnectOption() {
  const { enabled } = useAuthStatus();
  if (!enabled) {
    return <p className="mt-4 text-xl leading-snug">Sin registro y solo con datos públicos.</p>;
  }
  return (
    <>
      <p className="mt-3 text-lg leading-snug">Solo datos públicos, sin registro.</p>
      <div className="mt-5 border-t-4 border-ink pt-5">
        <p className="mb-3 text-2xl font-bold">¿Y los repos privados?</p>
        {/* A plain anchor: it starts the sign-in on GitHub, which `Link` would prefetch. */}
        <Button asChild variant="mango" className="w-full">
          <a href="/api/auth/github">Conectar mi GitHub</a>
        </Button>
        <p className="mt-3 text-lg leading-snug">
          Solo lectura. Tú eliges los repos y sus nombres nunca salen.
        </p>
      </div>
    </>
  );
}
