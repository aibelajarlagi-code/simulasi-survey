// Wawancara dan pencatatan (SPEC 5.3). Draf disimpan otomatis; saat dikirim, server memvalidasi ulang
// dengan mesin yang sama dengan perangkat lalu membuat record + record_versions bertipe `entry`.
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { buildContext, toQuestion, type InstrumentMeta, type QuestionRow } from '../../shared/instrument';
import {
  checkAll,
  isEmpty,
  needsReason,
  normalize,
  problems,
  type Answer,
  type Answers,
  isShown,
} from '../../shared/validation';
import { assertTeamAccess, viewedTeam } from '../lib/access';
import { tally } from '../lib/scoring';
import { loadGroup, paperInputOpen, schedule, slotOf } from '../lib/rounds';
import { assertInterviewsOpen, interviewsOpen } from '../lib/stages';
import type { AppEnv, Phase } from '../lib/types';

const interviews = new Hono<AppEnv>();

export const QUALITY_FLAGS = ['sinyal_buruk', 'terburu_buru', 'istilah_disalahpahami', 'menolak_sebagian'] as const;
const MAX_PHOTO_BYTES = 400_000;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface Draft {
  answers?: Answers;
  flags?: string[];
  evidence?: boolean;
  evidenceNote?: string;
  index?: number;
}

export interface InterviewRow {
  id: string;
  team_id: string;
  enumerator_id: string | null;
  persona_id: string;
  session: number;
  round: number;
  respondent_id: string | null;
  channel: string;
  status: string;
  quality_flags: string;
  started_at: string | null;
  submitted_at: string | null;
  draft: string;
}

export const activity = (c: Context<AppEnv>, teamId: string, text: string) =>
  c.env.DB.prepare('INSERT INTO activity (id, team_id, actor_id, text) VALUES (?, ?, ?, ?)').bind(
    crypto.randomUUID(),
    teamId,
    c.get('me').id,
    text,
  );

export async function phaseOf(c: Context<AppEnv>): Promise<Phase> {
  const ev = await c.env.DB.prepare('SELECT phase FROM events WHERE id = ?')
    .bind(c.get('me').eventId)
    .first<{ phase: Phase }>();
  return ev!.phase;
}

export async function loadInterview(c: Context<AppEnv>, id: string): Promise<InterviewRow> {
  const iv = await c.env.DB.prepare('SELECT * FROM interviews WHERE id = ?').bind(id).first<InterviewRow>();
  if (!iv) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  await assertTeamAccess(c, iv.team_id);
  return iv;
}

const PAPER_LOCKED =
  'Sesi 1 memakai kertas. Input ke aplikasi dibuka setelah semua ronde Sesi 1 kelompok Anda selesai.';

/** Only the enumerator who started the interview fills it in, while it is open. */
export function canFill(me: { id: string }, iv: InterviewRow): boolean {
  return iv.status === 'in_progress' && iv.enumerator_id === me.id;
}

/** The interview the caller may fill in right now (see canFill). */
async function loadOwnDraft(c: Context<AppEnv>, id: string): Promise<InterviewRow> {
  const iv = await loadInterview(c, id);
  if (iv.status !== 'in_progress') throw new HTTPException(409, { message: 'Wawancara ini sudah dikirim.' });
  if (!canFill(c.get('me'), iv)) throw new HTTPException(403, { message: 'Wawancara ini dipegang enumerator lain.' });
  await assertInterviewsOpen(c.env.DB, c.get('me').teamId);
  // Session 1 is on paper: typing it into the app waits until all its rounds are finished.
  if (iv.session === 1 && !paperInputOpen(await loadGroup(c.env.DB, iv.team_id)))
    throw new HTTPException(409, { message: PAPER_LOCKED });
  return iv;
}

