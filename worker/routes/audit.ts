// Audit Data (SPEC 5.7): linimasa per record, temuan tim, hasil pengungkapan, komitmen perbaikan.
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { injectionsVisible, isStaff, viewedTeam } from '../lib/access';
import { auditQuality, catchable, compareModes, loadScoreFacts } from '../lib/scoring';
import { assertStageOpen, canWork, loadGate, stageOpen } from '../lib/stages';
import type { AppEnv } from '../lib/types';
import { toPublicVersion, type VersionRow } from '../lib/versions';
import { activity } from './interviews';

const audit = new Hono<AppEnv>();

export const FINDING_STAGES = ['wawancara', 'pencatatan', 'input', 'qc', 'sistem'] as const;
export const ERROR_TYPES = ['unit', 'swap', 'missing', 'outlier', 'period', 'format', 'choice', 'other'] as const;
const TEAM_ROLES = ['pm_supervisor', 'enumerator', 'data_entry', 'qc_officer'];

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** SPEC 5.7: one to three sentences. */
export function sentenceCount(s: string): number {
  return s
    .split(/[.!?]+(?:\s+|$)/)
    .map((x) => x.trim())
    .filter(Boolean).length;
}

async function teamState(db: D1Database, teamId: string) {
  return (await db
    .prepare('SELECT findings_submitted_at, revealed_at FROM teams WHERE id = ?')
    .bind(teamId)
    .first<{ findings_submitted_at: string | null; revealed_at: string | null }>())!;
}

/** Participants work on their own team's audit once it is open (per tim sejak keputusan 5 Nov). */
async function assertCanWork(c: Context<AppEnv>) {
  const me = c.get('me');
  if (isStaff(me) || !me.teamId)
    throw new HTTPException(403, { message: 'Hanya anggota tim yang bisa mengisi audit.' });
  await assertStageOpen(c.env.DB, me.teamId, 'audit');
  return me.teamId;
}

