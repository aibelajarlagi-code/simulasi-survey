import { env } from 'cloudflare:workers';
import { app } from '../index';

export const EVENT = 'SF0611';
export const TEAM_A = 'PSR1KQ';
export const TEAM_B = 'UKN7FZ';

export async function api(path: string, init: { method?: string; token?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (init.token) headers.authorization = `Bearer ${init.token}`;
  const res = await app.request(
    '/api' + path,
    {
      method: init.method ?? (init.body ? 'POST' : 'GET'),
      headers,
      body: init.body ? JSON.stringify(init.body) : undefined,
    },
    env,
  );
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // Binary responses (photos) are not JSON.
  }
  return { status: res.status, text, json, type: res.headers.get('content-type') };
}

/** Joins as the n-th member (1 = supervisor, 2 = enumerator, ...) of a team and returns the token. */
export async function joinAs(teamCode: string, n: number): Promise<string> {
  const res = await api('/join', { body: { joinCode: EVENT, teamCode, participantId: `pt_${teamCode}_${n}` } });
  if (res.status !== 200) throw new Error(`join failed: ${res.status} ${res.text}`);
  return res.json.token;
}

export async function staff(role: 'facilitator' | 'observer'): Promise<string> {
  const res = await api('/staff/login', { body: { joinCode: EVENT, pin: '0611', role } });
  if (res.status !== 200) throw new Error(`staff login failed: ${res.status} ${res.text}`);
  return res.json.token;
}

/**
 * Creates an interview for a team with one record whose history is:
 * entry by the enumerator -> injected unit swap during the data entry -> QC handoff.
 */
export async function interviewWithInjection(teamCode: string): Promise<{ interviewId: string; recordId: string }> {
  const team = await env.DB.prepare(
    'SELECT t.id, i.survey_key FROM teams t JOIN instruments i ON i.id = t.instrument_id WHERE t.code = ?',
  )
    .bind(teamCode)
    .first<{ id: string; survey_key: string }>();
  const q = await env.DB.prepare('SELECT id FROM questions WHERE instrument_id = ? ORDER BY ord LIMIT 1')
    .bind('ins_' + team!.survey_key)
    .first<{ id: string }>();
  const interviewId = `iv_${teamCode}`,
    recordId = `rec_${teamCode}`;
  const enumerator = `pt_${teamCode}_2`,
    dataEntry = `pt_${teamCode}_4`;
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO interviews (id, team_id, enumerator_id, persona_id, channel, status, holder) VALUES (?, ?, ?, ?, 'face_to_face', 'submitted', 'qc_officer')",
    ).bind(interviewId, team!.id, enumerator, `per_${team!.survey_key}_r1`),
    env.DB.prepare('INSERT INTO records (id, interview_id, question_id) VALUES (?, ?, ?)').bind(
      recordId,
      interviewId,
      q!.id,
    ),
    env.DB.prepare(
      "INSERT INTO record_versions (id, record_id, version_no, value, actor_id, actor_role, change_type) VALUES (?, ?, 1, ?, ?, 'enumerator', 'entry')",
    ).bind(`v1_${teamCode}`, recordId, JSON.stringify({ amount: 14500, unit: 'kg' }), enumerator),
    env.DB.prepare(
      "INSERT INTO record_versions (id, record_id, version_no, value, actor_id, actor_role, change_type, note, is_injected, handoff_actor_id) VALUES (?, ?, 2, ?, NULL, 'system', 'injected', 'unit_swap kg->ons', 1, ?)",
    ).bind(`v2_${teamCode}`, recordId, JSON.stringify({ amount: 14500, unit: 'ons' }), dataEntry),
    env.DB.prepare(
      "INSERT INTO injection_rules (id, event_id, cluster_id, team_id, trigger, mutation, target, status, fired_record_id, fired_at) SELECT ?, t.event_id, t.cluster_id, t.id, 'data_entry_to_qc', ?, '{}', 'fired', ?, 'now' FROM teams t WHERE t.id = ?",
    ).bind(`ir_fired_${teamCode}`, JSON.stringify({ type: 'unit_swap', from: 'kg', to: 'ons' }), recordId, team!.id),
  ]);
  return { interviewId, recordId };
}

interface SeedQuestion {
  key: string;
  answerType: string;
  unitRule: { std?: string };
  validation?: { askMonth?: boolean };
  history: number[];
}

/** Answers equal to last period: no anomaly (prices also get "sama dengan periode kapan"); no history: N/A. */
export function calmAnswers(questions: SeedQuestion[], period: string) {
  const answers: Record<string, Record<string, unknown>> = {};
  for (const q of questions) {
    const prev = q.history[q.history.length - 1];
    if (q.answerType === 'text') continue;
    // SK: the comparison month must be picked (any month passes the enumerator-side check).
    if (q.answerType === 'choice' || q.answerType === 'scale5')
      answers[q.key] = { choice: prev ?? 0, ...(q.validation?.askMonth ? { month: 'Mei 2026' } : {}) };
    // Without history (a commodity the actor does not sell): "tidak tersedia".
    else if (prev == null) answers[q.key] = { na: true };
    // A reason too: an actor may differ from the other respondents on purpose (SK K3), which asks for one.
    else
      answers[q.key] = {
        amount: prev,
        unit: q.unitRule.std,
        period,
        same_as: 'periode lalu',
        reason: 'Sesuai jawaban responden',
      };
  }
  return answers;
}

/** An enumerator starts, fills calmly, and submits an interview. Requires the interview phase. */
export async function submittedInterview(team: string, member: number, personaKey: string) {
  const token = await joinAs(team, member);
  const start = await api('/interviews', { token, body: { personaKey } });
  const id = start.json.id as string;
  const iv = (await api(`/interviews/${id}`, { token })).json;
  await api(`/interviews/${id}/draft`, {
    token,
    method: 'PUT',
    body: { answers: calmAnswers(iv.questions, iv.instrument.currentPeriod) },
  });
  const res = await api(`/interviews/${id}/submit`, { token, method: 'POST' });
  if (res.status !== 200) throw new Error(`submit failed: ${res.status} ${res.text}`);
  return { id, token };
}
