// Bergabung tanpa kata sandi (SPEC 3): kode event -> kode tim -> pilih nama. Staf masuk dengan PIN event.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { verifyPin } from '../../shared/pin.mjs';
import { assertNotLocked, recordFailure } from '../lib/ratelimit';
import { signSession, type Role } from '../lib/session';
import type { AppEnv } from '../lib/types';

const TEN_MIN = 10 * 60e3;
/** Wrong event/team codes or names allowed per IP in 10 minutes (a whole hotel shares one IP). */
const JOIN_FAILURES = 30;
/** Wrong PINs allowed per IP in 10 minutes. */
const PIN_FAILURES = 5;

const auth = new Hono<AppEnv>();

const ip = (h: string | undefined) => h || 'local';
const norm = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toUpperCase();

async function findTeam(db: D1Database, joinCode: string, teamCode: string) {
  return db
    .prepare(
      `SELECT t.id, t.code, t.name, t.event_id, c.name AS cluster, i.title AS instrument
       FROM teams t JOIN events e ON e.id = t.event_id JOIN clusters c ON c.id = t.cluster_id LEFT JOIN instruments i ON i.id = t.instrument_id
       WHERE e.join_code = ? AND t.code = ?`,
    )
    .bind(joinCode, teamCode)
    .first<{ id: string; code: string; name: string; event_id: string; cluster: string; instrument: string | null }>();
}

auth.post('/join/lookup', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const key = 'join:' + ip(c.req.header('cf-connecting-ip'));
  await assertNotLocked(c.env.DB, key, JOIN_FAILURES, TEN_MIN);
  const team = await findTeam(c.env.DB, norm(body.joinCode), norm(body.teamCode));
  if (!team) {
    await recordFailure(c.env.DB, key, TEN_MIN);
    throw new HTTPException(404, { message: 'Kode event atau kode tim tidak dikenal.' });
  }
  const { results } = await c.env.DB.prepare(
    'SELECT id, display_name, partner_name, role FROM participants WHERE team_id = ? ORDER BY id',
  )
    .bind(team.id)
    .all();
  return c.json({
    team: { code: team.code, name: team.name, cluster: team.cluster, instrument: team.instrument },
    members: results.map((m) => ({ id: m.id, displayName: m.display_name, partnerName: m.partner_name, role: m.role })),
  });
});

auth.post('/join', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const key = 'join:' + ip(c.req.header('cf-connecting-ip'));
  await assertNotLocked(c.env.DB, key, JOIN_FAILURES, TEN_MIN);
  const team = await findTeam(c.env.DB, norm(body.joinCode), norm(body.teamCode));
  if (!team) {
    await recordFailure(c.env.DB, key, TEN_MIN);
    throw new HTTPException(404, { message: 'Kode event atau kode tim tidak dikenal.' });
  }
  const p = await c.env.DB.prepare('SELECT id, role, display_name FROM participants WHERE id = ? AND team_id = ?')
    .bind(String(body.participantId ?? ''), team.id)
    .first<{ id: string; role: Role; display_name: string }>();
  if (!p) {
    await recordFailure(c.env.DB, key, TEN_MIN);
    throw new HTTPException(404, { message: 'Nama tidak ada di tim ini.' });
  }
  // A new session replaces the old one, so a lost or shared device stops working.
  const sid = crypto.randomUUID();
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE participants SET auth_uid = ? WHERE id = ?').bind(sid, p.id),
    c.env.DB.prepare('INSERT INTO activity (id, team_id, actor_id, text) VALUES (?, ?, ?, ?)').bind(
      crypto.randomUUID(),
      team.id,
      p.id,
      'bergabung ke tim',
    ),
  ]);
  const token = await signSession(c.env.SESSION_SECRET, {
    sid,
    pid: p.id,
    eid: team.event_id,
    tid: team.id,
    role: p.role,
  });
  return c.json({
    token,
    me: { id: p.id, displayName: p.display_name, role: p.role, team: { code: team.code, name: team.name } },
  });
});

auth.post('/staff/login', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const key = 'pin:' + ip(c.req.header('cf-connecting-ip'));
  await assertNotLocked(c.env.DB, key, PIN_FAILURES, TEN_MIN);
  const role = body.role === 'observer' ? 'observer' : 'facilitator';
  const name =
    String(body.displayName ?? '')
      .trim()
      .slice(0, 60) || (role === 'observer' ? 'Observer' : 'Fasilitator');
  const ev = await c.env.DB.prepare('SELECT id, facilitator_pin_hash FROM events WHERE join_code = ?')
    .bind(norm(body.joinCode))
    .first<{ id: string; facilitator_pin_hash: string }>();
  if (!ev || !(await verifyPin(String(body.pin ?? ''), ev.facilitator_pin_hash))) {
    await recordFailure(c.env.DB, key, TEN_MIN);
    throw new HTTPException(401, { message: 'Kode event atau PIN salah.' });
  }
  const id = 'pt_staff_' + crypto.randomUUID();
  const sid = crypto.randomUUID();
  await c.env.DB.prepare(
    'INSERT INTO participants (id, event_id, team_id, auth_uid, display_name, role) VALUES (?, ?, NULL, ?, ?, ?)',
  )
    .bind(id, ev.id, sid, name, role)
    .run();
  const token = await signSession(c.env.SESSION_SECRET, { sid, pid: id, eid: ev.id, tid: null, role });
  return c.json({ token, me: { id, displayName: name, role, team: null } });
});

export default auth;
