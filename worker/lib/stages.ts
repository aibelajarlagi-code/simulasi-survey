// Tahap kerja tim dan status yang tampil di Beranda Tim (SPEC 5.1).
// Keputusan 5 Nov: tahap dibuka per tim secara berurutan, bukan oleh fase acara. Fase acara tinggal
// Persiapan (setup), Berjalan (nilai lain), dan Selesai (closed).
import { HTTPException } from 'hono/http-exception';
import type { Phase } from './types';

export const STAGES = ['rencana', 'wawancara', 'input', 'qc', 'keputusan', 'audit'] as const;
export type Stage = (typeof STAGES)[number];
export type StageStatus = 'done' | 'running' | 'waiting' | 'locked';

/** Every phase between setup and closed (including the older per-session ones) means the event is running. */
export const isRunning = (phase: Phase) => phase !== 'setup' && phase !== 'closed';

/** What a team has reached, which decides the stages it can open. */
export interface TeamGate {
  phase: Phase;
  planConfirmed: boolean;
  /** Interviews started before the plan was confirmed (older data) keep the later stages open. */
  hasInterviews: boolean;
  /** Set when every planned interview is approved as final data, or by the facilitator. */
  auditOpen: boolean;
}

export async function loadGate(db: D1Database, teamId: string): Promise<TeamGate> {
  const r = await db
    .prepare(
      `SELECT e.phase, t.audit_opened_at, f.confirmed_at,
         EXISTS (SELECT 1 FROM interviews i WHERE i.team_id = t.id) AS has_iv
       FROM teams t JOIN events e ON e.id = t.event_id LEFT JOIN field_plans f ON f.team_id = t.id WHERE t.id = ?`,
    )
    .bind(teamId)
    .first<{ phase: Phase; audit_opened_at: string | null; confirmed_at: string | null; has_iv: number }>();
  if (!r) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  return {
    phase: r.phase,
    planConfirmed: !!r.confirmed_at,
    hasInterviews: !!r.has_iv,
    auditOpen: !!r.audit_opened_at,
  };
}

/**
 * Rencana opens when the event runs; interviews, input, QC and decisions once the supervisor confirmed the plan
 * (the work itself arrives by handoff or inject card); audit once the team's data is final.
 */
export function stageOpen(stage: Stage, g: TeamGate): boolean {
  if (g.phase === 'setup') return false;
  if (stage === 'rencana') return true;
  if (stage === 'audit') return g.auditOpen;
  return g.planConfirmed || g.hasInterviews;
}

/** Writes need the stage open and the event not closed. */
export const canWork = (stage: Stage, g: TeamGate) => g.phase !== 'closed' && stageOpen(stage, g);

const LOCKED: Record<Stage, string> = {
  rencana: 'Acara belum dimulai fasilitator.',
  wawancara: 'Wawancara terbuka setelah supervisor mengonfirmasi rencana lapangan.',
  input: 'Tahap ini terbuka setelah supervisor mengonfirmasi rencana lapangan.',
  qc: 'Tahap ini terbuka setelah supervisor mengonfirmasi rencana lapangan.',
  keputusan: 'Tahap ini terbuka setelah supervisor mengonfirmasi rencana lapangan.',
  audit: 'Audit terbuka setelah semua wawancara tim disetujui sebagai data akhir.',
};

/** Throws 409 unless the team may work on the stage now. */
export async function assertStageOpen(db: D1Database, teamId: string | null, stage: Stage): Promise<TeamGate> {
  if (!teamId) throw new HTTPException(403, { message: 'Hanya anggota tim yang bisa melakukan ini.' });
  const g = await loadGate(db, teamId);
  if (g.phase === 'closed') throw new HTTPException(409, { message: 'Acara sudah ditutup fasilitator.' });
  if (!stageOpen(stage, g)) throw new HTTPException(409, { message: LOCKED[stage] });
  return g;
}

/**
 * Opens the audit for the team once every respondent in the confirmed plan (or, without assignments, every
 * interview started) has been approved as final data by the supervisor. 'opened' = opened by this call.
 */
export async function openAuditIfDone(db: D1Database, teamId: string): Promise<'opened' | 'open' | 'closed'> {
  const [team, plan, ivs] = await db.batch([
    db.prepare('SELECT audit_opened_at, instrument_id FROM teams WHERE id = ?').bind(teamId),
    db.prepare('SELECT data FROM field_plans WHERE team_id = ? AND confirmed_at IS NOT NULL').bind(teamId),
    db
      .prepare(
        `SELECT p.key, i.id,
           EXISTS (SELECT 1 FROM records r WHERE r.interview_id = i.id) AND
           NOT EXISTS (SELECT 1 FROM records r WHERE r.interview_id = i.id AND r.state != 'approved') AS final
         FROM interviews i JOIN personas p ON p.id = i.persona_id WHERE i.team_id = ?`,
      )
      .bind(teamId),
  ]);
  const t = team.results[0] as { audit_opened_at: string | null } | undefined;
  if (!t) return 'closed';
  if (t.audit_opened_at) return 'open';
  const rows = ivs.results as { key: string; final: number }[];
  const data = (plan.results[0] as { data?: string } | undefined)?.data;
  const planned = Object.keys(
    (data ? (JSON.parse(data) as { assignments?: Record<string, string> }) : {}).assignments ?? {},
  );
  const finalKeys = new Set(rows.filter((r) => r.final).map((r) => r.key));
  const done = planned.length ? planned.every((k) => finalKeys.has(k)) : rows.length > 0 && rows.every((r) => r.final);
  if (!done) return 'closed';
  await db
    .prepare(
      "UPDATE teams SET audit_opened_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND audit_opened_at IS NULL",
    )
    .bind(teamId)
    .run();
  return 'opened';
}

export interface TeamProgress {
  planConfirmed: boolean;
  /** Number of interviews held by each role. */
  holders: Partial<Record<'enumerator' | 'data_entry' | 'qc_officer' | 'pm_supervisor', number>>;
  dispatches: number;
  decided: number;
  revealed: boolean;
  commitments: number;
}

function progressStatus(stage: Stage, p: TeamProgress): Exclude<StageStatus, 'locked'> {
  const h = (k: keyof TeamProgress['holders']) => p.holders[k] ?? 0;
  const total = h('enumerator') + h('data_entry') + h('qc_officer') + h('pm_supervisor');
  switch (stage) {
    case 'rencana':
      return p.planConfirmed ? 'done' : 'running';
    case 'wawancara':
      return total > 0 && h('enumerator') === 0 ? 'done' : 'running';
    case 'input':
      if (h('data_entry') > 0) return 'running';
      return total > 0 && h('enumerator') === 0 ? 'done' : 'waiting';
    case 'qc':
      if (h('qc_officer') > 0) return 'running';
      return total > 0 && h('pm_supervisor') === total ? 'done' : 'waiting';
    case 'keputusan':
      if (!p.dispatches) return 'waiting';
      return p.decided === p.dispatches ? 'done' : 'running';
    case 'audit':
      return p.revealed && p.commitments > 0 ? 'done' : 'running';
  }
}

export function stageStatuses(g: TeamGate, p: TeamProgress): { key: Stage; status: StageStatus }[] {
  return STAGES.map((key) => ({ key, status: stageOpen(key, g) ? progressStatus(key, p) : 'locked' }));
}