/** Questions, persona history, and team peers for one interview: everything the validation engine needs. */
export async function instrumentFor(c: Context<AppEnv>, iv: InterviewRow) {
  const db = c.env.DB;
  const [persona, questions, settings, peers] = await db.batch([
    db
      .prepare(
        `SELECT p.id, p.key, p.name, p.profile, p.channel, p.difficulty, p.instrument_id, i.title, i.meta
         FROM personas p JOIN instruments i ON i.id = p.instrument_id WHERE p.id = ?`,
      )
      .bind(iv.persona_id),
    db
      .prepare(
        `SELECT q.* FROM questions q JOIN personas p ON p.instrument_id = q.instrument_id WHERE p.id = ? ORDER BY q.ord`,
      )
      .bind(iv.persona_id),
    db.prepare('SELECT e.settings FROM events e JOIN teams t ON t.event_id = e.id WHERE t.id = ?').bind(iv.team_id),
    db
      .prepare(
        `SELECT q.key, v.value FROM interviews o
         JOIN records r ON r.interview_id = o.id JOIN record_versions v ON v.id = r.current_version_id
         JOIN questions q ON q.id = r.question_id
         WHERE o.team_id = ? AND o.id != ? AND o.status = 'submitted'`,
      )
      .bind(iv.team_id, iv.id),
  ]);
  const p = persona.results[0] as {
    id: string;
    key: string;
    name: string;
    profile: string;
    channel: string;
    difficulty: number;
    instrument_id: string;
    title: string;
    meta: string;
  };
  const meta = JSON.parse(p.meta) as InstrumentMeta;
  const rows = questions.results as (QuestionRow & {
    id: string;
    text_verbatim: string;
    reference_period: string | null;
    prior_value: string;
    probe_hints: string;
    pitfalls: string;
  })[];
  const qs = rows.map(toQuestion);
  const history: Record<string, number[]> = {};
  for (const r of rows) history[r.key] = (JSON.parse(r.prior_value) as Record<string, number[]>)[p.key] ?? [];
  const peerValues: Record<string, number[]> = {};
  for (const row of peers.results as { key: string; value: string }[]) {
    const q = qs.find((x) => x.key === row.key);
    const n = q ? normalize(q, JSON.parse(row.value) as Answer) : null;
    if (n != null && !Number.isNaN(n)) (peerValues[row.key] ??= []).push(n);
  }
  const threshold = (
    JSON.parse((settings.results[0] as { settings: string }).settings) as { price_anomaly_threshold?: number }
  ).price_anomaly_threshold;
  const ctx = buildContext({ questions: qs, meta, priceThreshold: threshold, history, peers: peerValues });
  return { persona: p, meta, rows, qs, history, peerValues, threshold: ctx.priceThreshold, ctx };
}

/** The group's schedule: one interview per round in each session, with who interviews whom. */
interviews.get('/interviews', async (c) => {
  const me = c.get('me');
  const teamId = await viewedTeam(c);
  const db = c.env.DB;
  const [group, ivs, personas] = await Promise.all([
    loadGroup(db, teamId),
    db
      .prepare(
        `SELECT i.id, i.session, i.round, i.status, i.started_at, i.submitted_at, i.enumerator_id, i.draft,
           (SELECT COUNT(*) FROM records r WHERE r.interview_id = i.id) AS records
         FROM interviews i WHERE i.team_id = ?`,
      )
      .bind(teamId)
      .all<{
        id: string;
        session: number;
        round: number;
        status: string;
        started_at: string | null;
        submitted_at: string | null;
        enumerator_id: string;
        draft: string;
        records: number;
      }>(),
    db
      .prepare(
        'SELECT p.id, p.profile, p.channel, p.difficulty FROM personas p JOIN teams t ON t.instrument_id = p.instrument_id WHERE t.id = ?',
      )
      .bind(teamId)
      .all<{ id: string; profile: string | null; channel: string; difficulty: number }>(),
  ]);
  const open = interviewsOpen(group.phase);
  const paperOpen = paperInputOpen(group);
  return c.json({
    open,
    paperOpen,
    phase: group.phase,
    session: group.session,
    round: group.round,
    slots: schedule(group).map((slot) => {
      // A draft row only holds the observer's form: the interview itself has not started.
      const iv = ivs.results.find((r) => r.session === slot.session && r.round === slot.round && r.status !== 'draft');
      const persona = slot.respondent.personas[slot.session];
      const info = personas.results.find((x) => x.id === persona?.id);
      const current = group.session === slot.session && group.round === slot.round;
      const mineToFill = slot.enumerator.id === me.id && open;
      const answered = iv
        ? iv.status === 'submitted'
          ? iv.records
          : Object.keys((JSON.parse(iv.draft) as Draft).answers ?? {}).length
        : 0;
      return {
        session: slot.session,
        round: slot.round,
        current,
        enumerator: { id: slot.enumerator.id, name: slot.enumerator.name },
        respondent: { id: slot.respondent.id, name: slot.respondent.name },
        observers: slot.observers.map((m) => ({ id: m.id, name: m.name })),
        persona: persona
          ? {
              key: persona.key,
              name: persona.name,
              profile: info?.profile ?? null,
              channel: info?.channel ?? 'face_to_face',
              difficulty: info?.difficulty ?? 1,
            }
          : null,
        interview: iv
          ? { id: iv.id, status: iv.status, startedAt: iv.started_at, submittedAt: iv.submitted_at, answered }
          : null,
        // Start in the current round; an unfinished interview (e.g. typing up session 1 paper) can be finished later.
        // Session 1 (paper) is typed in once all its rounds are finished, any of my rounds; session 2 is live.
        canStart:
          mineToFill &&
          !!persona &&
          (slot.session === 1
            ? paperOpen && (!iv || iv.status === 'in_progress')
            : iv
              ? iv.status === 'in_progress'
              : current),
      };
    }),
  });
});

