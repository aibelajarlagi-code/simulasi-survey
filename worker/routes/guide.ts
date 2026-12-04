// Panduan responden (Tahap 3): peserta yang memerankan persona melihat jawaban persona itu per pertanyaan.
// Kunci jawaban hanya keluar untuk persona yang diperankan pemanggil di sesi yang sedang berjalan, dan tidak
// keluar bila pemanggil masih punya wawancara yang belum dikirim atas persona yang sama (mis. jawaban kertas
// Sesi 1 yang belum diketik): melihat kuncinya dulu akan membocorkan jawaban yang sedang ia catat.
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { toQuestion, type InstrumentMeta, type QuestionRow } from '../../shared/instrument';
import { visibleQuestions, type Answers } from '../../shared/validation';
import { loadGroup, myRole, schedule, type GroupState } from '../lib/rounds';
import type { AppEnv, Challenge } from '../lib/types';

const guide = new Hono<AppEnv>();

/** Questions the persona first answers imprecisely on purpose, and the probing that gets the right answer. */
export function challengesOf(behavior: string): Record<string, Challenge> {
  return (JSON.parse(behavior) as { challenges?: Record<string, Challenge> }).challenges ?? {};
}

interface Played {
  group: GroupState;
  session: 1 | 2;
  persona: { id: string; key: string; name: string };
}

/** The persona the caller plays in the running session. */
async function played(c: Context<AppEnv>): Promise<Played> {
  const me = c.get('me');
  if (me.role !== 'enumerator' || !me.teamId)
    throw new HTTPException(403, { message: 'Panduan persona hanya untuk peserta yang memerankan responden.' });
  const group = await loadGroup(c.env.DB, me.teamId);
  if (!group.session)
    throw new HTTPException(409, { message: 'Panduan persona terbuka saat Sesi 1 atau Sesi 2 berjalan.' });
  const persona = group.members.find((m) => m.id === me.id)?.personas[group.session];
  if (!persona) throw new HTTPException(409, { message: 'Anda belum mendapat persona. Hubungi fasilitator.' });
  return { group, session: group.session, persona };
}

/** The round where the caller plays the persona this session, and its interview (if started). */
async function myRespondentSlot(c: Context<AppEnv>, p: Played) {
  const me = c.get('me');
  const slot = schedule(p.group).find((s) => s.session === p.session && s.respondent.id === me.id) ?? null;
  const iv = slot
    ? await c.env.DB.prepare('SELECT id, status, draft FROM interviews WHERE team_id = ? AND session = ? AND round = ?')
        .bind(me.teamId, slot.session, slot.round)
        .first<{ id: string; status: string; draft: string }>()
    : null;
  return { slot, iv };
}

