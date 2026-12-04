// Observer antarpeserta (Tahap 4). Tim 1 (seed): ronde 1 kursi 1 mewawancarai kursi 2, kursi 3 observer;
// ronde 2 kursi 2 → kursi 3, kursi 1 observer; ronde 3 kursi 3 → kursi 1, kursi 2 observer.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, joinAs, staff, TEAM_A } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string, round = 1) => setEventPhase(env.DB, phase, round);
const sheet = { scores: { sapa: 'ya', netral: 'tidak' }, itemNotes: { netral: 'Menyela jawaban' }, leading: 2 };

describe('form observasi oleh peserta', () => {
  it('hanya untuk peserta, dan hanya saat sesi simulasi berjalan', async () => {
    expect((await api('/observe', { token: await joinAs(TEAM_A, 3) })).status).toBe(409);
    expect((await api('/observe', { token: await staff('observer') })).status).toBe(403);
    // The staff form stays closed to participants: it lists every sheet of the team.
    await setPhase('session1');
    expect((await api(`/observations?code=${TEAM_A}`, { token: await joinAs(TEAM_A, 3) })).status).toBe(403);
  });

  it('observer ronde berjalan mengisi form sebelum enumerator mulai; wawancara tetap dimulai enumerator', async () => {
    await setPhase('session1');
    const observer = await joinAs(TEAM_A, 3);
    const list = (await api('/observe', { token: observer })).json;
    expect(list.slots).toEqual([
      {
        session: 1,
        round: 1,
        current: true,
        enumerator: 'Andi A.',
        respondent: 'Bunga H.',
        persona: expect.any(String),
        status: 'not_started',
        observation: null,
      },
    ]);
    expect(list.indicators.length).toBeGreaterThan(0);

    const put = await api('/observe/1/1', { token: observer, method: 'PUT', body: sheet });
    expect(put.status).toBe(200);
    expect((await api('/observe', { token: observer })).json.slots[0].observation).toEqual({
      scores: { sapa: 'ya', netral: 'tidak' },
      itemNotes: { netral: 'Menyela jawaban' },
      leading: 2,
      neutral: 0,
      notes: '',
    });

    // The sheet's placeholder row does not look like a started interview to the enumerator.
    const enumerator = await joinAs(TEAM_A, 1);
    expect((await api('/home', { token: enumerator })).json.round.interview).toBeNull();
    const slots = (await api('/interviews', { token: enumerator })).json.slots;
    expect(slots[0]).toMatchObject({ interview: null, canStart: true });
    const started = await api('/interviews', { token: enumerator, body: {} });
    expect(started.status).toBe(201);
    expect((await api(`/interviews/${started.json.id}`, { token: enumerator })).status).toBe(200);
    expect((await api('/home', { token: enumerator })).json.round.interview).toMatchObject({
      id: started.json.id,
      status: 'in_progress',
    });
    expect((await api('/observe', { token: observer })).json.slots[0]).toMatchObject({
      status: 'in_progress',
      observation: { leading: 2 },
    });
    // Starting again returns the same interview.
    expect((await api('/interviews', { token: enumerator, body: {} })).json.id).toBe(started.json.id);
  });

  it('hanya ronde tempat peserta jadi observer, dan yang sudah dimulai', async () => {
    await setPhase('session1');
    const seat1 = await joinAs(TEAM_A, 1);
    // Seat 1 observes round 2, which has not begun.
    expect((await api('/observe', { token: seat1 })).json.slots).toEqual([]);
    expect((await api('/observe/1/2', { token: seat1, method: 'PUT', body: sheet })).status).toBe(403);
    // Seat 1 is the enumerator of round 1, not its observer.
    expect((await api('/observe/1/1', { token: seat1, method: 'PUT', body: sheet })).status).toBe(403);
    const bad = await api('/observe/1/1', {
      token: await joinAs(TEAM_A, 3),
      method: 'PUT',
      body: { scores: { tidak_ada: 'ya' } },
    });
    expect(bad.status).toBe(400);

    // Round 2: seat 1 observes now; seat 3 can still finish the round 1 sheet.
    await setPhase('session1', 2);
    expect((await api('/observe', { token: seat1 })).json.slots).toMatchObject([{ round: 2, current: true }]);
    expect((await api('/observe/1/2', { token: seat1, method: 'PUT', body: sheet })).status).toBe(200);
    const seat3 = (await api('/observe', { token: await joinAs(TEAM_A, 3) })).json.slots;
    expect(seat3).toMatchObject([{ session: 1, round: 1, current: false }]);
    expect((await api('/observe/1/1', { token: await joinAs(TEAM_A, 3), method: 'PUT', body: sheet })).status).toBe(
      200,
    );

    // Closed outside the simulation sessions (feedback comes in Tahap 5).
    await setPhase('feedback');
    expect((await api('/observe/1/2', { token: seat1, method: 'PUT', body: sheet })).status).toBe(409);
  });

  it('lembar observer peserta masuk rangkuman fasilitator', async () => {
    await setPhase('session1');
    const observer = await joinAs(TEAM_A, 3);
    await api('/observe/1/1', { token: observer, method: 'PUT', body: sheet });
    await api('/interviews', { token: await joinAs(TEAM_A, 1), body: {} });
    const summary = await api('/facilitator/observations/summary', { token: await staff('facilitator') });
    expect(summary.status).toBe(200);
    expect(summary.text).toContain('Cahyo O.');
    expect(summary.text).toContain('Menyela jawaban');
  });
});
