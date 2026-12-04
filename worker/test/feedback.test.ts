// Umpan balik (Tahap 5). Tim 1 (seed): ronde 1 kursi 1 mewawancarai kursi 2, kursi 3 observer (Sesi 1 dan 2).
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, calmAnswers, joinAs, staff, TEAM_A } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string, round = 1) => setEventPhase(env.DB, phase, round);

interface FbQuestion {
  key: string;
  answerType: string;
  mine: Record<string, unknown> | null;
  correct: boolean | null;
  mistake: string | null;
}

/**
 * Seat 1 interviews in session 1 and sends calm answers (= last period), except one price recorded as "tidak
 * tersedia"; then starts the session 2 interview without sending it.
 */
async function twoInterviews() {
  await setPhase('session1');
  const token = await joinAs(TEAM_A, 1);
  const id = (await api('/interviews', { token, body: {} })).json.id as string;
  const iv = (await api(`/interviews/${id}`, { token })).json;
  const answers = calmAnswers(iv.questions, iv.instrument.currentPeriod);
  const wrong = (iv.questions as { key: string; answerType: string; history: number[] }[]).find(
    (q) => q.answerType === 'price' && q.history.length,
  )!.key;
  answers[wrong] = { na: true };
  await api(`/interviews/${id}/draft`, { token, method: 'PUT', body: { answers } });
  expect((await api(`/interviews/${id}/submit`, { token, method: 'POST' })).status).toBe(200);
  const first = { id, token, wrong };
  await api('/observe/1/1', {
    token: await joinAs(TEAM_A, 3),
    method: 'PUT',
    body: { scores: { sapa: 'ya', netral: 'tidak' }, itemNotes: { netral: 'Menyebut harga kemarin' }, leading: 2 },
  });
  await setPhase('session2');
  const second = (await api('/interviews', { token: first.token, body: {} })).json.id as string;
  return { first: first.id, second, token: first.token, wrong: first.wrong };
}

describe('umpan balik', () => {
  it('tertutup sebelum fase Umpan balik, dan hanya untuk peserta', async () => {
    const { token } = await twoInterviews();
    expect((await api('/feedback', { token })).status).toBe(409);
    await setPhase('feedback');
    expect((await api('/feedback', { token: await staff('facilitator') })).status).toBe(403);
    expect((await api('/feedback', { token })).status).toBe(200);
    await setPhase('closed');
    expect((await api('/feedback', { token })).status).toBe(200);
  });

  it('jawaban dibanding kunci, jenis kesalahan, dan lembar observer', async () => {
    const { first, second, token, wrong } = await twoInterviews();
    await setPhase('feedback');
    const res = (await api('/feedback', { token })).json;
    expect(res.indicators.length).toBeGreaterThan(0);
    expect(res.interviews.map((i: { id: string }) => i.id)).toEqual([first, second]);

    const [s1, s2] = res.interviews;
    // Own official score: sent interviews only (Sesi 2 was not sent), probing from the observer sheet.
    expect(res.score.sessions[1]).toEqual({ accuracy: s1.correct / s1.scored, probing: 0.5 });
    expect(res.score.sessions[2]).toEqual({ accuracy: null, probing: null });
    expect(s1).toMatchObject({ session: 1, round: 1, status: 'submitted', respondent: 'Bunga H.' });
    expect(s1.scored).toBeGreaterThan(0);
    expect(s1.correct).toBeGreaterThan(0);
    expect(s1.correct).toBeLessThan(s1.scored);
    const qs = s1.questions as FbQuestion[];
    expect(qs.find((q) => q.key === wrong)).toMatchObject({ correct: false, mistake: 'na_missed' });
    expect(qs.filter((q) => q.correct === false).length).toBe(s1.scored - s1.correct);
    expect(qs.every((q) => (q.correct === false) === !!q.mistake)).toBe(true);
    // Free text is shown but not scored.
    expect(qs.find((q) => q.answerType === 'text')?.correct).toBeNull();
    expect(s1.observations).toEqual([
      {
        observer: 'Cahyo O.',
        staff: false,
        scores: { sapa: 'ya', netral: 'tidak' },
        itemNotes: { netral: 'Menyebut harga kemarin' },
        leading: 2,
        neutral: 0,
        notes: '',
      },
    ]);

    // Not sent before the session closed: nothing recorded, every keyed answer missing.
    expect(s2).toMatchObject({ session: 2, status: 'in_progress', correct: 0, observations: [] });
    expect((s2.questions as FbQuestion[]).every((q) => q.mine === null)).toBe(true);
  });

  it('peserta hanya melihat wawancara yang ia lakukan', async () => {
    await twoInterviews();
    await setPhase('feedback');
    expect((await api('/feedback', { token: await joinAs(TEAM_A, 2) })).json.interviews).toEqual([]);
  });
});
