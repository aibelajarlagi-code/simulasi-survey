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

/** Joins as the n-th member (seat n) of a team and returns the token. */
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
    // Identity and other free text: any non-empty text.
    if (q.answerType === 'text') answers[q.key] = { text: 'Isian latihan' };
    else if (q.answerType === 'multi_choice') answers[q.key] = { choices: [0] };
    // SK: the comparison month must be picked (any month passes the enumerator-side check).
    else if (q.answerType === 'choice' || q.answerType === 'scale5')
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

/**
 * The current round's enumerator (seat = round, as in the seed) starts, fills calmly, and submits the round's
 * interview. Requires a session phase.
 */
export async function submittedInterview(team: string) {
  const ev = await env.DB.prepare('SELECT round FROM events').first<{ round: number }>();
  const token = await joinAs(team, ev!.round);
  const start = await api('/interviews', { token, body: {} });
  if (start.status >= 300) throw new Error(`start failed: ${start.status} ${start.text}`);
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
