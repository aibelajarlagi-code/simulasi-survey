// Mode kertas (keputusan 4 Nov): supervisor menandai responden kertas, enumerator menyerahkan lembar,
// data entry mengetiknya, lalu data mengalir seperti biasa dan dibandingkan dengan wawancara aplikasi.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, calmAnswers, joinAs, staff, submittedInterview, TEAM_A } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);
const SUP = 1;
const ENUM = 2;
const ENUM2 = 3;
const DE = 4;

async function paperPlan() {
  await setPhase('preparation');
  const sup = await joinAs(TEAM_A, SUP);
  const res = await api('/plan', {
    token: sup,
    method: 'PUT',
    body: {
      objective: 'Harga hari ini',
      // Pak Joko (r2) sells rice, so the sheet has prices with history to type and to get wrong.
      assignments: { r2: `pt_${TEAM_A}_${ENUM}` },
      modes: { r2: 'paper', r1: 'app' },
    },
  });
  expect(res.status).toBe(200);
  expect(res.json.plan.modes).toEqual({ r2: 'paper' });
  return sup;
}

describe('mode kertas', () => {
  it('supervisor menandai responden kertas; mode tidak dikenal ditolak', async () => {
    const sup = await paperPlan();
    expect((await api('/plan', { token: sup })).json.plan.modes).toEqual({ r2: 'paper' });
    const bad = await api('/plan', { token: sup, method: 'PUT', body: { objective: 'x', modes: { zz: 'paper' } } });
    expect(bad.status).toBe(400);
  });

  it('enumerator menyerahkan lembar, data entry mengetik, lalu data masuk antrean data entry', async () => {
    await paperPlan();
    await setPhase('interview');
    const enu = await joinAs(TEAM_A, ENUM);
    const de = await joinAs(TEAM_A, DE);

    const list = (await api('/interviews', { token: enu })).json.respondents;
    expect(list.find((r: { key: string }) => r.key === 'r2').mode).toBe('paper');
    expect(list.find((r: { key: string }) => r.key === 'r1').mode).toBe('app');

    const id = (await api('/interviews', { token: enu, body: { personaKey: 'r2' } })).json.id as string;
    const atEnu = (await api(`/interviews/${id}`, { token: enu })).json;
    expect(atEnu.interview).toMatchObject({ mode: 'paper', canEdit: false, canHandPaper: true });

    // Nobody types before the sheet is handed over; the enumerator never types.
    expect((await api(`/interviews/${id}/draft`, { token: enu, method: 'PUT', body: { answers: {} } })).status).toBe(
      403,
    );
    expect((await api(`/interviews/${id}/draft`, { token: de, method: 'PUT', body: { answers: {} } })).status).toBe(
      403,
    );

    expect((await api(`/interviews/${id}/paper-handoff`, { token: enu, body: { evidence: true } })).status).toBe(400);
    expect((await api(`/interviews/${id}/paper-handoff`, { token: de, body: { checked: true } })).status).toBe(403);
    const handed = await api(`/interviews/${id}/paper-handoff`, {
      token: enu,
      body: { checked: true, evidence: true, flags: ['terburu_buru'] },
    });
    expect(handed.status).toBe(200);
    expect((await api(`/interviews/${id}/paper-handoff`, { token: enu, body: { checked: true } })).status).toBe(409);

    const sheets = (await api('/pipeline', { token: de })).json.sheets;
    expect(sheets).toEqual([expect.objectContaining({ id, withDataEntry: true, typed: 0 })]);

    const iv = (await api(`/interviews/${id}`, { token: de })).json;
    expect(iv.interview).toMatchObject({ canEdit: true, canHandPaper: false });
    const answers = calmAnswers(iv.questions, iv.instrument.currentPeriod);
    const numeric = iv.questions.filter((q: { answerType: string }) => q.answerType === 'price');
    const [blankQ, oddQ] = [numeric[0], numeric[1]];
    delete answers[blankQ.key];
    // An anomaly typed as written on the sheet, without the respondent's reason.
    const prev = oddQ.history[oddQ.history.length - 1];
    answers[oddQ.key] = { amount: prev * 3, unit: oddQ.unitRule.std, period: iv.instrument.currentPeriod };

    await api(`/interviews/${id}/draft`, { token: de, method: 'PUT', body: { answers, flags: [] } });
    const missing = await api(`/interviews/${id}/submit`, { token: de, method: 'POST' });
    expect(missing.status).toBe(400);
    expect(missing.json.missing).toEqual([blankQ.key]);

    answers[blankQ.key] = { blank: true, note: 'Tulisan luntur' };
    await api(`/interviews/${id}/draft`, { token: de, method: 'PUT', body: { answers } });
    expect((await api(`/interviews/${id}/submit`, { token: de, method: 'POST' })).status).toBe(200);

    const row = await env.DB.prepare(
      'SELECT status, holder, quality_flags, paper_handed_at FROM interviews WHERE id = ?',
    )
      .bind(id)
      .first<{ status: string; holder: string; quality_flags: string; paper_handed_at: string | null }>();
    expect(row).toMatchObject({ status: 'submitted', holder: 'data_entry' });
    expect(JSON.parse(row!.quality_flags)).toEqual(['terburu_buru']);
    expect(row!.paper_handed_at).toBeTruthy();

    const { results: handoffs } = await env.DB.prepare('SELECT trigger, actor_id FROM handoffs WHERE interview_id = ?')
      .bind(id)
      .all();
    expect(handoffs).toEqual([{ trigger: 'enumerator_to_data_entry', actor_id: `pt_${TEAM_A}_${ENUM}` }]);

    const { results: entries } = await env.DB.prepare(
      `SELECT q.key, v.value, v.actor_role, v.note FROM record_versions v JOIN records r ON r.id = v.record_id
       JOIN questions q ON q.id = r.question_id WHERE r.interview_id = ? AND v.version_no = 1`,
    )
      .bind(id)
      .all<{ key: string; value: string; actor_role: string; note: string }>();
    expect(entries.every((e) => e.actor_role === 'data_entry' && e.note === 'Diketik dari lembar kertas')).toBe(true);
    expect(JSON.parse(entries.find((e) => e.key === blankQ.key)!.value)).toEqual({
      blank: true,
      note: 'Tulisan luntur',
    });
    expect(JSON.parse(entries.find((e) => e.key === oddQ.key)!.value)).toMatchObject({ confirmed_anomaly: true });

    // Second versions come from the typist's handoff (or a disguised injection), never from the enumerator.
    const { results: second } = await env.DB.prepare(
      `SELECT v.actor_role, v.change_type, v.handoff_actor_id FROM record_versions v JOIN records r ON r.id = v.record_id
       WHERE r.interview_id = ? AND v.version_no = 2`,
    )
      .bind(id)
      .all<{ actor_role: string; change_type: string; handoff_actor_id: string | null }>();
    expect(second.length).toBe(entries.length);
    for (const v of second) {
      if (v.change_type === 'injected') expect(v.handoff_actor_id).toBe(`pt_${TEAM_A}_${DE}`);
      else expect(v).toMatchObject({ actor_role: 'data_entry', change_type: 'handoff' });
    }

    // The sheet is now in data entry's review queue, labelled as paper.
    const pipe = (await api('/pipeline', { token: de })).json;
    expect(pipe.sheets).toEqual([]);
    expect(pipe.interviews.find((x: { id: string }) => x.id === id)).toMatchObject({
      mode: 'paper',
      holder: 'data_entry',
    });
    await setPhase('qc');
    const review = (await api(`/interviews/${id}/review`, { token: de })).json;
    expect(review.interview).toMatchObject({ mode: 'paper', canAct: true });
    expect((await api(`/interviews/${id}/handoff`, { token: de, body: { checked: true } })).status).toBe(200);
  });

  it('perbandingan kertas vs aplikasi di dasbor skor', async () => {
    await paperPlan();
    await setPhase('interview');
    await submittedInterview(TEAM_A, ENUM2, 'r1');
    const enu = await joinAs(TEAM_A, ENUM);
    const de = await joinAs(TEAM_A, DE);
    const id = (await api('/interviews', { token: enu, body: { personaKey: 'r2' } })).json.id as string;
    await api(`/interviews/${id}/paper-handoff`, { token: enu, body: { checked: true, evidence: true } });
    const iv = (await api(`/interviews/${id}`, { token: de })).json;
    const answers = calmAnswers(iv.questions, iv.instrument.currentPeriod);
    const first = iv.questions.find((q: { answerType: string }) => q.answerType !== 'text');
    answers[first.key] = { blank: true };
    await api(`/interviews/${id}/draft`, { token: de, method: 'PUT', body: { answers } });
    expect((await api(`/interviews/${id}/submit`, { token: de, method: 'POST' })).status).toBe(200);

    const scores = (await api('/facilitator/scores', { token: await staff('facilitator') })).json;
    const [app, paper] = scores.modes.all;
    expect(app).toMatchObject({ mode: 'app', interviews: 1, blankRate: 0, unexplained: 0 });
    expect(paper.mode).toBe('paper');
    expect(paper.interviews).toBe(1);
    expect(paper.blankRate).toBeGreaterThan(0);
    expect(scores.modes.teams.find((t: { code: string }) => t.code === TEAM_A).modes[1].interviews).toBe(1);
  });
});
