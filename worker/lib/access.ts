// Aturan akses (pengganti RLS Supabase). Setiap rute yang membaca data tim wajib lewat fungsi di sini.
import type { Context, MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { verifySession, type Role } from './session';
import { STAFF_ROLES, type AppEnv, type Me } from './types';

/** Requires a valid session whose device is still the participant's active one. */
export const requireSession: MiddlewareHandler<AppEnv> = async (c, next) => {
  const header = c.req.header('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const claims = token ? await verifySession(c.env.SESSION_SECRET, token) : null;
  if (!claims) throw new HTTPException(401, { message: 'Sesi tidak valid. Silakan masuk lagi.' });
  const row = await c.env.DB.prepare(
    'SELECT id, event_id, team_id, role, display_name, auth_uid FROM participants WHERE id = ?',
  )
    .bind(claims.pid)
    .first<{
      id: string;
      event_id: string;
      team_id: string | null;
      role: Role;
      display_name: string;
      auth_uid: string | null;
    }>();
  if (!row || row.auth_uid !== claims.sid)
    throw new HTTPException(401, { message: 'Sesi sudah dipakai di perangkat lain. Silakan masuk lagi.' });
  c.set('me', {
    id: row.id,
    eventId: row.event_id,
    teamId: row.team_id,
    role: row.role,
    displayName: row.display_name,
  });
  await next();
};

export function requireRole(...roles: Role[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    if (!roles.includes(c.get('me').role))
      throw new HTTPException(403, { message: 'Peran Anda tidak memiliki akses ke fitur ini.' });
    await next();
  };
}

export const isStaff = (me: Me) => STAFF_ROLES.includes(me.role);

/** Participants may only touch their own team; facilitators and observers may see every team in their event. */
export async function assertTeamAccess(c: Context<AppEnv>, teamId: string): Promise<void> {
  const me = c.get('me');
  if (me.teamId === teamId) return;
  if (isStaff(me)) {
    const same = await c.env.DB.prepare('SELECT 1 FROM teams WHERE id = ? AND event_id = ?')
      .bind(teamId, me.eventId)
      .first();
    if (same) return;
  }
  // 404, not 403: do not confirm that another team's data exists.
  throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
}

/**
 * Injected changes become visible to a team only after its audit is open AND the facilitator has pressed Ungkap
 * for that team (SPEC 1 prinsip 3, SPEC 3, SPEC 5.7; audit per tim sejak keputusan 5 Nov).
 * Facilitators always see them.
 */
export async function injectionsVisible(c: Context<AppEnv>, teamId: string): Promise<boolean> {
  const me = c.get('me');
  if (me.role === 'facilitator') return true;
  const row = await c.env.DB.prepare('SELECT t.audit_opened_at, t.revealed_at FROM teams t WHERE t.id = ?')
    .bind(teamId)
    .first<{ audit_opened_at: string | null; revealed_at: string | null }>();
  return !!row && !!row.audit_opened_at && !!row.revealed_at;
}

/**
 * The team a request is about: the caller's own team, or ?code=<team> for staff.
 * Participants always get their own team, whatever code they pass.
 */
export async function viewedTeam(c: Context<AppEnv>): Promise<string> {
  const me = c.get('me');
  if (!isStaff(me)) return me.teamId!;
  const code = c.req.query('code');
  if (!code) throw new HTTPException(400, { message: 'Pilih tim terlebih dahulu.' });
  const row = await c.env.DB.prepare('SELECT id FROM teams WHERE code = ? AND event_id = ?')
    .bind(code.toUpperCase(), me.eventId)
    .first<{ id: string }>();
  if (!row) throw new HTTPException(404, { message: 'Tim tidak ditemukan.' });
  return row.id;
}