/** Starts (or reopens) the current round's interview. Only that round's enumerator can. */
interviews.post('/interviews', async (c) => {
  const me = c.get('me');
  if (me.role !== 'enumerator' || !me.teamId)
    throw new HTTPException(403, { message: 'Hanya peserta yang memulai wawancara.' });
  await assertInterviewsOpen(c.env.DB, me.teamId);
  const db = c.env.DB;
  const group = await loadGroup(db, me.teamId);
  const body = (await c.req.json().catch(() => ({}))) as { session?: unknown; round?: unknown };
  // Paper session 1 is typed in after its rounds: the enumerator names the round (default: their first one left).
  const wantsPaper = Number(body.session) === 1 || group.session === 1;
  let slot;
  if (wantsPaper) {
    if (!paperInputOpen(group)) throw new HTTPException(409, { message: PAPER_LOCKED });
    const done = await db
      .prepare("SELECT round FROM interviews WHERE team_id = ? AND session = 1 AND status != 'draft'")
      .bind(me.teamId)
      .all<{ round: number }>();
    const taken = new Set(done.results.map((r) => r.round));
    const mine = schedule(group).filter((s) => s.session === 1 && s.enumerator.id === me.id);
    slot =
      Number.isInteger(Number(body.round)) && body.round != null
        ? slotOf(group, 1, Number(body.round))
        : (mine.find((s) => !taken.has(s.round)) ?? mine[0] ?? null);
  } else {
    slot = slotOf(group, group.session!, group.round);
  }
  if (!slot) throw new HTTPException(409, { message: 'Kelompok Anda istirahat di ronde ini.' });
  if (slot.enumerator.id !== me.id)
    throw new HTTPException(403, { message: `Enumerator ronde ini adalah ${slot.enumerator.name}.` });
  const persona = slot.respondent.personas[slot.session];
  if (!persona) throw new HTTPException(409, { message: 'Responden belum mendapat persona. Hubungi fasilitator.' });

  const existing = await db
    .prepare('SELECT id, status FROM interviews WHERE team_id = ? AND session = ? AND round = ?')
    .bind(me.teamId, slot.session, slot.round)
    .first<{ id: string; status: string }>();
  if (existing && existing.status !== 'draft') return c.json({ id: existing.id });
  if (existing) {
    // Created earlier by the observer's form: this is the real start.
    await db.batch([
      db
        .prepare(
          `UPDATE interviews SET status = 'in_progress', enumerator_id = ?, started_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND status = 'draft'`,
        )
        .bind(me.id, existing.id),
      activity(c, me.teamId, `mulai mewawancarai ${slot.respondent.name} (${persona.name})`),
    ]);
    return c.json({ id: existing.id }, 201);
  }
  const channel = await db
    .prepare('SELECT channel FROM personas WHERE id = ?')
    .bind(persona.id)
    .first<{ channel: string }>();
  const id = crypto.randomUUID();
  await db.batch([
    db
      .prepare(
        `INSERT INTO interviews (id, team_id, enumerator_id, persona_id, session, round, respondent_id, channel, status, started_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'in_progress', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`,
      )
      .bind(id, me.teamId, me.id, persona.id, slot.session, slot.round, slot.respondent.id, channel!.channel),
    activity(c, me.teamId, `mulai mewawancarai ${slot.respondent.name} (${persona.name})`),
  ]);
  return c.json({ id }, 201);
});

