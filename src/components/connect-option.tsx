'use client';

import { Button } from './ui/button';
import { useAuthStatus } from './use-auth-status';

/** The second way in, next to the username form: sign in to count private repositories too. */
export function ConnectOption() {
  const { enabled } = useAuthStatus();
  if (!enabled) return null;
  return (
    <div className="mt-4 flex flex-col gap-3">
      <p className="text-center text-xl font-bold">o</p>
      {/* A plain anchor: it starts the sign-in on GitHub, which `Link` would prefetch. */}
      <Button asChild variant="mango">
        <a href="/api/auth/github">Incluir mis repos privados</a>
      </Button>
    </div>
  );
}
