// Kontrol fasilitator (SPEC 5.8). Hanya peran facilitator.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requireRole } from '../lib/access';
import { compareModes, computeScores, loadScoreFacts } from '../lib/scoring';
import { PHASES, type AppEnv, type Phase } from '../lib/types';

const fac = new Hono<AppEnv>();
fac.use('*', requireRole('facilitator'));

fac.post('/phase', async (c) => {
  const { phase } = await c.req.json().catch(() => ({}));
  if (!PHASES.includes(phase as Phase)) throw new HTTPException(400, { message: 'Fase tidak dikenal.' });
  await c.env.DB.prepare('UPDATE events SET phase = ? WHERE id = ?').bind(phase, c.get('me').eventId).run();
  return c.json({ phase });
});

/** Opens one team's audit by hand (team stuck or out of time); it also opens by itself when the data is final. */
fac.post('/teams/:code/audit', async (c) => {
  const me = c.get('me');
  const res = await c.env.DB.prepare(
    `UPDATE teams SET audit_opened_at = COALESCE(audit_opened_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
     WHERE code = ? AND event_id = ?`,
  )
    .bind(c.req.param('code').toUpperCase(), me.eventId)
    .run();
  if (!res.meta.changes) throw new HTTPException(404, { message: 'Tim tidak ditemukan.' });
  return c.json({ auditOpen: true });
});

fac.post('/teams/:code/reveal', async (c) => {
  const me = c.get('me');
  const team = await c.env.DB.prepare('SELECT audit_opened_at FROM teams WHERE code = ? AND event_id = ?')
    .bind(c.req.param('code').toUpperCase(), me.eventId)
    .first<{ audit_opened_at: string | null }>();
  if (!team) throw new HTTPException(404, { message: 'Tim tidak ditemukan.' });
  if (!team.audit_opened_at)
    throw new HTTPException(409, { message: 'Ungkap hanya bisa dilakukan setelah audit tim ini terbuka.' });
  const res = await c.env.DB.prepare(
    // Ungkap also locks the findings if the team has not sent them yet (SPEC 5.7).
    `UPDATE teams SET revealed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
     findings_submitted_at = COALESCE(findings_submitted_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
     WHERE code = ? AND event_id = ?`,
  )
    .bind(c.req.param('code').toUpperCase(), me.eventId)
    .run();
  if (!res.meta.changes) throw new HTTPException(404, { message: 'Tim tidak ditemukan.' });
  await c.env.DB.prepare(
    "UPDATE injection_rules SET status = 'revealed' WHERE status = 'fired' AND team_id = (SELECT id FROM teams WHERE code = ? AND event_id = ?)",
  )
    .bind(c.req.param('code').toUpperCase(), me.eventId)
    .run();
  return c.json({ revealed: true });
});

/** Inject cards and, per card, which teams received it and how they decided. */
fac.get('/cards', async (c) => {
  const me = c.get('me');
  const db = c.env.DB;
  const [cards, sent] = await db.batch([
    db
      .prepare('SELECT id, key, title, body, choices FROM inject_cards WHERE event_id = ? ORDER BY key')
      .bind(me.eventId),
    db
      .prepare(
        `SELECT d.id, d.card_id, d.decision_choice, d.decision_note, d.rating, t.code, t.name FROM inject_dispatches d
         JOIN teams t ON t.id = d.team_id WHERE t.event_id = ? ORDER BY CAST(SUBSTR(t.name, 5) AS INTEGER)`,
      )
      .bind(me.eventId),
  ]);
  const dispatches = sent.results as {
    id: string;
    card_id: string;
    decision_choice: number | null;
    decision_note: string | null;
    rating: number | null;
    code: string;
    name: string;
  }[];
  return c.json({
    cards: (cards.results as { id: string; key: string; title: string; body: string; choices: string }[]).map((k) => ({
      ...k,
      choices: JSON.parse(k.choices),
      dispatches: dispatches.filter((d) => d.card_id === k.id),
    })),
  });
});

