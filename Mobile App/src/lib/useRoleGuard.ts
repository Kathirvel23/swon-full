import { useEffect, useState } from 'react';

import { onSessionExpired, useSession } from '@/store/session';

/** Every destination the guard can resolve to (all real routes). */
export type RoleGuardRedirect = '/login' | '/role' | '/worker' | '/employer' | '/dev';

/**
 * Shared role-area guard (architecture §10) used by worker/_layout and
 * employer/_layout:
 * - NEVER redirects while the session store is still hydrating — that causes
 *   cold-start bounce loops (tokens are read from the OS keystore async).
 * - No token (or the session-expired signal from the API client's failed
 *   refresh) → /login.
 * - Loaded account with a different role → that role's home (worker token in
 *   the employer group → /worker and vice versa; admins → /dev console).
 * - The account summary is not part of token hydration (it arrives via /me or
 *   OTP verify), so "no account yet" is not treated as a mismatch — the /index
 *   entry router owns that routing and deep-link cold starts must survive it.
 */
export function useRoleGuard(role: 'worker' | 'employer'): RoleGuardRedirect | null {
  const hydrated = useSession((state) => state.hydrated);
  const accessToken = useSession((state) => state.accessToken);
  const account = useSession((state) => state.account);
  const [expired, setExpired] = useState(false);

  // Session-expired signal (API client cleared a dead pair) → bounce to login.
  useEffect(() => onSessionExpired(() => setExpired(true)), []);

  if (!hydrated) return null; // hydration in progress — hold, never bounce
  if (!accessToken || expired) return '/login';
  if (!account) return null; // summary not loaded yet — /me routing owns this
  if (account.role === null) return '/role'; // token exists but onboarding has no role yet
  if (account.role === role) return null; // correct area — stay
  if (account.role === 'employer') return '/employer';
  if (account.role === 'admin') return '/dev'; // admin console lives outside both groups
  return '/worker';
}
