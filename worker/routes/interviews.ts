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
  paperMissing,
} from '../../shared/validation';
import { assertTeamAccess, viewedTeam } from '../lib/access';
import { handoffStatements, TRIGGERS } from '../lib/handoff';
import { planInjections } from '../lib/injection';
import { assertStageOpen, canWork, loadGate } from '../lib/stages';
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
  channel: string;
  status: string;
  holder: string;
  mode: 'app' | 'paper';
  paper_handed_at: string | null;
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

/** Interviews open for the caller's team once its plan is confirmed (keputusan 5 Nov, tahap per tim). */
async function assertInterviewStageOpen(c: Context<AppEnv>) {
  await assertStageOpen(c.env.DB, c.get('me').teamId, 'wawancara');
}

export async function loadInterview(c: Context<AppEnv>, id: string): Promise<InterviewRow> {
  const iv = await c.env.DB.prepare('SELECT * FROM interviews WHERE id = ?').bind(id).first<InterviewRow>();
  if (!iv) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  await assertTeamAccess(c, iv.team_id);
  return iv;
}

/** Who fills in the answers while the interview is open: the enumerator, or data entry typing a paper sheet. */
export function canFill(me: { id: string; role: string; teamId: string | null }, iv: InterviewRow): boolean {
  if (iv.status !== 'in_progress') return false;
  if (iv.mode === 'paper') return me.role === 'data_entry' && me.teamId === iv.team_id && iv.holder === 'data_entry';
  return iv.enumerator_id === me.id;
}

/** The interview the caller may fill in right now (see canFill). */
async function loadOwnDraft(c: Context<AppEnv>, id: string): Promise<InterviewRow> {
  const iv = await loadInterview(c, id);
  if (iv.status !== 'in_progress') throw new HTTPException(409, { message: 'Wawancara ini sudah dikirim.' });
  if (!canFill(c.get('me'), iv)) {
    throw new HTTPException(403, {
      message:
        iv.mode === 'paper'
          ? iv.holder === 'enumerator'
            ? 'Lembar kertas ini belum diserahkan enumerator.'
            : 'Lembar kertas diketik oleh data entry tim.'
          : 'Wawancara ini dipegang enumerator lain.',
    });
  }
  await assertInterviewStageOpen(c);
  return iv;
}

const modeOf = (plan: { data?: string } | undefined | null, personaKey: string): 'app' | 'paper' =>
  plan?.data && (JSON.parse(plan.data) as { modes?: Record<string, string> }).modes?.[personaKey] === 'paper'
    ? 'paper'
    : 'app';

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

