// Kontrol fasilitator: fase, ronde, dan dasbor skor. Hanya peran facilitator.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requireRole } from '../lib/access';
import { maxRound } from '../lib/rounds';
import { computeScores, loadScoreFacts } from '../lib/scoring';
import { PHASES, type AppEnv, type Phase } from '../lib/types';

const fac = new Hono<AppEnv>();
fac.use('*', requireRole('facilitator'));

/** Moves the event to a phase and round. A new phase starts at round 1. */
fac.post('/phase', async (c) => {
  const db = c.env.DB;
  const eventId = c.get('me').eventId;
  const body = (await c.req.json().catch(() => ({}))) as { phase?: unknown; round?: unknown };
  if (!PHASES.includes(body.phase as Phase)) throw new HTTPException(400, { message: 'Fase tidak dikenal.' });
  const max = await maxRound(db, eventId);
  const round = body.round === undefined ? 1 : Number(body.round);
  if (!Number.isInteger(round) || round < 1 || round > max)
    throw new HTTPException(400, { message: `Ronde 1 sampai ${max}.` });
  await db.prepare('UPDATE events SET phase = ?, round = ? WHERE id = ?').bind(body.phase, round, eventId).run();
  return c.json({ phase: body.phase, round });
});

/** Score dashboard: per team, per person, per partner, and the award winners. */
fac.get('/scores', async (c) => {
  const { facts, weights } = await loadScoreFacts(c.env.DB, c.get('me').eventId);
  return c.json({ weights, ...computeScores(facts, weights) });
});

export default fac;
