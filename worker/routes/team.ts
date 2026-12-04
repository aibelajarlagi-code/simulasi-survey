// Data tim untuk peserta yang sudah masuk. Semua kueri dibatasi lewat lib/access.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { assertTeamAccess, injectionsVisible, isStaff } from '../lib/access';
import { signSession, type Role } from '../lib/session';
import type { AppEnv } from '../lib/types';
import { toPublicVersion, type VersionRow } from '../lib/versions';

const team = new Hono<AppEnv>();

/**
 * Other accounts of the same person (keputusan 4 Nov): a participant listed twice in the roster, with the same
 * name and partner, holds two roles or two teams and switches between them on one device.
 */
function alternates(db: D1Database, me: { id: string; eventId: string }) {
  return db
    .prepare(
      `SELECT o.id, o.role, t.code, t.name, i.title AS survey FROM participants p
       JOIN participants o ON o.event_id = p.event_id AND o.id != p.id AND o.team_id IS NOT NULL
         AND lower(o.display_name) = lower(p.display_name) AND lower(COALESCE(o.partner_name, '')) = lower(COALESCE(p.partner_name, ''))
       JOIN teams t ON t.id = o.team_id LEFT JOIN instruments i ON i.id = t.instrument_id
       WHERE p.id = ? AND p.event_id = ? AND p.team_id IS NOT NULL ORDER BY t.name, o.role`,
    )
    .bind(me.id, me.eventId)
    .all<{ id: string; role: Role; code: string; name: string; survey: string | null }>();
}

team.get('/me', async (c) => {
  const me = c.get('me');
  const [ev, alt] = await Promise.all([
    c.env.DB.prepare('SELECT name, event_date, phase FROM events WHERE id = ?').bind(me.eventId).first(),
    alternates(c.env.DB, me),
  ]);
  return c.json({
    me,
    event: ev,
    alternates: alt.results.map((a) => ({
      id: a.id,
      role: a.role,
      team: { code: a.code, name: a.name, survey: a.survey },
    })),
  });
});

/** Switches this device to another account of the same person (see alternates). */
team.post('/switch', async (c) => {
  const me = c.get('me');
  const { participantId } = (await c.req.json().catch(() => ({}))) as { participantId?: unknown };
  const target = (await alternates(c.env.DB, me)).results.find((a) => a.id === participantId);
  if (!target) throw new HTTPException(403, { message: 'Akun ini bukan milik Anda.' });
  const row = (await c.env.DB.prepare('SELECT team_id FROM participants WHERE id = ?')
    .bind(target.id)
    .first<{ team_id: string }>())!;
  const sid = crypto.randomUUID();
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE participants SET auth_uid = ? WHERE id = ?').bind(sid, target.id),
    c.env.DB.prepare('INSERT INTO activity (id, team_id, actor_id, text) VALUES (?, ?, ?, ?)').bind(
      crypto.randomUUID(),
      row.team_id,
      target.id,
      'beralih ke peran ini',
    ),
  ]);
  const token = await signSession(c.env.SESSION_SECRET, {
    sid,
    pid: target.id,
    eid: me.eventId,
    tid: row.team_id,
    role: target.role,
  });
  return c.json({ token });
});

/** Own team for participants; staff pass ?code=<team code>. */
team.get('/team', async (c) => {
  const me = c.get('me');
  const code = c.req.query('code');
  const row =
    code && isStaff(me)
      ? await c.env.DB.prepare('SELECT id FROM teams WHERE code = ? AND event_id = ?')
          .bind(code.toUpperCase(), me.eventId)
          .first<{ id: string }>()
      : me.teamId
        ? { id: me.teamId }
        : null;
  if (!row) throw new HTTPException(404, { message: 'Tim tidak ditemukan.' });
  await assertTeamAccess(c, row.id);
  const t = await c.env.DB.prepare(
    `SELECT t.id, t.code, t.name, t.revealed_at, c.key AS cluster_key, c.name AS cluster, i.survey_key, i.title AS instrument
     FROM teams t JOIN clusters c ON c.id = t.cluster_id LEFT JOIN instruments i ON i.id = t.instrument_id WHERE t.id = ?`,
  )
    .bind(row.id)
    .first();
  const { results: members } = await c.env.DB.prepare(
    'SELECT id, display_name, partner_name, role FROM participants WHERE team_id = ? ORDER BY id',
  )
    .bind(row.id)
    .all();
  return c.json({ team: t, members });
});

team.get('/interviews/:id/records', async (c) => {
  const iv = await c.env.DB.prepare('SELECT id, team_id FROM interviews WHERE id = ?')
    .bind(c.req.param('id'))
    .first<{ id: string; team_id: string }>();
  if (!iv) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  await assertTeamAccess(c, iv.team_id);
  const revealed = await injectionsVisible(c, iv.team_id);
  const { results: records } = await c.env.DB.prepare(
    `SELECT r.id, r.question_id, r.state, r.current_version_id, q.key AS question_key, q.label
     FROM records r JOIN questions q ON q.id = r.question_id WHERE r.interview_id = ? ORDER BY q.ord`,
  )
    .bind(iv.id)
    .all();
  const { results: versions } = await c.env.DB.prepare(
    `SELECT v.*, h.role AS handoff_actor_role FROM record_versions v
     JOIN records r ON r.id = v.record_id LEFT JOIN participants h ON h.id = v.handoff_actor_id
     WHERE r.interview_id = ? ORDER BY v.record_id, v.version_no`,
  )
    .bind(iv.id)
    .all<VersionRow>();
  return c.json({
    revealed,
    records: records.map((r) => ({
      ...r,
      versions: versions.filter((v) => v.record_id === r.id).map((v) => toPublicVersion(v, revealed)),
    })),
  });
});

/** Injection answer key: facilitator always; a team only after Ungkap, and only its own fired rules. */
team.get('/injection-rules', async (c) => {
  const me = c.get('me');
  if (me.role === 'facilitator') {
    const { results } = await c.env.DB.prepare('SELECT * FROM injection_rules WHERE event_id = ? ORDER BY id')
      .bind(me.eventId)
      .all();
    return c.json({ rules: results });
  }
  if (!me.teamId || !(await injectionsVisible(c, me.teamId))) {
    throw new HTTPException(403, { message: 'Daftar injeksi baru terbuka setelah fasilitator menekan Ungkap.' });
  }
  const { results } = await c.env.DB.prepare(
    "SELECT id, trigger, mutation, target, status, fired_record_id, fired_at FROM injection_rules WHERE team_id = ? AND status IN ('fired', 'revealed')",
  )
    .bind(me.teamId)
    .all();
  return c.json({ rules: results });
});

export default team;
