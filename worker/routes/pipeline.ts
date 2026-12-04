// Rantai serah terima (SPEC 5.4-5.5): enumerator -> data entry -> QC -> supervisor, dengan query ke
// enumerator, koreksi, dan routing slip QC.
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { checkAll, checkRefMonth, type Answer, type Answers } from '../../shared/validation';
import { assertTeamAccess, isStaff, viewedTeam } from '../lib/access';
import { addVersion, handoffStatements, sameValue, TRIGGERS, type Holder } from '../lib/handoff';
import { planInjections } from '../lib/injection';
import { assertStageOpen, canWork, loadGate, openAuditIfDone, type Stage } from '../lib/stages';
import type { AppEnv } from '../lib/types';
import { activity, cleanAnswer, instrumentFor, loadInterview, type InterviewRow } from './interviews';

const pipeline = new Hono<AppEnv>();

const QUERY_REASONS = ['unit', 'period', 'outlier', 'missing', 'definition', 'other'];

/** The caller's team must have reached the stage (keputusan 5 Nov, tahap per tim). */
async function requireStage(c: Context<AppEnv>, stage: Stage) {
  await assertStageOpen(c.env.DB, c.get('me').teamId, stage);
}

/** The caller must be the role currently holding the interview (and its own team). */
function assertHolder(c: Context<AppEnv>, iv: InterviewRow & { holder: Holder }, holder: Holder) {
  const me = c.get('me');
  if (iv.holder !== holder || me.role !== holder || me.teamId !== iv.team_id) {
    throw new HTTPException(403, { message: 'Data ini sedang tidak dipegang peran Anda.' });
  }
}

type RecordRow = {
  id: string;
  question_id: string;
  key: string;
  state: string;
  entry: string;
  current: string;
  versions: number;
};

async function recordsOf(db: D1Database, interviewId: string): Promise<RecordRow[]> {
  const { results } = await db
    .prepare(
      `SELECT r.id, r.question_id, q.key, r.state, e.value AS entry, cur.value AS current,
         (SELECT COUNT(*) FROM record_versions x WHERE x.record_id = r.id) AS versions
       FROM records r JOIN questions q ON q.id = r.question_id
       JOIN record_versions e ON e.record_id = r.id AND e.version_no = 1
       JOIN record_versions cur ON cur.id = r.current_version_id
       WHERE r.interview_id = ? ORDER BY q.ord`,
    )
    .bind(interviewId)
    .all<RecordRow>();
  return results;
}

async function loadFull(c: Context<AppEnv>, id: string) {
  return (await loadInterview(c, id)) as InterviewRow & { holder: Holder };
}