guide.get('/guide', async (c) => {
  const me = c.get('me');
  const p = await played(c);
  const db = c.env.DB;

  // Interviews this participant conducts (or still has to type up) of the same persona must be sent first.
  const own = schedule(p.group).filter(
    (s) => s.enumerator.id === me.id && s.respondent.personas[s.session]?.id === p.persona.id,
  );
  if (own.length) {
    const sent = await db
      .prepare(
        `SELECT session, round FROM interviews WHERE team_id = ? AND enumerator_id = ? AND persona_id = ? AND status = 'submitted'`,
      )
      .bind(me.teamId, me.id, p.persona.id)
      .all<{ session: number; round: number }>();
    const pending = own.filter((s) => !sent.results.some((r) => r.session === s.session && r.round === s.round));
    // A later interview of the same persona only happens when the imported plan says so; it needs another persona.
    if (pending.some((s) => s.session > p.session))
      throw new HTTPException(409, {
        message: `Anda juga dijadwalkan mewawancarai ${p.persona.name} di Sesi 2. Minta fasilitator mengganti persona Anda.`,
      });
    if (pending.length)
      throw new HTTPException(409, {
        message: `Kirim dulu wawancara Anda atas ${p.persona.name} (Sesi ${pending[0].session}), baru panduan persona ini bisa dibuka.`,
      });
  }

  const [persona, questions] = await db.batch([
    db
      .prepare(
        `SELECT p.key, p.name, p.profile, p.channel, p.difficulty, p.behavior, p.answer_key, p.clarifications, i.title, i.meta
         FROM personas p JOIN instruments i ON i.id = p.instrument_id WHERE p.id = ?`,
      )
      .bind(p.persona.id),
    db
      .prepare(
        `SELECT q.* FROM questions q JOIN personas p ON p.instrument_id = q.instrument_id WHERE p.id = ? ORDER BY q.ord`,
      )
      .bind(p.persona.id),
  ]);
  const row = persona.results[0] as {
    key: string;
    name: string;
    profile: string | null;
    channel: string;
    difficulty: number;
    behavior: string;
    answer_key: string;
    clarifications: string;
    title: string;
    meta: string;
  };
  const meta = JSON.parse(row.meta) as InstrumentMeta;
  const key = JSON.parse(row.answer_key) as Answers;
  const notes = JSON.parse(row.clarifications) as Record<string, string>;
  const challenges = challengesOf(row.behavior);
  const rows = questions.results as (QuestionRow & { text_verbatim: string; prior_value: string })[];
  const { slot } = await myRespondentSlot(c, p);

  return c.json({
    session: p.session,
    round: p.group.round,
    myRole: myRole(p.group, me.id),
    // The round in which this participant plays the persona, and who interviews them.
    myRound: slot ? { round: slot.round, enumerator: slot.enumerator.name } : null,
    persona: {
      key: row.key,
      name: row.name,
      profile: row.profile,
      channel: row.channel,
      difficulty: row.difficulty,
      note: notes.default ?? null,
    },
    instrument: { title: row.title, period: meta.period ?? '', currentLabel: meta.current_label ?? '' },
    questions: rows.map((r) => {
      const prior = (JSON.parse(r.prior_value) as Record<string, number[]>)[row.key] ?? [];
      return {
        ...toQuestion(r),
        text: r.text_verbatim,
        answer: key[r.key] ?? null,
        prior: prior.length ? prior[prior.length - 1] : null,
        note: notes[r.key] ?? null,
        challenge: challenges[r.key] ?? null,
      };
    }),
  });
});

/**
 * Where the enumerator is in the caller's Sesi 2 interview, polled every few seconds by the respondent's screen.
 * Kept light (no answer key, few columns) for the free tier.
 */
guide.get('/guide/follow', async (c) => {
  const p = await played(c);
  const { slot, iv } = await myRespondentSlot(c, p);
  const base = {
    session: p.session,
    round: p.group.round,
    myRound: slot?.round ?? null,
    playingNow: !!slot && slot.round === p.group.round,
  };
  // Sesi 1 is noted on paper, so there is no screen to follow.
  if (p.session !== 2 || !iv || iv.status === 'draft')
    return c.json({ ...base, interview: null, currentKey: null, atSummary: false });
  let currentKey: string | null = null;
  let atSummary = iv.status === 'submitted';
  if (iv.status === 'in_progress') {
    const { results } = await c.env.DB.prepare(
      `SELECT q.key, q.label, q.answer_type, q.unit_options, q.unit_rule, q.options, q.percent_group, q.blank_allowed,
         q.validation, q.skip_logic
       FROM questions q JOIN personas p ON p.instrument_id = q.instrument_id WHERE p.id = ? ORDER BY q.ord`,
    )
      .bind(p.persona.id)
      .all<QuestionRow>();
    const draft = JSON.parse(iv.draft) as { answers?: Answers; index?: number };
    const shown = visibleQuestions(results.map(toQuestion), draft.answers ?? {});
    const index = draft.index ?? 0;
    currentKey = shown[index]?.key ?? null;
    atSummary = index >= shown.length;
  }
  return c.json({ ...base, interview: { id: iv.id, status: iv.status }, currentKey, atSummary });
});

export default guide;
