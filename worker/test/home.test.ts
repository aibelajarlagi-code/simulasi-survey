// Fase 2: Beranda Tim, daftar tim untuk staf, dan keluar.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, joinAs, staff, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);
const statusOf = (stages: { key: string; status: string }[]) =>
  Object.fromEntries(stages.map((s) => [s.key, s.status]));

describe('Beranda Tim', () => {
  it('menampilkan tim, instrumen, lima anggota, dan menandai diri sendiri', async () => {
    const res = await api('/home', { token: await joinAs(TEAM_A, 2) });
    expect(res.status).toBe(200);
    expect(res.json.team).toMatchObject({ code: TEAM_A, name: 'Tim 1', instrument: 'PIHPS Pasar Tradisional' });
    expect(res.json.members).toHaveLength(5);
    expect(res.json.members.filter((m: { isMe: boolean }) => m.isMe).map((m: { id: string }) => m.id)).toEqual([
      `pt_${TEAM_A}_2`,
    ]);
  });

  it('semua tahap terkunci pada fase setup', async () => {
    const res = await api('/home', { token: await joinAs(TEAM_A, 1) });
    expect(new Set(res.json.stages.map((s: { status: string }) => s.status))).toEqual(new Set(['locked']));
  });

  it('tahap terbuka per tim: rencana saat acara berjalan, lalu sesudah konfirmasi, audit saat data final', async () => {
    const token = await joinAs(TEAM_A, 1);
    await env.DB.prepare("UPDATE events SET phase = 'interview'").run();
    expect(statusOf((await api('/home', { token })).json.stages)).toEqual({
      rencana: 'running',
      wawancara: 'locked',
      input: 'locked',
      qc: 'locked',
      keputusan: 'locked',
      audit: 'locked',
    });
    await env.DB.prepare("INSERT INTO field_plans (team_id, confirmed_at) VALUES ('tm_PSR1KQ', 'now')").run();
    expect(statusOf((await api('/home', { token })).json.stages)).toEqual({
      rencana: 'done',
      wawancara: 'running',
      input: 'waiting',
      qc: 'waiting',
      keputusan: 'waiting',
      audit: 'locked',
    });
    // Another team's progress does not open anything for this team.
    const other = await joinAs(TEAM_B, 1);
    expect(statusOf((await api('/home', { token: other })).json.stages).wawancara).toBe('locked');
    await env.DB.prepare("UPDATE teams SET audit_opened_at = 'now' WHERE id = 'tm_PSR1KQ'").run();
    expect(statusOf((await api('/home', { token })).json.stages).audit).toBe('running');
  });

  it('rencana yang dikonfirmasi berstatus selesai', async () => {
    const token = await joinAs(TEAM_A, 1);
    await setPhase('preparation');
    await env.DB.prepare("INSERT INTO field_plans (team_id, confirmed_at) VALUES ('tm_PSR1KQ', 'now')").run();
    expect(statusOf((await api('/home', { token })).json.stages).rencana).toBe('done');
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
    const token = await joinAs(TEAM_A, 4);
    expect((await api('/logout', { token, method: 'POST' })).status).toBe(200);
    expect((await api('/home', { token })).status).toBe(401);
  });

  it('rute API yang tidak ada mengembalikan 401 tanpa sesi, 404 dengan sesi', async () => {
    expect((await api('/tidak-ada')).status).toBe(401);
    expect((await api('/tidak-ada', { token: await joinAs(TEAM_A, 1) })).status).toBe(404);
  });
});
