// Keputusan lapangan (SPEC 5.6): kartu inject yang diterima tim; supervisor memilih keputusan dan alasannya.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { assertTeamAccess, viewedTeam } from '../lib/access';
import { assertStageOpen } from '../lib/stages';
import type { AppEnv } from '../lib/types';
import { activity } from './interviews';

const decisions = new Hono<AppEnv>();

decisions.get('/decisions', async (c) => {
  const teamId = await viewedTeam(c);
  const { results } = await c.env.DB.prepare(
    `SELECT d.id, d.sent_at, d.decision_choice, d.decision_note, d.rating, k.key, k.title, k.body, k.choices, u.display_name AS decided_by
     FROM inject_dispatches d JOIN inject_cards k ON k.id = d.card_id LEFT JOIN participants u ON u.id = d.decision_by
     WHERE d.team_id = ? ORDER BY d.sent_at DESC`,
  )
    .bind(teamId)
    .all<{ choices: string }>();
  return c.json({ decisions: results.map((d) => ({ ...d, choices: JSON.parse(d.choices) })) });
});

decisions.put('/decisions/:id', async (c) => {
  const me = c.get('me');
  if (me.role !== 'pm_supervisor') throw new HTTPException(403, { message: 'Keputusan diambil supervisor.' });
  const d = await c.env.DB.prepare(
    'SELECT d.id, d.team_id, d.decision_choice, k.choices, k.title FROM inject_dispatches d JOIN inject_cards k ON k.id = d.card_id WHERE d.id = ?',
  )
    .bind(c.req.param('id'))
    .first<{ id: string; team_id: string; decision_choice: number | null; choices: string; title: string }>();
  if (!d) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  await assertTeamAccess(c, d.team_id);
  await assertStageOpen(c.env.DB, d.team_id, 'keputusan');
  if (d.decision_choice != null) throw new HTTPException(409, { message: 'Keputusan untuk kartu ini sudah dikirim.' });
  const body = (await c.req.json().catch(() => ({}))) as { choice?: unknown; note?: unknown };
  const choices = JSON.parse(d.choices) as string[];
  if (!Number.isInteger(body.choice) || (body.choice as number) < 0 || (body.choice as number) >= choices.length) {
    throw new HTTPException(400, { message: 'Pilih salah satu keputusan.' });
  }
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) : '';
  if (!note) throw new HTTPException(400, { message: 'Tulis alasan keputusan.' });
  await c.env.DB.batch([
    c.env.DB.prepare(
      'UPDATE inject_dispatches SET decision_by = ?, decision_choice = ?, decision_note = ? WHERE id = ?',
    ).bind(me.id, body.choice, note, d.id),
    activity(c, d.team_id, `memutuskan kartu "${d.title}"`),
  ]);
  return c.json({ decided: true });
});

export default decisions;