pipeline.get('/pipeline', async (c) => {
  const teamId = await viewedTeam(c);
  const db = c.env.DB;
  const [ivs, recs, qs, sheets] = await db.batch([
    db
      .prepare(
        `SELECT i.id, i.holder, i.status, i.mode, i.channel, i.submitted_at, i.quality_flags, p.name AS persona, u.display_name AS enumerator
         FROM interviews i JOIN personas p ON p.id = i.persona_id LEFT JOIN participants u ON u.id = i.enumerator_id
         WHERE i.team_id = ? AND i.status = 'submitted' ORDER BY p.key`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT r.interview_id, r.state, e.value AS entry, cur.value AS current FROM records r
         JOIN interviews i ON i.id = r.interview_id
         JOIN record_versions e ON e.record_id = r.id AND e.version_no = 1
         JOIN record_versions cur ON cur.id = r.current_version_id WHERE i.team_id = ?`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT r.interview_id, q.status FROM queries q JOIN records r ON r.id = q.record_id
         JOIN interviews i ON i.id = r.interview_id WHERE i.team_id = ?`,
      )
      .bind(teamId),
    // Paper sheets not typed in yet: still with the enumerator, or handed to data entry.
    db
      .prepare(
        `SELECT i.id, i.holder, i.paper_handed_at, i.draft, p.name AS persona, u.display_name AS enumerator
         FROM interviews i JOIN personas p ON p.id = i.persona_id LEFT JOIN participants u ON u.id = i.enumerator_id
         WHERE i.team_id = ? AND i.mode = 'paper' AND i.status = 'in_progress' ORDER BY i.paper_handed_at IS NULL, i.paper_handed_at`,
      )
      .bind(teamId),
  ]);
  type R = { interview_id: string; state: string; entry: string; current: string };
  const records = recs.results as R[];
  const queries = qs.results as { interview_id: string; status: string }[];
  return c.json({
    interviews: (
      ivs.results as {
        id: string;
        holder: string;
        status: string;
        mode: string;
        channel: string;
        submitted_at: string;
        quality_flags: string;
        persona: string;
        enumerator: string;
      }[]
    ).map((iv) => {
      const mine = records.filter((r) => r.interview_id === iv.id);
      const count = (state: string) => mine.filter((r) => r.state === state).length;
      return {
        id: iv.id,
        holder: iv.holder,
        mode: iv.mode,
        persona: iv.persona,
        enumerator: iv.enumerator,
        channel: iv.channel,
        submittedAt: iv.submitted_at,
        qualityFlags: JSON.parse(iv.quality_flags),
        records: mine.length,
        changed: mine.filter((r) => !sameValue(JSON.parse(r.entry), JSON.parse(r.current))).length,
        verified: count('verified'),
        flagged: count('flagged'),
        approved: count('approved'),
        openQueries: queries.filter((q) => q.interview_id === iv.id && q.status === 'open').length,
      };
    }),
    sheets: (
      sheets.results as {
        id: string;
        holder: string;
        paper_handed_at: string | null;
        draft: string;
        persona: string;
        enumerator: string;
      }[]
    ).map((x) => ({
      id: x.id,
      persona: x.persona,
      enumerator: x.enumerator,
      handedAt: x.paper_handed_at,
      withDataEntry: x.holder === 'data_entry',
      typed: Object.keys((JSON.parse(x.draft) as { answers?: object }).answers ?? {}).length,
    })),
  });
});

pipeline.get('/interviews/:id/review', async (c) => {
  const me = c.get('me');
  const iv = await loadFull(c, c.req.param('id'));
  if (iv.status !== 'submitted') throw new HTTPException(409, { message: 'Wawancara belum dikirim enumerator.' });
  const db = c.env.DB;
  const ins = await instrumentFor(c, iv);
  const records = await recordsOf(db, iv.id);
  const [queries, handoffs, evidence, enumerator] = await db.batch([
    db
      .prepare(
        `SELECT q.id, q.record_id, q.reason, q.message, q.status, q.response, q.responded_at, q.created_at, u.display_name AS sender
         FROM queries q JOIN records r ON r.id = q.record_id JOIN participants u ON u.id = q.from_qc_id
         WHERE r.interview_id = ? ORDER BY q.created_at`,
      )
      .bind(iv.id),
    db
      .prepare(
        `SELECT h.trigger, h.created_at, u.display_name AS actor FROM handoffs h JOIN participants u ON u.id = h.actor_id
         WHERE h.interview_id = ? ORDER BY h.created_at`,
      )
      .bind(iv.id),
    db.prepare('SELECT kind, note FROM evidence WHERE interview_id = ?').bind(iv.id),
    db.prepare('SELECT display_name FROM participants WHERE id = ?').bind(iv.enumerator_id),
  ]);
  const current: Answers = Object.fromEntries(records.map((r) => [r.key, JSON.parse(r.current) as Answer]));
  const issues = checkAll(ins.ctx, current);
  const workOpen = canWork('input', await loadGate(c.env.DB, iv.team_id));
  return c.json({
    interview: {
      id: iv.id,
      holder: iv.holder,
      mode: iv.mode,
      channel: iv.channel,
      submittedAt: iv.submitted_at,
      qualityFlags: JSON.parse(iv.quality_flags),
      enumerator: (enumerator.results[0] as { display_name: string } | undefined)?.display_name ?? null,
      evidence: evidence.results,
      canAct: workOpen && !isStaff(me) && me.teamId === iv.team_id && me.role === iv.holder,
    },
    persona: { key: ins.persona.key, name: ins.persona.name, profile: ins.persona.profile },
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
    questions: ins.rows.map((r, i) => ({ ...ins.qs[i], text: r.text_verbatim, history: ins.history[r.key] })),
    peers: ins.peerValues,
    records: records.map((r) => ({
      id: r.id,
      key: r.key,
      state: r.state,
      entry: JSON.parse(r.entry),
      current: JSON.parse(r.current),
      changed: !sameValue(JSON.parse(r.entry), JSON.parse(r.current)),
      versions: r.versions,
      issues: [
        ...(issues[r.key] ?? []),
        ...checkRefMonth(
          ins.qs.find((q) => q.key === r.key)!,
          JSON.parse(r.current) as Answer,
        ),
      ],
    })),
    queries: queries.results,
    handoffs: handoffs.results,
  });
});

