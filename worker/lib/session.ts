// Token sesi bertanda tangan HMAC-SHA256. Disimpan di perangkat peserta (pengganti Supabase Auth anonim).
export type Role = 'pm_supervisor' | 'enumerator' | 'data_entry' | 'qc_officer' | 'facilitator' | 'observer';

export interface Claims {
  /** Sesi perangkat; harus sama dengan participants.auth_uid agar masih berlaku. */
  sid: string;
  pid: string;
  eid: string;
  tid: string | null;
  role: Role;
  exp: number;
}

const enc = new TextEncoder();
const SESSION_HOURS = 24;

function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function unb64url(s: string): Uint8Array {
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
}

async function key(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

export async function signSession(secret: string, claims: Omit<Claims, 'exp'>): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify({ ...claims, exp: Date.now() + SESSION_HOURS * 3600e3 })));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await key(secret), enc.encode(body)));
  return `${body}.${b64url(sig)}`;
}

/** Returns the claims, or null when the token is malformed, forged, or expired. */
export async function verifySession(secret: string, token: string): Promise<Claims | null> {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await key(secret), unb64url(sig), enc.encode(body));
    if (!ok) return null;
    const claims = JSON.parse(new TextDecoder().decode(unb64url(body))) as Claims;
    return claims.exp > Date.now() ? claims : null;
  } catch {
    return null;
  }
}
