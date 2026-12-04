// Beranda peserta dan daftar tim untuk staf.
import { Hono } from 'hono';
import { requireRole, viewedTeam } from '../lib/access';
import { interviewsOpen } from '../lib/stages';
import type { AppEnv, Phase } from '../lib/types';

const home = new Hono<AppEnv>();

home.get('/home', async (c) => {
  const me = c.get('me');
  const db = c.env.DB;
  const teamId = await viewedTeam(c);

  const [team, members, ivs, activity] = await db.batch([
    db
      .prepare(
        `SELECT t.code, t.name, e.name AS event_name, e.phase, c.name AS cluster, i.title AS instrument, i.meta
         FROM teams t JOIN events e ON e.id = t.event_id JOIN clusters c ON c.id = t.cluster_id
         LEFT JOIN instruments i ON i.id = t.instrument_id WHERE t.id = ?`,
      )
      .bind(teamId),
    db
      .prepare('SELECT id, display_name, partner_name, role FROM participants WHERE team_id = ? ORDER BY id')
      .bind(teamId),
    db.prepare('SELECT status, COUNT(*) AS n FROM interviews WHERE team_id = ? GROUP BY status').bind(teamId),
    db
      .prepare(
        `SELECT a.created_at, a.text, p.display_name AS actor FROM activity a LEFT JOIN participants p ON p.id = a.actor_id
         WHERE a.team_id = ? ORDER BY a.created_at DESC LIMIT 10`,
      )
      .bind(teamId),
  ]);

  const t = team.results[0] as {
    code: string;
    name: string;
    event_name: string;
    phase: Phase;
    cluster: string;
    instrument: string | null;
    meta: string | null;
  };
  const counts = Object.fromEntries((ivs.results as { status: string; n: number }[]).map((r) => [r.status, r.n]));
  const meta = t.meta ? (JSON.parse(t.meta) as { period?: string }) : {};

  return c.json({
    event: { name: t.event_name, phase: t.phase },
    team: { code: t.code, name: t.name, cluster: t.cluster, instrument: t.instrument, period: meta.period ?? null },
    members: (members.results as { id: string; display_name: string; partner_name: string | null; role: string }[]).map(
      (m) => ({
        id: m.id,
        displayName: m.display_name,
        partnerName: m.partner_name,
        role: m.role,
        isMe: m.id === me.id,
      }),
    ),
    interviews: {
      open: interviewsOpen(t.phase),
      inProgress: counts.in_progress ?? 0,
      submitted: counts.submitted ?? 0,
    },
    activity: (activity.results as { created_at: string; text: string; actor: string | null }[]).map((a) => ({
      at: a.created_at,
      actor: a.actor,
      text: a.text,
    })),
  });
});

home.get('/teams', requireRole('facilitator', 'observer'), async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT t.code, t.name, c.name AS cluster, i.title AS instrument FROM teams t
     JOIN clusters c ON c.id = t.cluster_id LEFT JOIN instruments i ON i.id = t.instrument_id
     WHERE t.event_id = ? ORDER BY CAST(SUBSTR(t.name, 5) AS INTEGER)`,
  )
    .bind(c.get('me').eventId)
    .all();
  return c.json({ teams: results });
});

/** Ends the session on this device. */
home.post('/logout', async (c) => {
  await c.env.DB.prepare('UPDATE participants SET auth_uid = NULL WHERE id = ?').bind(c.get('me').id).run();
  return c.json({ ok: true });
});

export default home;