interviews.get('/interviews/:id', async (c) => {
  const me = c.get('me');
  const iv = await loadInterview(c, c.req.param('id'));
  const ins = await instrumentFor(c, iv);
  const db = c.env.DB;
  const [enumerator, submitted, photos, respondent] = await db.batch([
    db.prepare('SELECT id, display_name FROM participants WHERE id = ?').bind(iv.enumerator_id),
    db
      .prepare(
        `SELECT q.key, v.value FROM records r JOIN record_versions v ON v.id = r.current_version_id
         JOIN questions q ON q.id = r.question_id WHERE r.interview_id = ?`,
      )
      .bind(iv.id),
    db
      .prepare(
        'SELECT ph.id, q.key FROM interview_photos ph JOIN questions q ON q.id = ph.question_id WHERE ph.interview_id = ?',
      )
      .bind(iv.id),
    db.prepare('SELECT display_name FROM participants WHERE id = ?').bind(iv.respondent_id),
  ]);
  const draft = JSON.parse(iv.draft) as Draft;
  const answers =
    iv.status === 'submitted'
      ? Object.fromEntries(
          (submitted.results as { key: string; value: string }[]).map((r) => [r.key, JSON.parse(r.value)]),
        )
      : (draft.answers ?? {});
  const enu = enumerator.results[0] as { id: string; display_name: string } | undefined;
  return c.json({
    interview: {
      id: iv.id,
      status: iv.status,
      channel: iv.channel,
      startedAt: iv.started_at,
      submittedAt: iv.submitted_at,
      enumerator: enu ? { id: enu.id, name: enu.display_name } : null,
      respondent: (respondent.results[0] as { display_name: string } | undefined)?.display_name ?? null,
      session: iv.session,
      round: iv.round,
      canEdit: canFill(me, iv),
    },
    persona: {
      key: ins.persona.key,
      name: ins.persona.name,
      profile: ins.persona.profile,
      difficulty: ins.persona.difficulty,
    },
    instrument: {
      title: ins.persona.title,
      period: ins.meta.period ?? '',
      currentPeriod: ins.meta.current_label ?? '',
      prevLabel: ins.meta.prev_label ?? '',
      periods: ins.meta.periods ?? [],
      reasons: ins.meta.reasons ?? [],
      pitfalls: ins.meta.pitfalls ?? [],
      groups: ins.meta.groups ?? [],
      panel: ins.meta.panel !== false,
      reasonAnyChange: !!ins.meta.reason_any_change,
      priceThreshold: ins.threshold,
    },
    questions: ins.rows.map((r, i) => ({
      ...ins.qs[i],
      // The right comparison month is part of the answer key; the enumerator must work it out.
      validation: { ...ins.qs[i].validation, refMonth: undefined },
      text: r.text_verbatim,
      referencePeriod: r.reference_period,
      probeHints: JSON.parse(r.probe_hints),
      pitfalls: JSON.parse(r.pitfalls),
      history: ins.history[r.key],
    })),
    peers: ins.peerValues,
    answers,
    draft: {
      flags: draft.flags ?? [],
      evidence: !!draft.evidence,
      evidenceNote: draft.evidenceNote ?? '',
      index: draft.index ?? 0,
    },
    qualityFlags: JSON.parse(iv.quality_flags),
    photos: (photos.results as { id: string; key: string }[]).map((p) => ({ id: p.id, questionKey: p.key })),
  });
});

