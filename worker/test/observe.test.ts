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

describe('ronde dilanjutkan observer kelompok', () => {
  it('observer melanjutkan setelah formnya tersimpan; kelompok lain tidak ikut pindah', async () => {
    await setPhase('session1');
    const observer = await joinAs(TEAM_A, 3);
    const enumerator = await joinAs(TEAM_A, 1);
    // Only the observer of the current round, and only after saving the sheet.
    expect((await api('/round/next', { token: enumerator, body: { from: 1 } })).status).toBe(403);
    const early = await api('/round/next', { token: observer, body: { from: 1 } });
    expect(early.status).toBe(409);
    expect(early.json.error).toMatch(/Simpan form observasi/);
    await api('/observe/1/1', { token: observer, method: 'PUT', body: sheet });
    const next = await api('/round/next', { token: observer, body: { from: 1 } });
    expect(next.json).toEqual({ round: 2 });
    // A second tap from the old screen does not skip a round.
    expect((await api('/round/next', { token: observer, body: { from: 1 } })).status).toBe(403);
    const rounds = await env.DB.prepare('SELECT code, round FROM teams ORDER BY code').all<{
      code: string;
      round: number;
    }>();
    expect(rounds.results.find((t) => t.code === TEAM_A)?.round).toBe(2);
    expect(rounds.results.filter((t) => t.code !== TEAM_A).every((t) => t.round === 1)).toBe(true);
    // Round 2: seat 2 interviews seat 3, seat 1 observes; the home screen shows the new roles.
    expect((await api('/home', { token: enumerator })).json.round.round).toBe(2);
  });

  it('di ronde terakhir tidak bisa lanjut; fasilitator bisa mengatur ronde satu kelompok', async () => {
    await setPhase('session1', 3);
    const observer = await joinAs(TEAM_A, 2);
    await api('/observe/1/3', { token: observer, method: 'PUT', body: sheet });
    const last = await api('/round/next', { token: observer, body: { from: 3 } });
    expect(last.status).toBe(409);
    expect(last.json.error).toMatch(/ronde terakhir/);
    const fac = await staff('facilitator');
    expect((await api(`/facilitator/teams/${TEAM_A}/round`, { token: fac, body: { round: 1 } })).json).toEqual({
      round: 1,
    });
    expect((await api(`/facilitator/teams/${TEAM_A}/round`, { token: fac, body: { round: 9 } })).status).toBe(400);
    const monitor = await api('/facilitator/monitor', { token: fac });
    expect(monitor.json.teams.find((t: { code: string }) => t.code === TEAM_A).round).toBe(1);
  });
});

describe('input Sesi 1 dikunci sampai semua ronde kertas selesai', () => {
  it('terkunci, lalu terbuka setelah observer ronde terakhir menandai selesai', async () => {
    await setEventPhase(env.DB, 'session1', 3, false);
    const enumerator = await joinAs(TEAM_A, 1);
    const locked = await api('/interviews', { token: enumerator, body: { session: 1, round: 3 } });
    expect(locked.status).toBe(409);
    expect(locked.json.error).toMatch(/kertas/);
    expect((await api('/home', { token: enumerator })).json.round.paperOpen).toBe(false);

    const observer = await joinAs(TEAM_A, 2);
    // Only the observer of the last round, and only after saving the sheet.
    expect((await api('/round/finish', { token: enumerator, body: {} })).status).toBe(403);
    expect((await api('/round/finish', { token: observer, body: {} })).status).toBe(409);
    await api('/observe/1/3', { token: observer, method: 'PUT', body: sheet });
    expect((await api('/round/finish', { token: observer, body: {} })).status).toBe(200);

    expect((await api('/home', { token: enumerator })).json.round.paperOpen).toBe(true);
    expect((await api('/interviews', { token: enumerator, body: { session: 1, round: 1 } })).status).toBe(201);
  });

  it('pindah ronde atau fase menutup lagi; Sesi 2 tidak terkunci', async () => {
    await setEventPhase(env.DB, 'session1', 3, true);
    const fac = await staff('facilitator');
    await api(`/facilitator/teams/${TEAM_A}/round`, { token: fac, body: { round: 1 } });
    const row = await env.DB.prepare('SELECT session_done FROM teams WHERE code = ?').bind(TEAM_A).first<{
      session_done: number;
    }>();
    expect(row?.session_done).toBe(0);
    await setEventPhase(env.DB, 'session2', 1, false);
    const enumerator = await joinAs(TEAM_A, 1);
    expect((await api('/home', { token: enumerator })).json.round.paperOpen).toBe(true);
  });
});

describe('nilai observasi masuk Skor walau enumerator belum memulai di aplikasi', () => {
  it('lembar pada wawancara berstatus draf ikut dihitung', async () => {
    await setPhase('session1');
    const observer = await joinAs(TEAM_A, 3);
    await api('/observe/1/1', { token: observer, method: 'PUT', body: sheet });
    const status = await env.DB.prepare(
      'SELECT status FROM interviews WHERE session = 1 AND round = 1 AND team_id = (SELECT id FROM teams WHERE code = ?)',
    )
      .bind(TEAM_A)
      .first<{ status: string }>();
    expect(status?.status).toBe('draft');
    const res = await api('/facilitator/scores', { token: await staff('facilitator') });
    expect(res.status).toBe(200);
    const andi = res.json.individuals.find((i: { name: string }) => i.name.startsWith('Andi'));
    expect(andi.scores.probing).toBe(0.5);
    expect(andi.detail.observations).toBe(1);
  });
});
