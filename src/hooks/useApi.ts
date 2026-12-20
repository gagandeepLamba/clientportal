import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api, ApiError } from '@/api/client';

/** Loads a CRM answer, re-reads it whenever the screen is shown, when the app returns, and (optionally) every `pollMs` while the screen is open. */
export function useApi<T>(path: string | null, opts: { pollMs?: number } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);
  const current = useRef(path);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // A new path starts clean: the old path's data is never shown under the new one.
  useEffect(() => { current.current = path; setData(null); setError(null); setLoading(true); }, [path]);

  const load = useCallback(async (kind: 'first' | 'refresh' | 'silent' = 'silent') => {
    if (!path) return;
    if (kind === 'refresh') setRefreshing(true);
    try {
      const res = await api<T>(path);
      if (alive.current && current.current === path) { setData(res); setError(null); }
    } catch (e) {
      if (alive.current && current.current === path) setError(e instanceof ApiError ? e : new ApiError('Something went wrong.', 0));
    } finally {
      if (alive.current && current.current === path) { setLoading(false); setRefreshing(false); }
    }
  }, [path]);

  useFocusEffect(useCallback(() => {
    void load('silent');
    const timer = opts.pollMs ? setInterval(() => void load('silent'), opts.pollMs) : null;
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void load('silent'); });
    return () => { if (timer) clearInterval(timer); sub.remove(); };
  }, [load, opts.pollMs]));

  return { data, error, loading: loading && !data, refreshing, reload: () => load('refresh'), refetch: () => load('silent'), setData };
}
