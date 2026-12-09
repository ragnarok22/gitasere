'use client';

import { useEffect, useState } from 'react';

type AuthStatus = { enabled: boolean; installUrl: string | null };

/** Asked at runtime, so the static pages work with and without a configured GitHub App. */
export function useAuthStatus(): AuthStatus {
  const [status, setStatus] = useState<AuthStatus>({ enabled: false, installUrl: null });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/status', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: AuthStatus | null) => body && setStatus(body))
      // Without an answer the private option just stays hidden.
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return status;
}
