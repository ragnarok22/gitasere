'use client';

import type { ErrorCode } from '../shared/errors';
import { Button } from './ui/button';
import { useAuthStatus } from './use-auth-status';
import { Wrapped } from './wrapped';

// Plain anchors on purpose: these leave the app or hit API routes, which `Link` would prefetch.
export function PrivateWrapped() {
  const { installUrl } = useAuthStatus();

  const errorActions = (code?: ErrorCode) => {
    const [href, label] =
      code === 'session_expired'
        ? ['/api/auth/github', 'Conectar GitHub']
        : code === 'not_installed' && installUrl
          ? [installUrl, 'Elige tus repos']
          : [];
    if (!href) return null;
    return (
      <Button asChild>
        <a href={href}>{label}</a>
      </Button>
    );
  };

  return (
    <>
      <Wrapped url="/api/me/stats" errorActions={errorActions} />
      <section className="mt-10 border-4 border-ink bg-paper p-5 text-lg">
        <p>
          GitAsere lee fechas de commits, lenguajes y cuántos pull requests e issues abriste. No
          pide los nombres de tus repos privados, no lee tu código y no guarda nada en disco.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {installUrl && (
            <a href={installUrl} className="font-black underline">
              Cambiar repos compartidos
            </a>
          )}
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="cursor-pointer font-black underline">
              Desconectar
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
