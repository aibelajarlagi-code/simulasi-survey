// Panduan responden (Tahap 3). Persona tim 1 (seed): kursi 1 r1/r4, kursi 2 r2/r3, kursi 3 r3/r1.
// Sesi 1: ronde r, kursi r mewawancarai kursi berikutnya (kursi 2 mewawancarai r3 di ronde 2).
// Sesi 2: kursi 2 memerankan r3, persona yang ia wawancarai di Sesi 1.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, joinAs, staff, submittedInterview, TEAM_A } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string, round = 1) => setEventPhase(env.DB, phase, round);
const guideOf = async (seat: number) => api('/guide', { token: await joinAs(TEAM_A, seat) });

interface GuideQ {
  key: string;
  answer: Record<string, unknown> | null;
  prior: number | null;
}

describe('panduan persona', () => {
  it('hanya untuk peserta, dan hanya saat sesi simulasi berjalan', async () => {
    expect((await guideOf(1)).status).toBe(409);
    expect((await api('/guide', { token: await staff('facilitator') })).status).toBe(403);
    await setPhase('feedback');
    expect((await guideOf(1)).status).toBe(409);
  });

  it('berisi jawaban persona yang diperankan di sesi ini, bukan persona lain', async () => {
    await setPhase('session1');
    const res = await guideOf(1);
    expect(res.status).toBe(200);
    expect(res.json.persona).toMatchObject({ key: 'r1', name: 'Bu Yusnita' });
    // Seat 1 is interviewed by seat 3 in round 3.
    expect(res.json.myRound).toEqual({ round: 3, enumerator: 'Cahyo O.' });
    expect(res.json.questions).toHaveLength(24);
    const q = (k: string) => res.json.questions.find((x: GuideQ) => x.key === k) as GuideQ;
    expect(q('nama_pasar').answer).toHaveProperty('text');
    expect(q('beras_medium').answer).toEqual({ na: true });
    expect(q('cabai_rawit').answer).toMatchObject({ amount: 37000, unit: 'kg' });
    expect(q('cabai_rawit').prior).toBe(35500);
    expect((await guideOf(2)).json.persona.key).toBe('r2');
  });

  it('memuat tantangan: jawaban awal, probing yang membuka jawaban tepat, lalu jawaban tepat', async () => {
    await setPhase('session1');
    const qs = (await guideOf(1)).json.questions as (GuideQ & { challenge: Record<string, string> | null })[];
    const challenged = qs.filter((q) => q.challenge);
    // Persona r1 has difficulty 2: four challenges, each with the three steps.
    expect(challenged).toHaveLength(4);
    for (const q of challenged)
      expect(q.challenge).toMatchObject({
        first: expect.any(String),
        probe: expect.any(String),
        then: expect.any(String),
      });
    expect(challenged.find((q) => q.challenge!.kind === 'kosong')?.answer).toEqual({ na: true });
  });

  it('tertutup bila peserta belum mengirim wawancaranya atas persona yang sama', async () => {
    // Seat 2 interviews r3 in session 1 round 2, and plays r3 in session 2.
    await setPhase('session2');
    const blocked = await guideOf(2);
    expect(blocked.status).toBe(409);
    expect(blocked.json.error).toContain('Kirim dulu');
    await setPhase('session1', 2);
    await submittedInterview(TEAM_A);
    await setPhase('session2');
    const res = await guideOf(2);
    expect(res.status).toBe(200);
    expect(res.json.persona.key).toBe('r3');
  });

  it('Sesi 2: layar responden mengikuti pertanyaan yang sedang dibuka enumerator', async () => {
    // Session 2 round 3: seat 3 interviews seat 1, who plays r4.
    await setPhase('session1');
    expect((await api('/guide/follow', { token: await joinAs(TEAM_A, 1) })).json).toMatchObject({
      session: 1,
      interview: null,
    });
    await setPhase('session2', 3);
    const respondent = await joinAs(TEAM_A, 1);
    const follow = async () => (await api('/guide/follow', { token: respondent })).json;
    expect(await follow()).toMatchObject({ playingNow: true, myRound: 3, interview: null, currentKey: null });

    const enumerator = await joinAs(TEAM_A, 3);
    const id = (await api('/interviews', { token: enumerator, body: {} })).json.id as string;
    expect(await follow()).toMatchObject({ interview: { id, status: 'in_progress' }, currentKey: 'nama_pasar' });
    const draft = (index: number) =>
      api(`/interviews/${id}/draft`, { token: enumerator, method: 'PUT', body: { answers: {}, index } });
    await draft(3);
    expect(await follow()).toMatchObject({ currentKey: 'beras_medium', atSummary: false });
    await draft(24);
    expect(await follow()).toMatchObject({ currentKey: null, atSummary: true });

    // Not this participant's round: nothing to follow yet.
    await setPhase('session2', 1);
    expect(await follow()).toMatchObject({ playingNow: false });
  });
});