export function cleanAnswer(a: Answer): Answer {
  const out: Answer = {};
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const bool = (v: unknown) => (typeof v === 'boolean' ? v : null);
  const s = (v: unknown, max = 500) => (typeof v === 'string' ? v.slice(0, max) : undefined);
  if ('amount' in a) out.amount = num(a.amount);
  if (a.raw) out.raw = s(a.raw, 40);
  if (a.unit) out.unit = s(a.unit, 20);
  if (a.period) out.period = s(a.period, 40);
  if (a.month) out.month = s(a.month, 20);
  if (a.na) out.na = true;
  if (a.blank) out.blank = true;
  if ('choice' in a) out.choice = num(a.choice);
  if (Array.isArray(a.choices))
    out.choices = [...new Set(a.choices.filter((v): v is number => Number.isInteger(v) && v >= 0))]
      .sort((x, y) => x - y)
      .slice(0, 40);
  if (a.text) out.text = s(a.text, 2000);
  for (const k of ['discount_included', 'bonus_included', 'same_size'] as const) if (k in a) out[k] = bool(a[k]);
  if (a.reason) out.reason = s(a.reason, 200);
  if (a.same_as) out.same_as = s(a.same_as, 60);
  if (a.note) out.note = s(a.note, 1000);
  return out;
}

interviews.put('/interviews/:id/draft', async (c) => {
  const iv = await loadOwnDraft(c, c.req.param('id'));
  const body = (await c.req.json().catch(() => null)) as Draft | null;
  if (!body || typeof body !== 'object') throw new HTTPException(400, { message: 'Draf tidak valid.' });
  const { qs } = await instrumentFor(c, iv);
  const keys = new Set(qs.map((q) => q.key));
  const answers: Answers = {};
  for (const [k, v] of Object.entries(body.answers ?? {})) {
    if (!keys.has(k) || !v || typeof v !== 'object') continue;
    answers[k] = cleanAnswer(v);
  }
  const draft: Draft = {
    answers,
    flags: (body.flags ?? []).filter((f): f is string => (QUALITY_FLAGS as readonly string[]).includes(f)),
    evidence: !!body.evidence,
    evidenceNote: typeof body.evidenceNote === 'string' ? body.evidenceNote.slice(0, 500) : '',
    index: Number.isInteger(body.index) ? body.index : 0,
  };
  const json = JSON.stringify(draft);
  if (json.length > 64_000) throw new HTTPException(413, { message: 'Draf terlalu besar.' });
  await c.env.DB.prepare('UPDATE interviews SET draft = ? WHERE id = ?').bind(json, iv.id).run();
  return c.json({ saved: true });
});

interviews.post('/interviews/:id/submit', async (c) => {
  const me = c.get('me');
  const iv = await loadOwnDraft(c, c.req.param('id'));
  const { persona, rows, qs, ctx } = await instrumentFor(c, iv);
  const draft = JSON.parse(iv.draft) as Draft;
  const answers = draft.answers ?? {};
  const issues = checkAll(ctx, answers);
  const needsEvidence = iv.channel !== 'face_to_face';
  const p = problems(ctx, answers, { needsEvidence, hasEvidence: !!draft.evidence }, issues);
  if (p.count) {
    return c.json({ error: 'Wawancara belum lengkap. Periksa pertanyaan yang ditandai.', problems: p }, 400);
  }

  const db = c.env.DB;
  const statements: D1PreparedStatement[] = [];
  const recorded: Answers = {};
  qs.forEach((q, i) => {
    const a = answers[q.key];
    // Questions skipped by the skip logic are not recorded, even if answered before the path changed.
    if (!a || !isShown(qs, q.key, answers) || isEmpty(q, a)) return;
    const value: Answer = { ...a };
    delete value.raw;
    if (needsReason(issues[q.key])) value.confirmed_anomaly = true;
    recorded[q.key] = value;
    const recordId = crypto.randomUUID();
    const versionId = crypto.randomUUID();
    statements.push(
      db
        .prepare('INSERT INTO records (id, interview_id, question_id, current_version_id) VALUES (?, ?, ?, ?)')
        .bind(recordId, iv.id, rows[i].id, versionId),
      db
        .prepare(
          "INSERT INTO record_versions (id, record_id, version_no, value, actor_id, actor_role, change_type) VALUES (?, ?, 1, ?, ?, 'enumerator', 'entry')",
        )
        .bind(versionId, recordId, JSON.stringify(value), me.id),
    );
  });
  if (needsEvidence) {
    statements.push(
      db
        .prepare("INSERT INTO evidence (id, interview_id, kind, note) VALUES (?, ?, 'recording', ?)")
        .bind(crypto.randomUUID(), iv.id, draft.evidenceNote || 'Rekaman ditandai tersedia oleh enumerator'),
    );
  }
  // The score of this interview, stored now so the dashboard only adds numbers. The key never leaves the server.
  const key = await db
    .prepare('SELECT answer_key FROM personas WHERE id = ?')
    .bind(iv.persona_id)
    .first<{ answer_key: string }>();
  const score = tally(qs, JSON.parse(key!.answer_key) as Answers, recorded, ctx.currentPeriod);
  statements.push(
    db
      .prepare(
        `UPDATE interviews SET status = 'submitted', submitted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), quality_flags = ?,
           score_correct = ?, score_answers = ? WHERE id = ? AND status = 'in_progress'`,
      )
      .bind(JSON.stringify(draft.flags ?? []), score.correct, score.total, iv.id),
    activity(c, iv.team_id, `menyelesaikan wawancara ${persona.name}`),
  );
  await db.batch(statements);
  return c.json({ submitted: true });
});

