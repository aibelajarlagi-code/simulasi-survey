// Pengganti tes RLS: batas data antartim, kerahasiaan kunci jawaban, dan kontrol fasilitator.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, EVENT, joinAs, staff, submittedInterview, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

describe('join dan sesi', () => {
  it('menolak kode event atau tim yang salah', async () => {
    expect((await api('/join/lookup', { body: { joinCode: 'SALAH', teamCode: TEAM_A } })).status).toBe(404);
    expect((await api('/join/lookup', { body: { joinCode: EVENT, teamCode: 'XXXXXX' } })).status).toBe(404);
  });

  it('menampilkan tiga anggota tim untuk dipilih, semuanya enumerator', async () => {
    const res = await api('/join/lookup', { body: { joinCode: EVENT.toLowerCase(), teamCode: TEAM_A.toLowerCase() } });
    expect(res.status).toBe(200);
    expect(res.json.members.map((m: { role: string }) => m.role)).toEqual(['enumerator', 'enumerator', 'enumerator']);
  });

  it('tidak bisa masuk sebagai anggota tim lain', async () => {
    const res = await api('/join', { body: { joinCode: EVENT, teamCode: TEAM_A, participantId: `pt_${TEAM_B}_1` } });
    expect(res.status).toBe(404);
  });

  it('menolak token palsu dan token yang dimodifikasi', async () => {
    const token = await joinAs(TEAM_A, 2);
    expect((await api('/me', { token })).status).toBe(200);
    expect((await api('/me', { token: 'bukan.token' })).status).toBe(401);
    const [body, sig] = token.split('.');
    const forged = JSON.parse(atob(body.replace(/-/g, '+').replace(/_/g, '/')));
    forged.role = 'facilitator';
    const forgedBody = btoa(JSON.stringify(forged)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect((await api('/me', { token: `${forgedBody}.${sig}` })).status).toBe(401);
  });

  it('sesi lama tidak berlaku setelah orang yang sama masuk di perangkat lain', async () => {
    const first = await joinAs(TEAM_A, 3);
    const second = await joinAs(TEAM_A, 3);
    expect((await api('/me', { token: first })).status).toBe(401);
    expect((await api('/me', { token: second })).status).toBe(200);
  });
});

describe('batas data antartim', () => {
  it('peserta tim A tidak bisa membaca wawancara tim B; anggota tim B bisa', async () => {
    await setEventPhase(env.DB, 'session1');
    const { id } = await submittedInterview(TEAM_B);
    const other = await api(`/interviews/${id}`, { token: await joinAs(TEAM_A, 1) });
    expect(other.status).toBe(404);
    expect((await api(`/interviews/${id}`, { token: await joinAs(TEAM_B, 2) })).status).toBe(200);
  });

  it('peserta hanya mendapat timnya sendiri dari /team, walau meminta kode tim lain', async () => {
    const res = await api(`/team?code=${TEAM_B}`, { token: await joinAs(TEAM_A, 1) });
    expect(res.status).toBe(200);
    expect(res.json.team.code).toBe(TEAM_A);
  });

  it('observer dan fasilitator bisa melihat tim mana pun', async () => {
    await setEventPhase(env.DB, 'session1');
    const { id } = await submittedInterview(TEAM_B);
    expect((await api(`/interviews/${id}`, { token: await staff('observer') })).status).toBe(200);
    expect((await api(`/team?code=${TEAM_B}`, { token: await staff('facilitator') })).json.team.code).toBe(TEAM_B);
  });
});

describe('kerahasiaan kunci jawaban', () => {
  it('layar wawancara tidak memuat kunci jawaban persona', async () => {
    await setEventPhase(env.DB, 'session1');
    const token = await joinAs(TEAM_A, 1);
    const start = await api('/interviews', { token, body: {} });
    const res = await api(`/interviews/${start.json.id}`, { token });
    expect(res.status).toBe(200);
    expect(res.text).not.toMatch(/answer_?key|clarifications/i);
  });
});

describe('kontrol fasilitator', () => {
  it('peserta tidak bisa mengubah fase', async () => {
    const token = await joinAs(TEAM_A, 1);
    expect((await api('/facilitator/phase', { token, body: { phase: 'session1' } })).status).toBe(403);
  });

  it('observer tidak bisa memakai kontrol fasilitator', async () => {
    const token = await staff('observer');
    expect((await api('/facilitator/phase', { token, body: { phase: 'session1' } })).status).toBe(403);
  });

  it('fase yang tidak dikenal ditolak', async () => {
    const token = await staff('facilitator');
    expect((await api('/facilitator/phase', { token, body: { phase: 'audit' } })).status).toBe(400);
    expect((await api('/facilitator/phase', { token, body: { phase: 'session1', round: 5 } })).status).toBe(400);
    expect((await api('/facilitator/phase', { token, body: { phase: 'session1', round: 3 } })).status).toBe(200);
    expect(await env.DB.prepare('SELECT phase, round FROM events').first()).toEqual({ phase: 'session1', round: 3 });
    // Groups of three: no round 4 to step to.
    expect((await api('/facilitator/phase', { token, body: { phase: 'session1', round: 4 } })).status).toBe(400);
    expect((await api('/facilitator/phase', { token, body: { phase: 'session2' } })).status).toBe(200);
    expect(await env.DB.prepare('SELECT phase, round FROM events').first()).toEqual({ phase: 'session2', round: 1 });
  });

  it('PIN salah ditolak dan dibatasi lima percobaan per sepuluh menit', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await api('/staff/login', { body: { joinCode: EVENT, pin: '9999' } })).status).toBe(401);
    }
    expect((await api('/staff/login', { body: { joinCode: EVENT, pin: '0611' } })).status).toBe(429);
  });
});

describe('satu IP untuk semua peserta (Wi-Fi hotel)', () => {
  it('semua peserta dan 8 staf bisa masuk; hanya percobaan salah yang dibatasi', async () => {
    const codes = (await env.DB.prepare('SELECT code FROM teams ORDER BY name').all<{ code: string }>()).results;
    for (const { code } of codes)
      for (let n = 1; n <= 3; n++) {
        expect((await api('/join/lookup', { body: { joinCode: EVENT, teamCode: code } })).status).toBe(200);
        await joinAs(code, n);
      }
    for (let i = 0; i < 8; i++) await staff(i % 2 ? 'observer' : 'facilitator');

    for (let i = 0; i < 30; i++)
      expect((await api('/join/lookup', { body: { joinCode: EVENT, teamCode: 'XXX0XX' } })).status).toBe(404);
    expect((await api('/join/lookup', { body: { joinCode: EVENT, teamCode: TEAM_A } })).status).toBe(429);
  });
});
