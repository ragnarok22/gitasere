'use client';

import { useAuthStatus } from './use-auth-status';

export function ConnectLink() {
  const { enabled } = useAuthStatus();
  if (!enabled) return null;
  return (
    <p className="mt-2 text-xl leading-snug">
      ¿Y los privados?{' '}
      <a href="/mi-resumen" className="font-black underline">
        Conecta tu GitHub
      </a>
      .
    </p>
  );
}