pipeline.post('/interviews/:id/handoff', async (c) => {
  const me = c.get('me');
  const iv = await loadFull(c, c.req.param('id'));
  const { checked } = (await c.req.json().catch(() => ({}))) as { checked?: unknown };
  if (checked !== true)
    throw new HTTPException(400, { message: 'Centang "data sudah saya periksa" sebelum menyerahkan.' });
  if (iv.status !== 'submitted') throw new HTTPException(409, { message: 'Wawancara belum dikirim.' });
  assertHolder(c, iv, iv.holder);
  if (iv.holder === 'enumerator') {
    if (iv.enumerator_id !== me.id)
      throw new HTTPException(403, { message: 'Hanya enumerator pewawancara yang menyerahkan.' });
    await requireStage(c, 'wawancara');
  } else {
    await requireStage(c, 'input');
  }
  if (iv.holder === 'pm_supervisor') throw new HTTPException(409, { message: 'Data sudah di supervisor.' });
  const records = await recordsOf(c.env.DB, iv.id);
  if (iv.holder === 'qc_officer') {
    const pending = records.filter((r) => r.state !== 'verified' && r.state !== 'flagged').length;
    const open = await c.env.DB.prepare(
      "SELECT COUNT(*) AS n FROM queries q JOIN records r ON r.id = q.record_id WHERE r.interview_id = ? AND q.status = 'open'",
    )
      .bind(iv.id)
      .first<{ n: number }>();
    if (pending || open!.n) {
      throw new HTTPException(409, {
        message: 'Setujui atau tandai semua jawaban dan tunggu jawaban query sebelum meneruskan.',
      });
    }
  }
  const TEXT: Record<string, string> = {
    enumerator: 'menyerahkan wawancara ke data entry',
    data_entry: 'meneruskan data ke QC',
    qc_officer: 'meneruskan data ke supervisor',
  };
  const current = records.map((r) => ({ id: r.id, key: r.key, value: JSON.parse(r.current) as Answer }));
  // SPEC 6: scheduled injection rules for this handoff change the values being handed over.
  const { qs } = await instrumentFor(c, iv);
  const { injections, release } = await planInjections(c.env.DB, {
    teamId: iv.team_id,
    interviewId: iv.id,
    trigger: TRIGGERS[iv.holder as keyof typeof TRIGGERS],
    records: current,
    questions: qs,
  });
  try {
    await c.env.DB.batch([
      ...handoffStatements(c.env.DB, {
        interviewId: iv.id,
        from: iv.holder,
        actorId: me.id,
        records: current,
        injections,
      }),
      activity(c, iv.team_id, TEXT[iv.holder]),
    ]);
  } catch (err) {
    await release();
    throw err;
  }
  return c.json({ handedOver: true });
});

async function loadRecord(c: Context<AppEnv>, recordId: string) {
  const r = await c.env.DB.prepare('SELECT r.id, r.interview_id, r.state FROM records r WHERE r.id = ?')
    .bind(recordId)
    .first<{ id: string; interview_id: string; state: string }>();
  if (!r) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  const iv = await loadFull(c, r.interview_id);
  return { r, iv };
}

const slip = (
  c: Context<AppEnv>,
  interviewId: string,
  recordId: string | null,
  action: string,
  note: string | null,
  actorId?: string,
) =>
  c.env.DB.prepare(
    'INSERT INTO qc_slips (id, interview_id, record_id, actor_id, action, note) VALUES (?, ?, ?, ?, ?, ?)',
  ).bind(crypto.randomUUID(), interviewId, recordId, actorId ?? c.get('me').id, action, note);