/** Sends a card to some teams or, with teams: "all", to every team at once (SPEC 5.8). */
fac.post('/cards/:key/send', async (c) => {
  const me = c.get('me');
  const db = c.env.DB;
  const card = await db
    .prepare('SELECT id, title FROM inject_cards WHERE event_id = ? AND key = ?')
    .bind(me.eventId, c.req.param('key'))
    .first<{ id: string; title: string }>();
  if (!card) throw new HTTPException(404, { message: 'Kartu tidak ditemukan.' });
  const { teams } = (await c.req.json().catch(() => ({}))) as { teams?: unknown };
  const { results } = await db
    .prepare('SELECT id, code FROM teams WHERE event_id = ?')
    .bind(me.eventId)
    .all<{ id: string; code: string }>();
  const targets =
    teams === 'all'
      ? results
      : Array.isArray(teams)
        ? results.filter((t) => teams.map((x) => String(x).toUpperCase()).includes(t.code))
        : [];
  if (!targets.length) throw new HTTPException(400, { message: 'Pilih tim tujuan.' });
  const already = new Set(
    (
      await db
        .prepare('SELECT team_id FROM inject_dispatches WHERE card_id = ?')
        .bind(card.id)
        .all<{ team_id: string }>()
    ).results.map((r) => r.team_id),
  );
  const fresh = targets.filter((t) => !already.has(t.id));
  if (fresh.length) {
    await db.batch(
      fresh.flatMap((t) => [
        db
          .prepare(
            "INSERT INTO inject_dispatches (id, card_id, team_id, sent_at) VALUES (?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))",
          )
          .bind(crypto.randomUUID(), card.id, t.id),
        db
          .prepare('INSERT INTO activity (id, team_id, actor_id, text) VALUES (?, ?, NULL, ?)')
          .bind(crypto.randomUUID(), t.id, `Kartu inject diterima: ${card.title}`),
      ]),
    );
  }
  return c.json({ sent: fresh.length, skipped: targets.length - fresh.length });
});

/** Rates a team's decision 1-4 (SPEC 5.6). */
fac.put('/dispatches/:id/rating', async (c) => {
  const { rating } = (await c.req.json().catch(() => ({}))) as { rating?: unknown };
  if (!Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 4) {
    throw new HTTPException(400, { message: 'Nilai 1 sampai 4.' });
  }
  const d = await c.env.DB.prepare(
    'SELECT d.id, d.decision_choice FROM inject_dispatches d JOIN teams t ON t.id = d.team_id WHERE d.id = ? AND t.event_id = ?',
  )
    .bind(c.req.param('id'), c.get('me').eventId)
    .first<{ id: string; decision_choice: number | null }>();
  if (!d) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  if (d.decision_choice == null) throw new HTTPException(409, { message: 'Tim belum memutuskan.' });
  await c.env.DB.prepare('UPDATE inject_dispatches SET rating = ? WHERE id = ?').bind(rating, d.id).run();
  return c.json({ rating });
});

/** Rates a team's improvement commitment for one role 1-4 (SPEC 7 "Komitmen"). */
fac.put('/commitments/:id/rating', async (c) => {
  const { rating } = (await c.req.json().catch(() => ({}))) as { rating?: unknown };
  if (!Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 4) {
    throw new HTTPException(400, { message: 'Nilai 1 sampai 4.' });
  }
  const res = await c.env.DB.prepare(
    'UPDATE commitments SET rating = ? WHERE id = ? AND team_id IN (SELECT id FROM teams WHERE event_id = ?)',
  )
    .bind(rating, c.req.param('id'), c.get('me').eventId)
    .run();
  if (!res.meta.changes) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  return c.json({ rating });
});

/** Score dashboard: per team, per person by role, per partner, and the award winners (SPEC 7). */
fac.get('/scores', async (c) => {
  const { facts, weights } = await loadScoreFacts(c.env.DB, c.get('me').eventId);
  const rows = facts.interviews ?? [];
  return c.json({
    weights,
    ...computeScores(facts, weights),
    // Paper vs app (keputusan 4 Nov): all teams, then per team.
    modes: {
      all: compareModes(rows),
      teams: facts.teams.map((t) => ({ code: t.code, modes: compareModes(rows.filter((r) => r.teamId === t.id)) })),
    },
  });
});

export default fac;
