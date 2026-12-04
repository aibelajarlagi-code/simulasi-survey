// Beranda peserta, daftar tim untuk staf, dan keluar.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, joinAs, staff, submittedInterview, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);

describe('Beranda Tim', () => {
  it('menampilkan tim, instrumen, tiga anggota, dan menandai diri sendiri', async () => {
    const res = await api('/home', { token: await joinAs(TEAM_A, 2) });
    expect(res.status).toBe(200);
    expect(res.json.team).toMatchObject({ code: TEAM_A, name: 'Tim 1', instrument: 'PIHPS Pasar Tradisional' });
    expect(res.json.members).toHaveLength(3);
    expect(res.json.members.filter((m: { isMe: boolean }) => m.isMe).map((m: { id: string }) => m.id)).toEqual([
      `pt_${TEAM_A}_2`,
    ]);
  });

  it('wawancara tertutup pada fase setup dan terbuka pada fase wawancara', async () => {
    const token = await joinAs(TEAM_A, 1);
    expect((await api('/home', { token })).json.interviews).toEqual({ open: false, inProgress: 0, submitted: 0 });
    await setPhase('interview');
    expect((await api('/home', { token })).json.interviews.open).toBe(true);
    await setPhase('closed');
    expect((await api('/home', { token })).json.interviews.open).toBe(false);
  });

  it('menghitung wawancara yang berjalan dan yang sudah dikirim', async () => {
    await setPhase('interview');
    await submittedInterview(TEAM_A, 1, 'r1');
    await api('/interviews', { token: await joinAs(TEAM_A, 2), body: { personaKey: 'r2' } });
    const res = await api('/home', { token: await joinAs(TEAM_A, 3) });
    expect(res.json.interviews).toEqual({ open: true, inProgress: 1, submitted: 1 });
  });

  it('mencatat aktivitas saat anggota bergabung', async () => {
    await joinAs(TEAM_A, 3);
    const res = await api('/home', { token: await joinAs(TEAM_A, 1) });
    const actors = res.json.activity.map((a: { actor: string; text: string }) => `${a.actor}: ${a.text}`);
    expect(actors).toContain(`${res.json.members[2].displayName}: bergabung ke tim`);
  });

  it('peserta tidak bisa melihat Beranda tim lain lewat ?code', async () => {
    const res = await api(`/home?code=${TEAM_B}`, { token: await joinAs(TEAM_A, 1) });
    expect(res.json.team.code).toBe(TEAM_A);
  });

  it('staf memilih tim lewat ?code dan wajib memilih', async () => {
    const token = await staff('observer');
    expect((await api('/home', { token })).status).toBe(400);
    const res = await api(`/home?code=${TEAM_B.toLowerCase()}`, { token });
    expect(res.status).toBe(200);
    expect(res.json.team.code).toBe(TEAM_B);
    expect(res.json.members.some((m: { isMe: boolean }) => m.isMe)).toBe(false);
  });

  it('tanpa sesi ditolak', async () => {
    expect((await api('/home')).status).toBe(401);
  });
});

describe('daftar tim dan keluar', () => {
  it('staf melihat 14 tim berurutan; peserta ditolak', async () => {
    const res = await api('/teams', { token: await staff('facilitator') });
    expect(res.json.teams).toHaveLength(14);
    expect(res.json.teams[0].name).toBe('Tim 1');
    expect(res.json.teams[13].name).toBe('Tim 14');
    expect((await api('/teams', { token: await joinAs(TEAM_A, 1) })).status).toBe(403);
  });

  it('keluar membatalkan sesi di perangkat ini', async () => {
    const token = await joinAs(TEAM_A, 3);
    expect((await api('/logout', { token, method: 'POST' })).status).toBe(200);
    expect((await api('/home', { token })).status).toBe(401);
  });

  it('rute API yang tidak ada mengembalikan 401 tanpa sesi, 404 dengan sesi', async () => {
    expect((await api('/tidak-ada')).status).toBe(401);
    expect((await api('/tidak-ada', { token: await joinAs(TEAM_A, 1) })).status).toBe(404);
  });
});
