// Data contoh dan reset satu peserta (Panel > Mode latihan).
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, joinAs, staff, TEAM_A } from './helpers';
import { setEventPhase } from './phase';

const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;

describe('data contoh', () => {
  it('mengisi satu kelompok lalu menghapusnya tanpa menyentuh data peserta', async () => {
    const fac = await staff('facilitator');
    await setEventPhase(env.DB, 'session1', 1);
    const fill = await api('/facilitator/demo/fill', { token: fac, body: { team: TEAM_A } });
    expect(fill.status).toBe(200);
    expect(fill.json.interviews).toBeGreaterThan(0);
    expect(await count('SELECT COUNT(*) AS n FROM interviews WHERE demo = 1')).toBe(fill.json.interviews);
    expect(await count('SELECT COUNT(*) AS n FROM observations')).toBeGreaterThan(0);

    // Mengisi lagi tidak menggandakan wawancara.
    expect((await api('/facilitator/demo/fill', { token: fac, body: { team: TEAM_A } })).json.interviews).toBe(0);

    const clear = await api('/facilitator/demo/clear', { token: fac, body: {} });
    expect(clear.json.interviews).toBe(fill.json.interviews);
    expect(await count('SELECT COUNT(*) AS n FROM interviews')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM records')).toBe(0);
  });

  it('kelompok tidak dikenal ditolak dan hanya fasilitator yang boleh', async () => {
    const fac = await staff('facilitator');
    expect((await api('/facilitator/demo/fill', { token: fac, body: { team: 'XXXXXX' } })).status).toBe(404);
    const peserta = await joinAs(TEAM_A, 1);
    expect((await api('/facilitator/demo/fill', { token: peserta, body: { team: TEAM_A } })).status).toBe(403);
    expect((await api('/facilitator/demo/clear', { token: peserta, body: {} })).status).toBe(403);
  });
});

describe('reset satu peserta', () => {
  it('menghapus wawancara dan aktivitasnya serta mengeluarkannya dari perangkat', async () => {
    const fac = await staff('facilitator');
    await setEventPhase(env.DB, 'session1', 1);
    await joinAs(TEAM_A, 1);
    await api('/facilitator/demo/fill', { token: fac, body: { team: TEAM_A } });
    const row = (await env.DB.prepare('SELECT enumerator_id AS id FROM interviews WHERE demo = 1 LIMIT 1').first<{
      id: string;
    }>())!;
    const before = await count('SELECT COUNT(*) AS n FROM interviews');
    const res = await api(`/facilitator/participants/${row.id}/reset`, { token: fac, body: {} });
    expect(res.status).toBe(200);
    expect(await count(`SELECT COUNT(*) AS n FROM interviews WHERE enumerator_id = '${row.id}'`)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM interviews')).toBeLessThan(before);
    const p = await env.DB.prepare('SELECT auth_uid, team_id FROM participants WHERE id = ?')
      .bind(row.id)
      .first<{ auth_uid: string | null; team_id: string | null }>();
    expect(p?.auth_uid).toBeNull();
    expect(p?.team_id).not.toBeNull();
  });

  it('peserta tidak dikenal ditolak', async () => {
    const fac = await staff('facilitator');
    expect((await api('/facilitator/participants/pt_tidak_ada/reset', { token: fac, body: {} })).status).toBe(404);
  });
});
