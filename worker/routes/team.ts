// Data peserta dan timnya. Semua kueri dibatasi lewat lib/access.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { assertTeamAccess, isStaff } from '../lib/access';
import type { AppEnv } from '../lib/types';

const team = new Hono<AppEnv>();

team.get('/me', async (c) => {
  const me = c.get('me');
  const ev = await c.env.DB.prepare('SELECT name, event_date, phase FROM events WHERE id = ?').bind(me.eventId).first();
  return c.json({ me, event: ev });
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
    `SELECT t.id, t.code, t.name, c.key AS cluster_key, c.name AS cluster, i.survey_key, i.title AS instrument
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

export default team;
