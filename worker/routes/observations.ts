// Form observasi wawancara (SPEC 5.8). Diisi staf observer/fasilitator (/observations) atau peserta yang jadi observer
// di ronde itu (/observe, Tahap 4). Indikator lembar
// observer (Sikap dan Probing, Ketepatan Angka; 10 indikator sejak 6 Des), dijawab Ya / Tidak / Tidak berlaku dengan catatan per indikator.
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { assertTeamAccess, requireRole, viewedTeam } from '../lib/access';
import { loadGroup, schedule, slotInterview, type GroupState, type Slot } from '../lib/rounds';
import { observationShare } from '../lib/scoring';
import type { AppEnv } from '../lib/types';

const observations = new Hono<AppEnv>();
observations.use('/observations/*', requireRole('observer', 'facilitator'));
observations.use('/observations', requireRole('observer', 'facilitator'));
observations.use('/observe/*', requireRole('enumerator'));
observations.use('/observe', requireRole('enumerator'));
observations.use('/round/next', requireRole('enumerator'));
observations.use('/round/finish', requireRole('enumerator'));

interface Indicator {
  id: string;
  text: string;
  group?: string;
}

export const MARKS = ['ya', 'tidak', 'na'] as const;
export type Mark = (typeof MARKS)[number];

/** Stored per indicator in observations.indicator_scores. Older rows hold a 1-4 number instead. */
interface Stored {
  v: Mark | null;
  note?: string;
}

/** Splits the stored JSON into the marks and notes the form edits; 1-4 numbers from before 5 Nov are dropped. */
export function readStored(json: string) {
  const scores: Record<string, Mark> = {};
  const itemNotes: Record<string, string> = {};
  for (const [k, raw] of Object.entries(JSON.parse(json) as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object') continue;
    const { v, note } = raw as Stored;
    if (v && (MARKS as readonly string[]).includes(v)) scores[k] = v;
    if (note) itemNotes[k] = note;
  }
  return { scores, itemNotes };
}

async function indicatorsOf(db: D1Database, eventId: string): Promise<Indicator[]> {
  const row = await db.prepare('SELECT settings FROM events WHERE id = ?').bind(eventId).first<{ settings: string }>();
  return (JSON.parse(row!.settings) as { witness_indicators?: Indicator[] }).witness_indicators ?? [];
}

/** Validates a form body against the event's indicators and saves it as this observer's sheet. */
async function saveSheet(db: D1Database, interviewId: string, observerId: string, ids: Set<string>, raw: unknown) {
  const body = (raw ?? {}) as {
    scores?: Record<string, unknown>;
    itemNotes?: Record<string, unknown>;
    leading?: unknown;
    neutral?: unknown;
    notes?: unknown;
  };
  const stored: Record<string, Stored> = {};
  for (const k of new Set([...Object.keys(body.scores ?? {}), ...Object.keys(body.itemNotes ?? {})])) {
    if (!ids.has(k)) throw new HTTPException(400, { message: 'Indikator tidak dikenal.' });
    const v = body.scores?.[k] ?? null;
    if (v != null && !(MARKS as readonly unknown[]).includes(v))
      throw new HTTPException(400, { message: 'Jawaban indikator: Ya, Tidak, atau Tidak berlaku.' });
    const note = typeof body.itemNotes?.[k] === 'string' ? (body.itemNotes[k] as string).trim().slice(0, 500) : '';
    if (v == null && !note) continue;
    stored[k] = note ? { v: v as Mark | null, note } : { v: v as Mark | null };
  }
  const count = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(v as number, 99) : 0);
  await db
    .prepare(
      `INSERT INTO observations (id, interview_id, observer_id, indicator_scores, leading_questions, neutral_probes, notes, share)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (interview_id, observer_id) DO UPDATE SET indicator_scores = excluded.indicator_scores,
         leading_questions = excluded.leading_questions, neutral_probes = excluded.neutral_probes, notes = excluded.notes,
         share = excluded.share`,
    )
    .bind(
      crypto.randomUUID(),
      interviewId,
      observerId,
      JSON.stringify(stored),
      count(body.leading),
      count(body.neutral),
      typeof body.notes === 'string' ? body.notes.slice(0, 2000) : null,
      // Stored for the score dashboard (see loadScoreFacts).
      observationShare(JSON.stringify(stored)),
    )
    .run();
}

