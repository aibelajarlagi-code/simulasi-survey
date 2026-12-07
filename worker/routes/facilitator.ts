// Kontrol fasilitator: fase, ronde, dan dasbor skor. Hanya peran facilitator.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requireRole } from '../lib/access';
import { maxRound } from '../lib/rounds';
import { computeScores, loadScoreFacts } from '../lib/scoring';
import { PHASES, type AppEnv, type Phase } from '../lib/types';

const fac = new Hono<AppEnv>();
fac.use('*', requireRole('facilitator'));

/** Moves the event to a phase and sets every group to a round. A new phase starts at round 1. */
fac.post('/phase', async (c) => {
  const db = c.env.DB;
  const eventId = c.get('me').eventId;
  const body = (await c.req.json().catch(() => ({}))) as { phase?: unknown; round?: unknown };
  if (!PHASES.includes(body.phase as Phase)) throw new HTTPException(400, { message: 'Fase tidak dikenal.' });
  const max = await maxRound(db, eventId);
  const round = body.round === undefined ? 1 : Number(body.round);
  if (!Number.isInteger(round) || round < 1 || round > max)
    throw new HTTPException(400, { message: `Ronde 1 sampai ${max}.` });
  await db.batch([
    db.prepare('UPDATE events SET phase = ?, round = ? WHERE id = ?').bind(body.phase, round, eventId),
    db.prepare('UPDATE teams SET round = ?, session_done = 0 WHERE event_id = ?').bind(round, eventId),
  ]);
  return c.json({ phase: body.phase, round });
});

/** Sets one group's round (when its observer cannot move on, or moved on by mistake). */
fac.post('/teams/:code/round', async (c) => {
  const db = c.env.DB;
  const eventId = c.get('me').eventId;
  const { round } = (await c.req.json().catch(() => ({}))) as { round?: unknown };
  const team = await db
    .prepare(
      'SELECT t.id, (SELECT COUNT(*) FROM participants WHERE team_id = t.id) AS n FROM teams t WHERE t.code = ? AND t.event_id = ?',
    )
    .bind(c.req.param('code').toUpperCase(), eventId)
    .first<{ id: string; n: number }>();
  if (!team) throw new HTTPException(404, { message: 'Tim tidak ditemukan.' });
  const r = Number(round);
  if (!Number.isInteger(r) || r < 1 || r > Math.max(3, team.n))
    throw new HTTPException(400, { message: `Ronde 1 sampai ${Math.max(3, team.n)}.` });
  await db.prepare('UPDATE teams SET round = ?, session_done = 0 WHERE id = ?').bind(r, team.id).run();
  return c.json({ round: r });
});

/** Score dashboard: per team, per person, per partner, and the award winners. */
fac.get('/scores', async (c) => {
  const { facts, weights } = await loadScoreFacts(c.env.DB, c.get('me').eventId);
  return c.json({ weights, ...computeScores(facts, weights) });
});

export default fac;