interviews.post('/interviews/:id/photos', async (c) => {
  const iv = await loadOwnDraft(c, c.req.param('id'));
  const body = (await c.req.json().catch(() => ({}))) as { questionKey?: string; mime?: string; data?: string };
  if (!body.mime || !PHOTO_TYPES.includes(body.mime) || typeof body.data !== 'string') {
    throw new HTTPException(400, { message: 'Foto harus JPEG, PNG, atau WebP.' });
  }
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(body.data), (ch) => ch.charCodeAt(0));
  } catch {
    throw new HTTPException(400, { message: 'Data foto rusak.' });
  }
  if (bytes.length > MAX_PHOTO_BYTES) throw new HTTPException(413, { message: 'Foto terlalu besar.' });
  const q = await c.env.DB.prepare(
    'SELECT q.id FROM questions q JOIN personas p ON p.instrument_id = q.instrument_id WHERE p.id = ? AND q.key = ?',
  )
    .bind(iv.persona_id, String(body.questionKey ?? ''))
    .first<{ id: string }>();
  if (!q) throw new HTTPException(404, { message: 'Pertanyaan tidak ditemukan.' });
  const count = await c.env.DB.prepare(
    'SELECT COUNT(*) AS n FROM interview_photos WHERE interview_id = ? AND question_id = ?',
  )
    .bind(iv.id, q.id)
    .first<{ n: number }>();
  if (count!.n >= 3) throw new HTTPException(409, { message: 'Maksimal 3 foto per pertanyaan.' });
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    'INSERT INTO interview_photos (id, interview_id, question_id, mime, data, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(id, iv.id, q.id, body.mime, bytes, c.get('me').id)
    .run();
  return c.json({ id }, 201);
});

interviews.get('/photos/:id', async (c) => {
  const ph = await c.env.DB.prepare(
    'SELECT ph.mime, ph.data, i.team_id FROM interview_photos ph JOIN interviews i ON i.id = ph.interview_id WHERE ph.id = ?',
  )
    .bind(c.req.param('id'))
    .first<{ mime: string; data: ArrayBuffer | number[]; team_id: string }>();
  if (!ph) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  await assertTeamAccess(c, ph.team_id);
  // D1 returns BLOB columns as an array of byte values.
  const bytes = Array.isArray(ph.data) ? new Uint8Array(ph.data) : new Uint8Array(ph.data);
  return new Response(bytes, { headers: { 'content-type': ph.mime, 'cache-control': 'private, max-age=3600' } });
});

interviews.delete('/photos/:id', async (c) => {
  const ph = await c.env.DB.prepare('SELECT interview_id FROM interview_photos WHERE id = ?')
    .bind(c.req.param('id'))
    .first<{
      interview_id: string;
    }>();
  if (!ph) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  await loadOwnDraft(c, ph.interview_id);
  await c.env.DB.prepare('DELETE FROM interview_photos WHERE id = ?').bind(c.req.param('id')).run();
  return c.json({ deleted: true });
});

export default interviews;