/** Data entry edits, or QC corrects, a value; the reason is required and kept with the version. */
pipeline.put('/records/:id', async (c) => {
  const me = c.get('me');
  const { r, iv } = await loadRecord(c, c.req.param('id'));
  if (me.role !== 'data_entry' && me.role !== 'qc_officer')
    throw new HTTPException(403, { message: 'Hanya data entry atau QC.' });
  assertHolder(c, iv, me.role);
  await requireStage(c, 'input');
  const body = (await c.req.json().catch(() => ({}))) as { value?: Answer; note?: string };
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
  if (note.length < 3) throw new HTTPException(400, { message: 'Tulis alasan perubahan.' });
  if (!body.value || typeof body.value !== 'object') throw new HTTPException(400, { message: 'Nilai tidak valid.' });
  const qc = me.role === 'qc_officer';
  await c.env.DB.batch([
    ...addVersion(c.env.DB, {
      recordId: r.id,
      value: cleanAnswer(body.value),
      actorId: me.id,
      actorRole: me.role,
      changeType: qc ? 'qc_correction' : 'edit',
      note,
    }),
    c.env.DB.prepare("UPDATE records SET state = 'entered' WHERE id = ?").bind(r.id),
    ...(qc ? [slip(c, iv.id, r.id, 'correction', note)] : []),
  ]);
  return c.json({ saved: true });
});

/** QC approves or flags a record. */
pipeline.post('/records/:id/review', async (c) => {
  const { r, iv } = await loadRecord(c, c.req.param('id'));
  assertHolder(c, iv, 'qc_officer');
  await requireStage(c, 'qc');
  const body = (await c.req.json().catch(() => ({}))) as { action?: string; note?: string };
  const state = body.action === 'verify' ? 'verified' : body.action === 'flag' ? 'flagged' : null;
  if (!state) throw new HTTPException(400, { message: 'Aksi tidak dikenal.' });
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) || null : null;
  const open = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM queries WHERE record_id = ? AND status = 'open'")
    .bind(r.id)
    .first<{ n: number }>();
  if (state === 'verified' && open!.n)
    throw new HTTPException(409, { message: 'Tunggu jawaban query sebelum menyetujui.' });
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE records SET state = ? WHERE id = ?').bind(state, r.id),
    slip(c, iv.id, r.id, body.action!, note),
  ]);
  return c.json({ state });
});

pipeline.post('/records/:id/queries', async (c) => {
  const { r, iv } = await loadRecord(c, c.req.param('id'));
  assertHolder(c, iv, 'qc_officer');
  await requireStage(c, 'qc');
  const body = (await c.req.json().catch(() => ({}))) as { reason?: string; message?: string };
  if (!body.reason || !QUERY_REASONS.includes(body.reason))
    throw new HTTPException(400, { message: 'Pilih alasan query.' });
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '';
  if (!message) throw new HTTPException(400, { message: 'Tulis pesan untuk enumerator.' });
  const open = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM queries WHERE record_id = ? AND status = 'open'")
    .bind(r.id)
    .first<{ n: number }>();
  if (open!.n) throw new HTTPException(409, { message: 'Query untuk jawaban ini masih menunggu.' });
  await c.env.DB.batch([
    c.env.DB.prepare(
      "INSERT INTO queries (id, record_id, from_qc_id, to_enumerator_id, reason, message, status) VALUES (?, ?, ?, ?, ?, ?, 'open')",
    ).bind(crypto.randomUUID(), r.id, c.get('me').id, iv.enumerator_id, body.reason, message),
    c.env.DB.prepare("UPDATE records SET state = 'entered' WHERE id = ?").bind(r.id),
    slip(c, iv.id, r.id, 'query', `${body.reason}: ${message}`),
    activity(c, iv.team_id, 'mengirim query ke enumerator'),
  ]);
  return c.json({ sent: true }, 201);
});

/** Queries for the enumerator who conducted the interviews. */
pipeline.get('/queries', async (c) => {
  const me = c.get('me');
  const { results } = await c.env.DB.prepare(
    `SELECT q.id, q.reason, q.message, q.status, q.response, q.created_at, r.id AS record_id, qu.key, qu.label, qu.text_verbatim AS text, qu.answer_type, qu.options,
       p.name AS persona, i.id AS interview_id, v.value AS current, u.display_name AS sender
     FROM queries q JOIN records r ON r.id = q.record_id JOIN interviews i ON i.id = r.interview_id
     JOIN questions qu ON qu.id = r.question_id JOIN personas p ON p.id = i.persona_id
     JOIN record_versions v ON v.id = r.current_version_id JOIN participants u ON u.id = q.from_qc_id
     -- Questionnaire order (keputusan 6 Nov): newest-first put "tabungan" above "konsumsi" and corrections landed on the wrong item.
     WHERE i.enumerator_id = ? ORDER BY q.status = 'open' DESC, i.started_at, i.id, qu.ord`,
  )
    .bind(me.id)
    .all<{ current: string; options: string }>();
  return c.json({
    queries: results.map((q) => ({ ...q, options: JSON.parse(q.options), current: JSON.parse(q.current) })),
  });
});