audit.get('/audit', async (c) => {
  const me = c.get('me');
  const teamId = await viewedTeam(c);
  const gate = await loadGate(c.env.DB, teamId);
  if (!isStaff(me) && !stageOpen('audit', gate))
    throw new HTTPException(409, {
      message: 'Audit terbuka setelah semua wawancara tim disetujui sebagai data akhir.',
    });
  const phase = gate.phase;
  const db = c.env.DB;
  const revealed = await injectionsVisible(c, teamId);
  const [state, ivs, versions, people, questions, findings, commitments] = await db.batch([
    db.prepare('SELECT findings_submitted_at, revealed_at, instrument_id FROM teams WHERE id = ?').bind(teamId),
    db
      .prepare(
        `SELECT i.id, i.enumerator_id, i.submitted_at, p.key AS persona_key, p.name AS persona FROM interviews i
         JOIN personas p ON p.id = i.persona_id WHERE i.team_id = ? AND i.status = 'submitted' ORDER BY i.submitted_at`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT v.*, h.role AS handoff_actor_role, r.interview_id, q.key AS question_key FROM record_versions v
         JOIN records r ON r.id = v.record_id JOIN interviews i ON i.id = r.interview_id
         JOIN questions q ON q.id = r.question_id LEFT JOIN participants h ON h.id = v.handoff_actor_id
         WHERE i.team_id = ? AND i.status = 'submitted' ORDER BY v.record_id, v.version_no`,
      )
      .bind(teamId),
    db.prepare('SELECT id, display_name, role FROM participants WHERE team_id = ?').bind(teamId),
    db
      .prepare(
        `SELECT q.key, q.label, q.answer_type, q.unit_options, q.unit_rule, q.options, q.percent_group, q.blank_allowed, q.validation
         FROM questions q JOIN teams t ON t.instrument_id = q.instrument_id WHERE t.id = ? ORDER BY q.ord`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT f.id, f.record_id, f.suspected_stage, f.error_type, f.cause, f.prevention, f.created_at, u.display_name AS author
         FROM audit_findings f LEFT JOIN participants u ON u.id = f.submitted_by WHERE f.team_id = ? ORDER BY f.created_at`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT c.id, c.role, c.text, c.rating, c.updated_at, u.display_name AS author FROM commitments c
         LEFT JOIN participants u ON u.id = c.author_id WHERE c.team_id = ?`,
      )
      .bind(teamId),
  ]);
  const st = state.results[0] as { findings_submitted_at: string | null; revealed_at: string | null };
  const names = new Map((people.results as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  const vrows = versions.results as (VersionRow & { interview_id: string; question_key: string })[];

  const records = new Map<string, { id: string; key: string; versions: unknown[] }>();
  const byInterview = new Map<string, { id: string; key: string; versions: unknown[] }[]>();
  for (const v of vrows) {
    let rec = records.get(v.record_id);
    if (!rec) {
      rec = { id: v.record_id, key: v.question_key, versions: [] };
      records.set(v.record_id, rec);
      byInterview.set(v.interview_id, [...(byInterview.get(v.interview_id) ?? []), rec]);
    }
    const pub = toPublicVersion(v, revealed);
    rec.versions.push({ ...pub, actorName: pub.actorId ? (names.get(pub.actorId) ?? null) : null });
  }

  let reveal = null;
  if (revealed) {
    const { facts } = await loadScoreFacts(db, me.eventId, teamId);
    const q = auditQuality(facts.injections, facts.findings);
    const canCatch = facts.injections.filter(catchable);
    reveal = {
      injections: facts.injections.map((i) => ({
        id: i.id,
        type: i.type,
        trigger: i.trigger,
        interviewId: i.interviewId,
        questionKey: i.questionKey,
        recordIds: i.recordIds,
        caught: catchable(i) ? i.caught : null,
        found: i.found,
      })),
      precision: q.precision,
      recall: q.recall,
      caught: canCatch.filter((i) => i.caught).length,
      catchable: canCatch.length,
      modes: compareModes(facts.interviews ?? []),
    };
  }

  return c.json({
    phase,
    revealed,
    findingsSubmittedAt: st.findings_submitted_at,
    auditOpen: gate.auditOpen,
    canWork: !isStaff(me) && canWork('audit', gate),
    questions: questions.results.map((r) => {
      const row = r as Record<string, string>;
      return {
        key: row.key,
        label: row.label,
        answerType: row.answer_type,
        unitOptions: JSON.parse(row.unit_options),
        unitRule: JSON.parse(row.unit_rule),
        options: JSON.parse(row.options),
        percentGroup: row.percent_group,
        blankAllowed: !!row.blank_allowed,
        validation: JSON.parse(row.validation),
      };
    }),
    interviews: (
      ivs.results as { id: string; enumerator_id: string; submitted_at: string; persona_key: string; persona: string }[]
    ).map((iv) => ({
      id: iv.id,
      persona: iv.persona,
      personaKey: iv.persona_key,
      enumerator: names.get(iv.enumerator_id) ?? null,
      records: byInterview.get(iv.id) ?? [],
    })),
    findings: findings.results,
    commitments: commitments.results,
    reveal,
  });
});

audit.post('/audit/findings', async (c) => {
  const teamId = await assertCanWork(c);
  const db = c.env.DB;
  const st = await teamState(db, teamId);
  if (st.findings_submitted_at || st.revealed_at)
    throw new HTTPException(409, { message: 'Temuan tim sudah dikirim dan tidak bisa diubah.' });
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const recordId = text(body.recordId, 100);
  const rec = await db
    .prepare('SELECT r.id FROM records r JOIN interviews i ON i.id = r.interview_id WHERE r.id = ? AND i.team_id = ?')
    .bind(recordId, teamId)
    .first();
  if (!rec) throw new HTTPException(400, { message: 'Pilih record dari data tim.' });
  if (!FINDING_STAGES.includes(body.stage as (typeof FINDING_STAGES)[number]))
    throw new HTTPException(400, { message: 'Pilih tahap masuknya kesalahan.' });
  if (!ERROR_TYPES.includes(body.errorType as (typeof ERROR_TYPES)[number]))
    throw new HTTPException(400, { message: 'Pilih jenis kesalahan.' });
  const cause = text(body.cause, 500);
  if (!cause) throw new HTTPException(400, { message: 'Tulis akar masalahnya.' });
  const prevention = text(body.prevention, 500) || null;
  const id = crypto.randomUUID();
  await db
    .prepare(
      'INSERT INTO audit_findings (id, team_id, record_id, suspected_stage, error_type, cause, prevention, submitted_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(id, teamId, recordId, body.stage, body.errorType, cause, prevention, c.get('me').id)
    .run();
  return c.json({ id });
});

audit.delete('/audit/findings/:id', async (c) => {
  const teamId = await assertCanWork(c);
  const st = await teamState(c.env.DB, teamId);
  if (st.findings_submitted_at || st.revealed_at)
    throw new HTTPException(409, { message: 'Temuan tim sudah dikirim dan tidak bisa diubah.' });
  const res = await c.env.DB.prepare('DELETE FROM audit_findings WHERE id = ? AND team_id = ?')
    .bind(c.req.param('id'), teamId)
    .run();
  if (!res.meta.changes) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  return c.json({ deleted: true });
});

/** The supervisor sends the team's findings to the facilitator; after that they are locked. */
audit.post('/audit/findings/submit', async (c) => {
  const teamId = await assertCanWork(c);
  if (c.get('me').role !== 'pm_supervisor')
    throw new HTTPException(403, { message: 'Temuan tim dikirim oleh supervisor.' });
  const db = c.env.DB;
  const n = await db
    .prepare('SELECT COUNT(*) AS n FROM audit_findings WHERE team_id = ?')
    .bind(teamId)
    .first<{ n: number }>();
  if (!n?.n) throw new HTTPException(400, { message: 'Tambahkan minimal satu temuan.' });
  const res = await db.batch([
    db
      .prepare(
        "UPDATE teams SET findings_submitted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND findings_submitted_at IS NULL",
      )
      .bind(teamId),
    activity(c, teamId, `mengirim ${n.n} temuan audit ke fasilitator`),
  ]);
  if (!res[0].meta.changes) throw new HTTPException(409, { message: 'Temuan tim sudah dikirim.' });
  return c.json({ submitted: true });
});

/** Each role writes the team's improvement commitment for that role (SPEC 5.7, 1-3 sentences). */
audit.put('/audit/commitments', async (c) => {
  const teamId = await assertCanWork(c);
  const me = c.get('me');
  if (!TEAM_ROLES.includes(me.role)) throw new HTTPException(403, { message: 'Peran Anda tidak mengisi komitmen.' });
  const body = (await c.req.json().catch(() => ({}))) as { text?: unknown };
  const value = text(body.text, 600);
  const n = sentenceCount(value);
  if (n < 1 || n > 3) throw new HTTPException(400, { message: 'Tulis satu sampai tiga kalimat.' });
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO commitments (id, team_id, role, text, author_id, updated_at) VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT (team_id, role) DO UPDATE SET text = excluded.text, author_id = excluded.author_id, updated_at = excluded.updated_at`,
    ).bind(crypto.randomUUID(), teamId, me.role, value, me.id),
    activity(c, teamId, 'menyimpan komitmen perbaikan'),
  ]);
  return c.json({ saved: true });
});

export default audit;