interviews.get('/interviews', async (c) => {
  const me = c.get('me');
  const teamId = await viewedTeam(c);
  const db = c.env.DB;
  const [personas, ivs, plan] = await db.batch([
    db
      .prepare(
        `SELECT p.id, p.key, p.name, p.profile, p.channel, p.difficulty FROM personas p JOIN teams t ON t.instrument_id = p.instrument_id
         WHERE t.id = ? AND COALESCE(json_extract(p.behavior, '$.reserve'), 0) = 0 ORDER BY p.key`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT i.id, i.persona_id, i.status, i.holder, i.mode, i.started_at, i.submitted_at, i.enumerator_id, i.draft, u.display_name AS enumerator,
           (SELECT COUNT(*) FROM records r WHERE r.interview_id = i.id) AS records
         FROM interviews i LEFT JOIN participants u ON u.id = i.enumerator_id WHERE i.team_id = ?`,
      )
      .bind(teamId),
    db.prepare('SELECT data FROM field_plans WHERE team_id = ?').bind(teamId),
  ]);
  const planRow = plan.results[0] as { data?: string } | undefined;
  const assignments =
    (planRow?.data ? (JSON.parse(planRow.data) as { assignments?: Record<string, string> }).assignments : undefined) ??
    {};
  const names = new Map(
    (
      await db
        .prepare("SELECT id, display_name FROM participants WHERE team_id = ? AND role = 'enumerator'")
        .bind(teamId)
        .all<{
          id: string;
          display_name: string;
        }>()
    ).results.map((r) => [r.id, r.display_name]),
  );
  const open = canWork('wawancara', await loadGate(db, teamId));
  type IvRow = {
    id: string;
    persona_id: string;
    status: string;
    holder: string;
    mode: 'app' | 'paper';
    started_at: string | null;
    submitted_at: string | null;
    enumerator_id: string;
    enumerator: string;
    draft: string;
    records: number;
  };
  const byPersona = new Map((ivs.results as IvRow[]).map((r) => [r.persona_id, r]));
  return c.json({
    open,
    respondents: (
      personas.results as {
        id: string;
        key: string;
        name: string;
        profile: string;
        channel: string;
        difficulty: number;
      }[]
    ).map((p) => {
      const iv = byPersona.get(p.id);
      const assigned = assignments[p.key] ?? null;
      const answered = iv
        ? iv.status === 'submitted'
          ? iv.records
          : Object.keys((JSON.parse(iv.draft) as Draft).answers ?? {}).length
        : 0;
      return {
        key: p.key,
        name: p.name,
        profile: p.profile,
        channel: p.channel,
        difficulty: p.difficulty,
        assignedTo: assigned ? { id: assigned, name: names.get(assigned) ?? null } : null,
        mode: iv?.mode ?? modeOf(planRow, p.key),
        interview: iv
          ? {
              id: iv.id,
              status: iv.status,
              holder: iv.holder,
              mode: iv.mode,
              enumerator: iv.enumerator,
              canHandoff:
                me.role === 'enumerator' &&
                iv.enumerator_id === me.id &&
                iv.status === 'submitted' &&
                iv.holder === 'enumerator',
              startedAt: iv.started_at,
              submittedAt: iv.submitted_at,
              answered,
            }
          : null,
        canStart:
          open &&
          me.role === 'enumerator' &&
          (!iv ? !assigned || assigned === me.id : iv.enumerator_id === me.id && iv.status === 'in_progress'),
      };
    }),
  });
});

interviews.post('/interviews', async (c) => {
  const me = c.get('me');
  if (me.role !== 'enumerator') throw new HTTPException(403, { message: 'Hanya enumerator yang memulai wawancara.' });
  await assertInterviewStageOpen(c);
  const { personaKey } = (await c.req.json().catch(() => ({}))) as { personaKey?: string };
  const db = c.env.DB;
  const persona = await db
    .prepare(
      `SELECT p.id, p.key, p.name, p.channel, COALESCE(json_extract(p.behavior, '$.reserve'), 0) AS reserve
       FROM personas p JOIN teams t ON t.instrument_id = p.instrument_id WHERE t.id = ? AND p.key = ?`,
    )
    .bind(me.teamId, String(personaKey ?? ''))
    .first<{ id: string; key: string; name: string; channel: string; reserve: number }>();
  if (!persona || persona.reserve) throw new HTTPException(404, { message: 'Responden tidak ada di daftar tim.' });
  const plan = await db
    .prepare('SELECT data FROM field_plans WHERE team_id = ?')
    .bind(me.teamId)
    .first<{ data: string }>();
  const assigned = plan
    ? (JSON.parse(plan.data) as { assignments?: Record<string, string> }).assignments?.[persona.key]
    : undefined;
  const mode = modeOf(plan, persona.key);
  if (assigned && assigned !== me.id)
    throw new HTTPException(403, { message: 'Responden ini ditugaskan ke enumerator lain.' });

  const existing = await db
    .prepare('SELECT id, enumerator_id FROM interviews WHERE team_id = ? AND persona_id = ?')
    .bind(me.teamId, persona.id)
    .first<{ id: string; enumerator_id: string }>();
  if (existing) {
    if (existing.enumerator_id !== me.id)
      throw new HTTPException(409, { message: 'Responden ini sedang diwawancarai enumerator lain.' });
    return c.json({ id: existing.id });
  }
  const id = crypto.randomUUID();
  await db.batch([
    db
      .prepare(
        `INSERT INTO interviews (id, team_id, enumerator_id, persona_id, channel, status, holder, mode, started_at)
         VALUES (?, ?, ?, ?, ?, 'in_progress', 'enumerator', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`,
      )
      .bind(id, me.teamId, me.id, persona.id, persona.channel, mode),
    activity(c, me.teamId!, `mulai mewawancarai ${persona.name}${mode === 'paper' ? ' dengan kertas' : ''}`),
  ]);
  return c.json({ id }, 201);
});

interviews.get('/interviews/:id', async (c) => {
  const me = c.get('me');
  const iv = await loadInterview(c, c.req.param('id'));
  const ins = await instrumentFor(c, iv);
  const db = c.env.DB;
  const [enumerator, submitted, photos] = await db.batch([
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
      mode: iv.mode,
      holder: iv.holder,
      paperHandedAt: iv.paper_handed_at,
      canEdit: canFill(me, iv),
      canHandPaper:
        iv.mode === 'paper' && iv.status === 'in_progress' && iv.holder === 'enumerator' && iv.enumerator_id === me.id,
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
      // The right comparison month is checked on the QC side only; the enumerator must work it out.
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
  // On paper, the quality flags and recording belong to the enumerator's handover, not to the typist.
  const kept = iv.mode === 'paper' ? (JSON.parse(iv.draft) as Draft) : body;
  const draft: Draft = {
    answers,
    flags: (kept.flags ?? []).filter((f): f is string => (QUALITY_FLAGS as readonly string[]).includes(f)),
    evidence: !!kept.evidence,
    evidenceNote: typeof kept.evidenceNote === 'string' ? kept.evidenceNote.slice(0, 500) : '',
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
  const paper = iv.mode === 'paper';
  if (paper) {
    const missing = paperMissing(qs, answers);
    if (missing.length) {
      return c.json({ error: 'Ketik semua jawaban di lembar, atau tandai yang kosong/tidak terbaca.', missing }, 400);
    }
  } else {
    const p = problems(ctx, answers, { needsEvidence, hasEvidence: !!draft.evidence }, issues);
    if (p.count) {
      return c.json({ error: 'Wawancara belum lengkap. Periksa pertanyaan yang ditandai.', problems: p }, 400);
    }
  }

  const db = c.env.DB;
  const recordStatements: D1PreparedStatement[] = [];
  const statements: D1PreparedStatement[] = [];
  const created: { id: string; key: string; value: Answer }[] = [];
  qs.forEach((q, i) => {
    const a = answers[q.key];
    // Questions skipped by the skip logic are not recorded, even if answered before the path changed.
    if (!a || !isShown(qs, q.key, answers)) return;
    // A blank or unreadable answer on paper is recorded as such, for QC to query.
    if (isEmpty(q, a) && !(paper && a.blank)) return;
    const value: Answer = a.blank ? { blank: true, ...(a.note ? { note: a.note } : {}) } : { ...a };
    delete value.raw;
    if (!a.blank && needsReason(issues[q.key])) value.confirmed_anomaly = true;
    const recordId = crypto.randomUUID();
    const versionId = crypto.randomUUID();
    created.push({ id: recordId, key: q.key, value });
    recordStatements.push(
      db
        .prepare(
          "INSERT INTO records (id, interview_id, question_id, current_version_id, state) VALUES (?, ?, ?, ?, 'entered')",
        )
        .bind(recordId, iv.id, rows[i].id, versionId),
      db
        .prepare(
          "INSERT INTO record_versions (id, record_id, version_no, value, actor_id, actor_role, change_type, note) VALUES (?, ?, 1, ?, ?, ?, 'entry', ?)",
        )
        .bind(
          versionId,
          recordId,
          JSON.stringify(value),
          me.id,
          paper ? 'data_entry' : 'enumerator',
          paper ? 'Diketik dari lembar kertas' : null,
        ),
    );
  });
  if (needsEvidence && (!paper || draft.evidence)) {
    statements.push(
      db
        .prepare("INSERT INTO evidence (id, interview_id, kind, note) VALUES (?, ?, 'recording', ?)")
        .bind(crypto.randomUUID(), iv.id, draft.evidenceNote || 'Rekaman ditandai tersedia oleh enumerator'),
    );
  }
  statements.push(
    db
      .prepare(
        "UPDATE interviews SET status = 'submitted', submitted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), quality_flags = ? WHERE id = ? AND status = 'in_progress'",
      )
      .bind(JSON.stringify(draft.flags ?? []), iv.id),
    activity(
      c,
      iv.team_id,
      paper ? `selesai mengetik lembar kertas ${persona.name}` : `menyelesaikan wawancara ${persona.name}`,
    ),
  );
  if (!paper) {
    await db.batch([...recordStatements, ...statements]);
    return c.json({ submitted: true });
  }
  // Paper: the sheet reaches the system only now, so the enumerator -> data entry handoff (and its
  // scheduled injections) happens when the typing is done. The data then stays with data entry to review.
  // Records go in first: a fired rule points at the record it changed.
  await db.batch(recordStatements);
  const { injections, release } = await planInjections(db, {
    teamId: iv.team_id,
    interviewId: iv.id,
    trigger: TRIGGERS.enumerator,
    records: created,
    questions: qs,
  });
  try {
    await db.batch([
      ...statements,
      ...handoffStatements(db, {
        interviewId: iv.id,
        from: 'enumerator',
        actorId: iv.enumerator_id!,
        records: created,
        injections,
        paper: { typistId: me.id },
      }),
    ]);
  } catch (err) {
    // Undo the typed records so the sheet can be submitted again.
    await release();
    await db.prepare('DELETE FROM records WHERE interview_id = ?').bind(iv.id).run();
    throw err;
  }
  return c.json({ submitted: true });
});

/** Paper mode: the enumerator hands the filled-in sheet to data entry (with the SPEC 5.4 tick). */
interviews.post('/interviews/:id/paper-handoff', async (c) => {
  const me = c.get('me');
  const iv = await loadInterview(c, c.req.param('id'));
  if (iv.mode !== 'paper') throw new HTTPException(409, { message: 'Wawancara ini memakai aplikasi.' });
  if (iv.enumerator_id !== me.id)
    throw new HTTPException(403, { message: 'Hanya enumerator pewawancara yang menyerahkan.' });
  if (iv.status !== 'in_progress' || iv.holder !== 'enumerator')
    throw new HTTPException(409, { message: 'Lembar ini sudah diserahkan.' });
  await assertInterviewStageOpen(c);
  const body = (await c.req.json().catch(() => ({}))) as Draft & { checked?: unknown };
  if (body.checked !== true)
    throw new HTTPException(400, { message: 'Centang "lembar sudah saya periksa" sebelum menyerahkan.' });
  if (iv.channel !== 'face_to_face' && !body.evidence)
    throw new HTTPException(400, { message: 'Tandai rekaman/bukti wawancara jarak jauh sebelum menyerahkan.' });
  const draft: Draft = {
    ...(JSON.parse(iv.draft) as Draft),
    flags: (body.flags ?? []).filter((f): f is string => (QUALITY_FLAGS as readonly string[]).includes(f)),
    evidence: !!body.evidence,
    evidenceNote: typeof body.evidenceNote === 'string' ? body.evidenceNote.slice(0, 500) : '',
  };
  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE interviews SET holder = 'data_entry', paper_handed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), draft = ?
       WHERE id = ? AND holder = 'enumerator' AND status = 'in_progress'`,
    ).bind(JSON.stringify(draft), iv.id),
    activity(c, iv.team_id, 'menyerahkan lembar kertas ke data entry'),
  ]);
  return c.json({ handedOver: true });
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