observations.get('/observations', async (c) => {
  const me = c.get('me');
  const teamId = await viewedTeam(c);
  const db = c.env.DB;
  const [settings, ivs, mine] = await db.batch([
    db.prepare('SELECT settings FROM events WHERE id = ?').bind(me.eventId),
    db
      .prepare(
        `SELECT i.id, i.status, i.channel, p.name AS persona, u.display_name AS enumerator FROM interviews i
         JOIN personas p ON p.id = i.persona_id LEFT JOIN participants u ON u.id = i.enumerator_id
         WHERE i.team_id = ? AND i.status IN ('in_progress', 'submitted') ORDER BY p.key`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT o.interview_id, o.indicator_scores, o.leading_questions, o.neutral_probes, o.notes FROM observations o
         JOIN interviews i ON i.id = o.interview_id WHERE i.team_id = ? AND o.observer_id = ?`,
      )
      .bind(teamId, me.id),
  ]);
  const indicators =
    (JSON.parse((settings.results[0] as { settings: string }).settings) as { witness_indicators?: Indicator[] })
      .witness_indicators ?? [];
  const byInterview = new Map(
    (
      mine.results as {
        interview_id: string;
        indicator_scores: string;
        leading_questions: number;
        neutral_probes: number;
        notes: string | null;
      }[]
    ).map((o) => [
      o.interview_id,
      {
        ...readStored(o.indicator_scores),
        leading: o.leading_questions,
        neutral: o.neutral_probes,
        notes: o.notes ?? '',
      },
    ]),
  );
  return c.json({
    indicators,
    interviews: (
      ivs.results as { id: string; status: string; channel: string; persona: string; enumerator: string }[]
    ).map((i) => ({
      ...i,
      observation: byInterview.get(i.id) ?? null,
    })),
  });
});

observations.put('/observations/:interviewId', async (c) => {
  const me = c.get('me');
  const iv = await c.env.DB.prepare('SELECT id, team_id FROM interviews WHERE id = ?')
    .bind(c.req.param('interviewId'))
    .first<{
      id: string;
      team_id: string;
    }>();
  if (!iv) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  await assertTeamAccess(c, iv.team_id);
  const indicators = await indicatorsOf(c.env.DB, me.eventId);
  await saveSheet(c.env.DB, iv.id, me.id, new Set(indicators.map((i) => i.id)), await c.req.json().catch(() => ({})));
  return c.json({ saved: true });
});

/**
 * Rounds in which the caller observes and which have begun: earlier sessions, and this session up to the current round.
 * Sheets stay editable while a simulation session runs, so notes can be finished after the round.
 */
function observedSlots(g: GroupState, me: string): Slot[] {
  if (!g.session) return [];
  return schedule(g).filter(
    (s) =>
      s.observers.some((o) => o.id === me) &&
      (s.session < g.session! || (s.session === g.session && s.round <= g.round)),
  );
}

async function peerGroup(c: Context<AppEnv>) {
  const me = c.get('me');
  if (!me.teamId) throw new HTTPException(403, { message: 'Peran Anda tidak memiliki akses ke fitur ini.' });
  const group = await loadGroup(c.env.DB, me.teamId);
  if (!group.session)
    throw new HTTPException(409, { message: 'Form observasi terbuka saat Sesi 1 atau Sesi 2 berjalan.' });
  return group;
}

observations.get('/observe', async (c) => {
  const me = c.get('me');
  const group = await peerGroup(c);
  const db = c.env.DB;
  const [indicators, ivs] = await Promise.all([
    indicatorsOf(db, me.eventId),
    db
      .prepare(
        `SELECT i.session, i.round, i.status, o.indicator_scores, o.leading_questions, o.neutral_probes, o.notes
         FROM interviews i LEFT JOIN observations o ON o.interview_id = i.id AND o.observer_id = ? WHERE i.team_id = ?`,
      )
      .bind(me.id, me.teamId)
      .all<{
        session: number;
        round: number;
        status: string;
        indicator_scores: string | null;
        leading_questions: number | null;
        neutral_probes: number | null;
        notes: string | null;
      }>(),
  ]);
  return c.json({
    session: group.session,
    round: group.round,
    rounds: group.members.length,
    indicators,
    slots: observedSlots(group, me.id).map((s) => {
      const iv = ivs.results.find((r) => r.session === s.session && r.round === s.round);
      return {
        session: s.session,
        round: s.round,
        current: s.session === group.session && s.round === group.round,
        enumerator: s.enumerator.name,
        respondent: s.respondent.name,
        persona: s.respondent.personas[s.session]?.name ?? null,
        // 'draft' rows exist only because a sheet was saved: the interview itself has not started.
        status: !iv || iv.status === 'draft' ? 'not_started' : iv.status,
        observation:
          iv && iv.indicator_scores != null
            ? {
                ...readStored(iv.indicator_scores),
                leading: iv.leading_questions ?? 0,
                neutral: iv.neutral_probes ?? 0,
                notes: iv.notes ?? '',
              }
            : null,
      };
    }),
  });
});

/**
 * An observer of the current round moves their group on once their own sheet is saved. Only from the round shown
 * on their screen (`from`), so two observers tapping at once move the group one round, not two.
 */
observations.post('/round/next', async (c) => {
  const me = c.get('me');
  const group = await peerGroup(c);
  const db = c.env.DB;
  const { from } = (await c.req.json().catch(() => ({}))) as { from?: unknown };
  const slot = schedule(group).find((s) => s.session === group.session && s.round === group.round);
  if (!slot?.observers.some((o) => o.id === me.id))
    throw new HTTPException(403, { message: 'Hanya observer ronde ini yang bisa melanjutkan ke ronde berikutnya.' });
  if (group.round >= group.members.length)
    throw new HTTPException(409, { message: 'Ini ronde terakhir. Tunggu fasilitator membuka tahap berikutnya.' });
  const saved = await db
    .prepare(
      `SELECT 1 FROM observations o JOIN interviews i ON i.id = o.interview_id
       WHERE i.team_id = ? AND i.session = ? AND i.round = ? AND o.observer_id = ?`,
    )
    .bind(me.teamId, slot.session, slot.round, me.id)
    .first();
  if (!saved) throw new HTTPException(409, { message: 'Simpan form observasi ronde ini dulu.' });
  const res = await db
    .prepare('UPDATE teams SET round = round + 1 WHERE id = ? AND round = ?')
    .bind(me.teamId, Number(from ?? group.round))
    .run();
  if (res.meta.changes)
    await db
      .prepare('INSERT INTO activity (id, team_id, actor_id, text) VALUES (?, ?, ?, ?)')
      .bind(crypto.randomUUID(), me.teamId, me.id, `melanjutkan ke ronde ${group.round + 1}`)
      .run();
  return c.json({ round: res.meta.changes ? group.round + 1 : group.round });
});

/**
 * In the last round of session 1 (paper) the observer, once their own sheet is saved, marks all rounds finished.
 * That opens typing the paper answers into the app for the group.
 */
observations.post('/round/finish', async (c) => {
  const me = c.get('me');
  const group = await peerGroup(c);
  const db = c.env.DB;
  const slot = schedule(group).find((s) => s.session === group.session && s.round === group.round);
  if (group.session !== 1 || group.round < group.members.length)
    throw new HTTPException(409, { message: 'Hanya bisa ditandai selesai di ronde terakhir Sesi 1.' });
  if (!slot?.observers.some((o) => o.id === me.id))
    throw new HTTPException(403, { message: 'Hanya observer ronde ini yang bisa menandai Sesi 1 selesai.' });
  const saved = await db
    .prepare(
      `SELECT 1 FROM observations o JOIN interviews i ON i.id = o.interview_id
       WHERE i.team_id = ? AND i.session = 1 AND i.round = ? AND o.observer_id = ?`,
    )
    .bind(me.teamId, slot.round, me.id)
    .first();
  if (!saved) throw new HTTPException(409, { message: 'Simpan form observasi ronde ini dulu.' });
  const res = await db
    .prepare('UPDATE teams SET session_done = 1 WHERE id = ? AND session_done = 0')
    .bind(me.teamId)
    .run();
  if (res.meta.changes)
    await db
      .prepare('INSERT INTO activity (id, team_id, actor_id, text) VALUES (?, ?, ?, ?)')
      .bind(crypto.randomUUID(), me.teamId, me.id, 'menandai semua ronde Sesi 1 selesai; input ke aplikasi dibuka')
      .run();
  return c.json({ done: true });
});

observations.put('/observe/:session/:round', async (c) => {
  const me = c.get('me');
  const group = await peerGroup(c);
  const session = Number(c.req.param('session'));
  const round = Number(c.req.param('round'));
  const slot = observedSlots(group, me.id).find((s) => s.session === session && s.round === round);
  if (!slot) throw new HTTPException(403, { message: 'Anda bukan observer di ronde ini.' });
  if (!slot.respondent.personas[slot.session])
    throw new HTTPException(409, { message: 'Responden belum mendapat persona. Hubungi fasilitator.' });
  const indicators = await indicatorsOf(c.env.DB, me.eventId);
  const body = await c.req.json().catch(() => ({}));
  const iv = await slotInterview(c.env.DB, me.teamId!, slot);
  await saveSheet(c.env.DB, iv.id, me.id, new Set(indicators.map((i) => i.id)), body);
  return c.json({ saved: true });
});

export default observations;
