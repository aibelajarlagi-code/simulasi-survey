// Kontrol fasilitator: fase acara dan dasbor skor. Hanya peran facilitator.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requireRole } from '../lib/access';
import { computeScores, loadScoreFacts } from '../lib/scoring';
import { PHASES, type AppEnv, type Phase } from '../lib/types';

const fac = new Hono<AppEnv>();
fac.use('*', requireRole('facilitator'));

fac.post('/phase', async (c) => {
  const { phase } = await c.req.json().catch(() => ({}));
  if (!PHASES.includes(phase as Phase)) throw new HTTPException(400, { message: 'Fase tidak dikenal.' });
  await c.env.DB.prepare('UPDATE events SET phase = ? WHERE id = ?').bind(phase, c.get('me').eventId).run();
  return c.json({ phase });
});

/** Score dashboard: per team, per person, per partner, and the award winners. */
fac.get('/scores', async (c) => {
  const { facts, weights } = await loadScoreFacts(c.env.DB, c.get('me').eventId);
  return c.json({ weights, ...computeScores(facts, weights) });
});

export default fac;
