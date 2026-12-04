// Banner status koneksi (SPEC 9): tampil saat perangkat offline atau server tidak terjangkau.
import { useEffect, useState } from 'react';
import { id } from '../i18n/id';
import { isReachable } from '../lib/api';

const online = () => (typeof navigator === 'undefined' ? true : navigator.onLine) && isReachable();

export default function ConnectionBanner() {
  const [ok, setOk] = useState(online);
  useEffect(() => {
    const update = () => setOk(online());
    for (const e of ['online', 'offline', 'sf:reachable']) window.addEventListener(e, update);
    return () => {
      for (const e of ['online', 'offline', 'sf:reachable']) window.removeEventListener(e, update);
    };
  }, []);
  if (ok) return null;
  return (
    <div role="status" className="border-b border-[#e0a35c] bg-[#fdf6ec] px-4 py-2 text-sm text-warn-fg print:hidden">
      <b className="font-medium">{id.connection.offline}</b> {id.connection.hint}
    </div>
  );
}
