// Pengganti tes RLS (SPEC 10 poin 2): batas data antartim dan kerahasiaan injeksi sebelum Ungkap.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, EVENT, interviewWithInjection, joinAs, staff, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

describe('join dan sesi', () => {
  it('menolak kode event atau tim yang salah', async () => {
    expect((await api('/join/lookup', { body: { joinCode: 'SALAH', teamCode: TEAM_A } })).status).toBe(404);
    expect((await api('/join/lookup', { body: { joinCode: EVENT, teamCode: 'XXXXXX' } })).status).toBe(404);
  });

  it('menampilkan lima anggota tim untuk dipilih', async () => {
    const res = await api('/join/lookup', { body: { joinCode: EVENT.toLowerCase(), teamCode: TEAM_A.toLowerCase() } });
    expect(res.status).toBe(200);
    expect(res.json.members).toHaveLength(5);
    expect(res.json.members.map((m: { role: string }) => m.role)).toEqual([
      'pm_supervisor',
      'enumerator',
      'enumerator',
      'data_entry',
      'qc_officer',
    ]);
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
  it('peserta tim A tidak bisa membaca record tim B', async () => {
    const { interviewId } = await interviewWithInjection(TEAM_B);
    const tokenA = await joinAs(TEAM_A, 5);
    const res = await api(`/interviews/${interviewId}/records`, { token: tokenA });
    expect(res.status).toBe(404);
    expect(res.text).not.toContain('14500');
  });

  it('peserta tim B bisa membaca record timnya sendiri', async () => {
    const { interviewId } = await interviewWithInjection(TEAM_B);
    const res = await api(`/interviews/${interviewId}/records`, { token: await joinAs(TEAM_B, 5) });
    expect(res.status).toBe(200);
    expect(res.json.records).toHaveLength(1);
  });

  it('peserta hanya mendapat timnya sendiri dari /team, walau meminta kode tim lain', async () => {
    const res = await api(`/team?code=${TEAM_B}`, { token: await joinAs(TEAM_A, 1) });
    expect(res.status).toBe(200);
    expect(res.json.team.code).toBe(TEAM_A);
  });

  it('observer dan fasilitator bisa melihat tim mana pun', async () => {
    const { interviewId } = await interviewWithInjection(TEAM_B);
    expect((await api(`/interviews/${interviewId}/records`, { token: await staff('observer') })).status).toBe(200);
    expect((await api(`/team?code=${TEAM_B}`, { token: await staff('facilitator') })).json.team.code).toBe(TEAM_B);
  });
});

describe('kerahasiaan injeksi sebelum Ungkap', () => {
  async function versionsAs(token: string, interviewId: string) {
    const res = await api(`/interviews/${interviewId}/records`, { token });
    expect(res.status).toBe(200);
    return { res, versions: res.json.records[0].versions };
  }

  it('sebelum fase audit, versi injeksi tampil sebagai serah terima biasa tanpa penanda', async () => {
    const { interviewId } = await interviewWithInjection(TEAM_A);
    const { res, versions } = await versionsAs(await joinAs(TEAM_A, 5), interviewId);
    expect(res.text).not.toMatch(/is_?injected|"injected"|system|unit_swap/i);
    expect(versions[1]).toMatchObject({
      changeType: 'handoff',
      actorRole: 'data_entry',
      actorId: `pt_${TEAM_A}_4`,
      note: null,
    });
    expect(versions[1].value).toEqual({ amount: 14500, unit: 'ons' });
  });

  it('pada fase audit tetapi sebelum Ungkap, penanda tetap tersembunyi', async () => {
    const { interviewId } = await interviewWithInjection(TEAM_A);
    await setEventPhase(env.DB, 'audit');
    const { res } = await versionsAs(await joinAs(TEAM_A, 1), interviewId);
    expect(res.text).not.toMatch(/is_?injected|"injected"|system/i);
    expect(res.json.revealed).toBe(false);
  });

  it('setelah fasilitator menekan Ungkap, tim melihat versi injeksi', async () => {
    const { interviewId } = await interviewWithInjection(TEAM_A);
    const fac = await staff('facilitator');
    // Ungkap needs the team's audit open (tahap per tim, keputusan 5 Nov).
    expect((await api(`/facilitator/teams/${TEAM_A}/reveal`, { token: fac, method: 'POST' })).status).toBe(409);
    expect((await api(`/facilitator/teams/${TEAM_A}/audit`, { token: fac, method: 'POST' })).status).toBe(200);
    expect((await api(`/facilitator/teams/${TEAM_A}/reveal`, { token: fac, method: 'POST' })).status).toBe(200);
    const { res, versions } = await versionsAs(await joinAs(TEAM_A, 1), interviewId);
    expect(res.json.revealed).toBe(true);
    expect(versions[1]).toMatchObject({ changeType: 'injected', actorRole: 'system', isInjected: true });
  });

  it('Ungkap untuk tim A tidak membuka injeksi tim B', async () => {
    const { interviewId } = await interviewWithInjection(TEAM_B);
    const fac = await staff('facilitator');
    await api(`/facilitator/teams/${TEAM_A}/audit`, { token: fac, method: 'POST' });
    await api(`/facilitator/teams/${TEAM_A}/reveal`, { token: fac, method: 'POST' });
    const { res } = await versionsAs(await joinAs(TEAM_B, 1), interviewId);
    expect(res.json.revealed).toBe(false);
    expect(res.text).not.toMatch(/"injected"/);
  });

  it('observer juga tidak melihat penanda sebelum Ungkap', async () => {
    const { interviewId } = await interviewWithInjection(TEAM_A);
    const { res } = await versionsAs(await staff('observer'), interviewId);
    expect(res.text).not.toMatch(/is_?injected|"injected"/i);
  });

  it('peserta tidak bisa membaca injection_rules sebelum Ungkap; fasilitator bisa', async () => {
    await interviewWithInjection(TEAM_A);
    expect((await api('/injection-rules', { token: await joinAs(TEAM_A, 1) })).status).toBe(403);
    const fac = await api('/injection-rules', { token: await staff('facilitator') });
    expect(fac.status).toBe(200);
    expect(fac.json.rules.length).toBeGreaterThan(20);
  });

  it('setelah Ungkap, tim hanya melihat aturan injeksi yang terpicu untuk timnya', async () => {
    await interviewWithInjection(TEAM_A);
    await interviewWithInjection(TEAM_B);
    const fac = await staff('facilitator');
    await api(`/facilitator/teams/${TEAM_A}/audit`, { token: fac, method: 'POST' });
    await api(`/facilitator/teams/${TEAM_A}/reveal`, { token: fac, method: 'POST' });
    const res = await api('/injection-rules', { token: await joinAs(TEAM_A, 1) });
    expect(res.status).toBe(200);
    expect(res.json.rules.map((r: { id: string }) => r.id)).toEqual([`ir_fired_${TEAM_A}`]);
  });
});

describe('kontrol fasilitator', () => {
  it('peserta tidak bisa mengubah fase atau menekan Ungkap', async () => {
    const token = await joinAs(TEAM_A, 1);
    expect((await api('/facilitator/phase', { token, body: { phase: 'audit' } })).status).toBe(403);
    expect((await api(`/facilitator/teams/${TEAM_A}/reveal`, { token, method: 'POST' })).status).toBe(403);
  });

  it('observer tidak bisa memakai kontrol fasilitator', async () => {
    expect((await api('/facilitator/phase', { token: await staff('observer'), body: { phase: 'qc' } })).status).toBe(
      403,
    );
  });

  it('Ungkap ditolak sebelum fase audit', async () => {
    const res = await api(`/facilitator/teams/${TEAM_A}/reveal`, { token: await staff('facilitator'), method: 'POST' });
    expect(res.status).toBe(409);
  });

  it('PIN salah ditolak dan dibatasi lima percobaan per sepuluh menit', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await api('/staff/login', { body: { joinCode: EVENT, pin: '9999' } })).status).toBe(401);
    }
    expect((await api('/staff/login', { body: { joinCode: EVENT, pin: '0611' } })).status).toBe(429);
  });
});

describe('satu IP untuk semua peserta (Wi-Fi hotel)', () => {
  it('70 peserta dan 8 staf bisa masuk; hanya percobaan salah yang dibatasi', async () => {
    const codes = (await env.DB.prepare('SELECT code FROM teams ORDER BY name').all<{ code: string }>()).results;
    for (const { code } of codes)
      for (let n = 1; n <= 5; n++) {
        expect((await api('/join/lookup', { body: { joinCode: EVENT, teamCode: code } })).status).toBe(200);
        await joinAs(code, n);
      }
    for (let i = 0; i < 8; i++) await staff(i % 2 ? 'observer' : 'facilitator');

    for (let i = 0; i < 30; i++)
      expect((await api('/join/lookup', { body: { joinCode: EVENT, teamCode: 'XXX0XX' } })).status).toBe(404);
    expect((await api('/join/lookup', { body: { joinCode: EVENT, teamCode: TEAM_A } })).status).toBe(429);
  });
});