pipeline.post('/queries/:id/answer', async (c) => {
  const me = c.get('me');
  const q = await c.env.DB.prepare(
    `SELECT q.id, q.status, q.record_id, i.id AS interview_id, i.enumerator_id, i.team_id FROM queries q
     JOIN records r ON r.id = q.record_id JOIN interviews i ON i.id = r.interview_id WHERE q.id = ?`,
  )
    .bind(c.req.param('id'))
    .first<{
      id: string;
      status: string;
      record_id: string;
      interview_id: string;
      enumerator_id: string;
      team_id: string;
    }>();
  if (!q) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  await assertTeamAccess(c, q.team_id);
  if (q.enumerator_id !== me.id) throw new HTTPException(403, { message: 'Query ini untuk enumerator lain.' });
  if (q.status !== 'open') throw new HTTPException(409, { message: 'Query sudah dijawab.' });
  await requireStage(c, 'qc');
  const body = (await c.req.json().catch(() => ({}))) as { response?: string; value?: Answer };
  const response = typeof body.response === 'string' ? body.response.trim().slice(0, 1000) : '';
  if (!response) throw new HTTPException(400, { message: 'Tulis jawaban untuk QC.' });
  await c.env.DB.batch([
    ...(body.value
      ? addVersion(c.env.DB, {
          recordId: q.record_id,
          value: cleanAnswer(body.value),
          actorId: me.id,
          actorRole: 'enumerator',
          changeType: 'edit',
          note: `Koreksi dari query: ${response}`,
        })
      : []),
    c.env.DB.prepare(
      "UPDATE queries SET status = 'answered', response = ?, responded_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
    ).bind(response, q.id),
    slip(c, q.interview_id, q.record_id, 'query_answered', response),
    activity(c, q.team_id, 'menjawab query QC'),
  ]);
  return c.json({ answered: true });
});

/** Supervisor approves the final data (SPEC 3: "setujui data akhir"). */
pipeline.post('/interviews/:id/approve', async (c) => {
  const iv = await loadFull(c, c.req.param('id'));
  assertHolder(c, iv, 'pm_supervisor');
  await requireStage(c, 'keputusan');
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE records SET state = 'approved' WHERE interview_id = ?").bind(iv.id),
    activity(c, iv.team_id, 'menyetujui data akhir'),
  ]);
  // The audit opens for the team once all planned interviews are final (keputusan 5 Nov).
  const audit = await openAuditIfDone(c.env.DB, iv.team_id);
  if (audit === 'opened') await activity(c, iv.team_id, 'semua data final; audit tim terbuka').run();
  return c.json({ approved: true, auditOpen: audit !== 'closed' });
});

/** Routing slip QC as CSV (SPEC 5.5). */
pipeline.get('/interviews/:id/slips.csv', async (c) => {
  const iv = await loadFull(c, c.req.param('id'));
  const { results } = await c.env.DB.prepare(
    `SELECT s.created_at, s.action, q.label, u.display_name AS actor, s.note FROM qc_slips s
     JOIN participants u ON u.id = s.actor_id LEFT JOIN records r ON r.id = s.record_id
     LEFT JOIN questions q ON q.id = r.question_id WHERE s.interview_id = ? ORDER BY s.created_at`,
  )
    .bind(iv.id)
    .all<{ created_at: string; action: string; label: string | null; actor: string; note: string | null }>();
  const cell = (v: string | null) => {
    const s = v ?? '';
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    'waktu,tindakan,pertanyaan,oleh,catatan',
    ...results.map((r) => [r.created_at, r.action, r.label, r.actor, r.note].map(cell).join(',')),
  ];
  return new Response('﻿' + lines.join('\n') + '\n', {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="routing-slip-${iv.id.slice(0, 8)}.csv"`,
    },
  });
});

export default pipeline;
