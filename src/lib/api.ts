// Klien API. Token sesi disimpan di perangkat (localStorage) dan dikirim sebagai Bearer.
import { id } from '../i18n/id';

const TOKEN_KEY = 'sf.token';
const TEAM_KEY = 'sf.viewTeam';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Storage blocked (private mode): the session lasts until the tab closes.
  }
}

export const getToken = () => read(TOKEN_KEY);
export const setToken = (token: string | null) => write(TOKEN_KEY, token);
/** Team a facilitator or observer is currently looking at. */
export const getViewTeam = () => read(TEAM_KEY);
export const setViewTeam = (code: string | null) => write(TEAM_KEY, code);

/** Whether the last API call reached the server. Screens listen for 'sf:reachable' events. */
let reachable = true;
export const isReachable = () => reachable;
function setReachable(value: boolean) {
  if (value === reachable) return;
  reachable = value;
  window.dispatchEvent(new Event('sf:reachable'));
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Query retry policy for screens whose errors carry meaning (401 signs out, 409 explains why a screen is closed):
 * only a lost connection or a server hiccup (5xx) is retried, at most twice.
 */
export const retryTransient = (failures: number, err: Error) =>
  failures < 2 && (!(err instanceof ApiError) || err.status === 0 || err.status >= 500);

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch('/api' + path, {
      method: init.method ?? (init.body ? 'POST' : 'GET'),
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    setReachable(false);
    throw new ApiError(0, id.errors.network);
  }
  setReachable(true);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? id.errors.generic);
  return data as T;
}

/** Downloads a file from the API (CSV exports) with the session token. */
async function fetchFile(path: string): Promise<Response> {
  const res = await fetch('/api' + path, { headers: { authorization: `Bearer ${getToken()}` } });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(res.status, data.error ?? id.errors.generic);
  }
  return res;
}

export async function downloadFile(path: string, filename: string): Promise<void> {
  save(await (await fetchFile(path)).blob(), filename);
}

/** Downloads CSV parts one after another and saves them as one file (header once). */
export async function downloadCsvParts(paths: string[], filename: string): Promise<void> {
  let out = '';
  for (const path of paths) {
    const text = (await (await fetchFile(path)).text()).replace(/^\uFEFF/, '');
    out += out ? text.slice(text.indexOf('\n') + 1) : text;
  }
  save(new Blob(['\uFEFF' + out], { type: 'text/csv;charset=utf-8' }), filename);
}

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
