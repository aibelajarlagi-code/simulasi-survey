// Banner "versi baru" (6 Nov): tab yang terbuka sejak sebelum pemasangan tetap memakai aplikasi lama sampai
// dimuat ulang. Aplikasi membaca /version.json (berkas statis, bukan /api, jadi tidak memakai kuota Worker)
// setiap 2 menit saat layar aktif dan saat layar dibuka lagi, lalu meminta peserta memuat ulang.
import { useEffect, useState } from 'react';
import { id } from '../i18n/id';

declare const __APP_VERSION__: string;
const CURRENT = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '';
const EVERY_MS = 120_000;

export async function serverVersion(): Promise<string | null> {
  try {
    const res = await fetch('/version.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const body = (await res.json()) as { version?: unknown };
    return typeof body.version === 'string' ? body.version : null;
  } catch {
    return null;
  }
}

export default function UpdateBanner() {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || !CURRENT) return;
    let stop = false;
    const check = async () => {
      if (stop || document.visibilityState !== 'visible') return;
      const v = await serverVersion();
      if (!stop && v && v !== CURRENT) setStale(true);
    };
    void check();
    const timer = setInterval(check, EVERY_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      stop = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  if (!stale) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-[#e0a35c] bg-[#fdf6ec] px-4 py-2 text-sm text-warn-fg print:hidden"
    >
      <span>
        <b className="font-medium">{id.update.title}</b> {id.update.hint}
      </span>
      <button
        type="button"
        className="min-h-11 rounded-lg bg-primary px-4 font-medium text-white"
        onClick={() => window.location.reload()}
      >
        {id.update.reload}
      </button>
    </div>
  );
}
