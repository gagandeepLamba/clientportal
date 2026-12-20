import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api, ApiError, clearSession, loadSession, saveSession, setSignedOutHandler, type Me } from '@/api/client';
import { biometricAvailable, biometricEnabled, setBiometricEnabled, unlockWithBiometrics } from '@/lib/biometrics';
import { clearLocalFiles } from '@/lib/cache';
import { registerForPush, setupNotifications } from '@/lib/push';
import { flushPendingLogout, serverLogout } from '@/lib/logout';
import { trackEvent } from '@/lib/analytics';

type Status = 'loading' | 'signedOut' | 'locked' | 'passwordChange' | 'consent' | 'ready';
type Tokens = { accessToken: string; refreshToken: string; refreshExpiresAt: number };

type Auth = {
  status: Status; me: Me | null; refreshMe: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithBiometrics: () => Promise<'ok' | 'failed' | 'offline'>;
  relocked: boolean;
  unlockApp: () => Promise<boolean>;
  setPassword: (newPassword: string, acceptTerms: boolean) => Promise<void>;
  acceptConsent: () => Promise<void>;
  signOut: () => Promise<void>;
  hasStoredSession: boolean;
};
const Ctx = createContext<Auth | null>(null);
export const useAuth = () => { const v = useContext(Ctx); if (!v) throw new Error('useAuth outside AuthProvider'); return v; };

const LOCK_AFTER_MS = 60_000;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [me, setMe] = useState<Me | null>(null);
  const [hasStoredSession, setHasStored] = useState(false);
  const [relocked, setRelocked] = useState(false);
  const backgroundedAt = useRef<number | null>(null);

  const settle = useCallback((m: Me) => {
    setMe(m);
    setStatus(m.mustChangePassword ? 'passwordChange' : m.consent.required ? 'consent' : 'ready');
  }, []);

  const loadMe = useCallback(async () => {
    const m = await api<Me>('/me');
    settle(m);
    if (!m.mustChangePassword && !m.consent.required) { setupNotifications().then(() => registerForPush(true)).catch(() => undefined); }
    return m;
  }, [settle]);

  const hardSignOut = useCallback(async () => {
    await clearSession();
    setMe(null); setHasStored(false); setStatus('signedOut');
  }, []);

  useEffect(() => { setSignedOutHandler(() => { void hardSignOut(); }); }, [hardSignOut]);

  // Start: restore the stored session; with Face ID / fingerprint on, it must be unlocked first.
  useEffect(() => {
    (async () => {
      const s = await loadSession();
      if (!s) { setStatus('signedOut'); return; }
      setHasStored(true);
      if ((await biometricEnabled()) && (await biometricAvailable())) { setStatus('locked'); return; }
      try { await loadMe(); }
      catch (e) {
        // Only a refused session signs out. Offline, the stored session stays and the sign-in screen offers a retry.
        if (e instanceof ApiError && e.status !== 0 && e.status !== 401 && e.status < 500) setStatus('signedOut');
        else if (!(e instanceof ApiError && e.status === 401)) setStatus('locked');
      }
    })();
    void flushPendingLogout();
  }, [loadMe]);

  // Coming back after a minute away re-locks the app when biometrics are on.
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (s) => {
      if (s === 'background' || s === 'inactive') { backgroundedAt.current ??= Date.now(); return; }
      const away = backgroundedAt.current ? Date.now() - backgroundedAt.current : 0;
      backgroundedAt.current = null;
      if (away > LOCK_AFTER_MS && status === 'ready' && (await biometricEnabled())) setRelocked(true);   // an overlay: open screens and unsent scans stay where they are
    });
    return () => sub.remove();
  }, [status]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await api<Tokens & { client: { mustChangePassword: boolean } }>('/auth/login', { body: { email: email.trim(), password }, auth: false });
    await saveSession({ accessToken: res.accessToken, refreshToken: res.refreshToken, refreshExpiresAt: res.refreshExpiresAt });
    setHasStored(true);
    trackEvent('sign_in');
    void flushPendingLogout();
    await loadMe();
  }, [loadMe]);

  const signInWithBiometrics = useCallback(async (): Promise<'ok' | 'failed' | 'offline'> => {
    if (!(await loadSession())) return 'failed';
    if (!(await unlockWithBiometrics())) return 'failed';
    try { await loadMe(); return 'ok'; }
    catch (e) {
      // A refused session was already cleared by the API layer. A network or server problem keeps the session: stay locked and retry.
      if (e instanceof ApiError && e.status === 401) return 'failed';
      return 'offline';
    }
  }, [loadMe]);

  const unlockApp = useCallback(async () => { if (await unlockWithBiometrics()) { setRelocked(false); return true; } return false; }, []);

  const setPassword = useCallback(async (newPassword: string, acceptTerms: boolean) => {
    const res = await api<Tokens>('/auth/password', { body: { newPassword, acceptTerms } });
    await saveSession({ accessToken: res.accessToken, refreshToken: res.refreshToken, refreshExpiresAt: res.refreshExpiresAt });
    await loadMe();
    // Face ID / fingerprint is offered once a real password exists.
    if (await biometricAvailable()) await setBiometricEnabled(true);
  }, [loadMe]);

  const acceptConsent = useCallback(async () => { await api('/consent', { body: { accept: true } }); await loadMe(); }, [loadMe]);

  const signOut = useCallback(async () => {
    trackEvent('sign_out');
    await serverLogout();
    setRelocked(false);
    // Cached files cleared, stored session removed: Face ID has nothing to open until the next password sign-in (T8).
    await clearLocalFiles();
    await setBiometricEnabled(false);
    await hardSignOut();
  }, [hardSignOut]);

  const refreshMe = useCallback(async () => { try { await loadMe(); } catch (e) { if (!(e instanceof ApiError) || e.status === 401) return; } }, [loadMe]);

  const value = useMemo(() => ({ status, me, refreshMe, relocked, unlockApp, signIn, signInWithBiometrics, setPassword, acceptConsent, signOut, hasStoredSession }), [status, me, refreshMe, relocked, unlockApp, signIn, signInWithBiometrics, setPassword, acceptConsent, signOut, hasStoredSession]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
