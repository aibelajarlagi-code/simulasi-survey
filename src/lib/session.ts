// Sesi di perangkat: siapa yang masuk, dan data Beranda tim yang sedang dilihat.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api, getToken, getViewTeam, retryTransient, setToken, setViewTeam } from './api';
import type { HomeResponse, MeResponse } from './types';

/** Polling interval while the screen is visible; paused in the background to stay within the free tier. */
export const POLL_MS = 30_000;
export const ROUND_POLL_MS = 10_000;

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api<MeResponse>('/me'),
    enabled: !!getToken(),
    // A brief server hiccup right after navigating (seen on the dev server) must not blank the app.
    retry: retryTransient,
  });
}

export function useHome(enabled = true) {
  const team = getViewTeam();
  return useQuery({
    queryKey: ['home', team],
    queryFn: () => api<HomeResponse>('/home' + (team ? `?code=${encodeURIComponent(team)}` : '')),
    enabled,
    // Selama sesi berjalan, peserta perlu cepat tahu bahwa ronde sudah berganti.
    refetchInterval: (q) => (/^session[12]$/.test(q.state.data?.event.phase ?? '') ? ROUND_POLL_MS : POLL_MS),
    refetchIntervalInBackground: false,
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useCallback(async () => {
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      // Already signed out on the server, or offline: clear the device either way.
    }
    setToken(null);
    setViewTeam(null);
    client.clear();
  }, [client]);
}
