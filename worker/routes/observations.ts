// Form observasi wawancara (SPEC 5.8). Diisi observer atau fasilitator. Keputusan 5 Nov: 15 indikator lembar
// observer (Sikap dan Probing, Ketepatan Angka), dijawab Ya / Tidak / Tidak berlaku dengan catatan per indikator.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { assertTeamAccess, requireRole, viewedTeam } from '../lib/access';
import type { AppEnv } from '../lib/types';

const observations = new Hono<AppEnv>();
observations.use('/observations/*', requireRole('observer', 'facilitator'));
observations.use('/observations', requireRole('observer', 'facilitator'));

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
function readStored(json: string) {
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
  const body = (await c.req.json().catch(() => ({}))) as {
    scores?: Record<string, unknown>;
    itemNotes?: Record<string, unknown>;
    leading?: unknown;
    neutral?: unknown;
    notes?: unknown;
  };
  const settings = await c.env.DB.prepare('SELECT settings FROM events WHERE id = ?')
    .bind(me.eventId)
    .first<{ settings: string }>();
  const ids = new Set(
    ((JSON.parse(settings!.settings) as { witness_indicators?: Indicator[] }).witness_indicators ?? []).map(
      (i) => i.id,
    ),
  );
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
  await c.env.DB.prepare(
    `INSERT INTO observations (id, interview_id, observer_id, indicator_scores, leading_questions, neutral_probes, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (interview_id, observer_id) DO UPDATE SET indicator_scores = excluded.indicator_scores,
       leading_questions = excluded.leading_questions, neutral_probes = excluded.neutral_probes, notes = excluded.notes`,
  )
    .bind(
      crypto.randomUUID(),
      iv.id,
      me.id,
      JSON.stringify(stored),
      count(body.leading),
      count(body.neutral),
      typeof body.notes === 'string' ? body.notes.slice(0, 2000) : null,
    )
    .run();
  return c.json({ saved: true });
});

export default observations;
