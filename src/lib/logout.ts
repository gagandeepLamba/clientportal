import { api, currentRefreshToken } from '@/api/client';
import { secure } from '@/lib/secure';

// Sign-out revokes the session on the CRM and removes this phone's push token. Offline, the request is kept and retried on the next start.
const PENDING = 'cmg.pendingLogout';
const PUSH = 'cmg.pushToken';

export async function serverLogout(): Promise<void> {
  const refreshToken = currentRefreshToken();
  const pushToken = await secure.get(PUSH);
  await secure.remove(PUSH);
  if (!refreshToken) return;
  const payload = { refreshToken, pushToken };
  try { await api('/auth/logout', { body: payload, auth: false }); }
  catch { await secure.set(PENDING, JSON.stringify(payload)); }
}

export async function flushPendingLogout() {
  const raw = await secure.get(PENDING);
  if (!raw) return;
  try { await api('/auth/logout', { body: JSON.parse(raw), auth: false }); await secure.remove(PENDING); } catch { /* try again next start */ }
}
