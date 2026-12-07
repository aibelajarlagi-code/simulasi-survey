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
    await env.DB.prepare("UPDATE participants SET partner_name = 'Lembaga Uji' WHERE id = ?").bind(row.id).run();
    const res2 = await api(`/facilitator/participants/${row.id}/reset`, { token: fac, body: {} });
    expect(res2.status).toBe(200);
    const p = await env.DB.prepare('SELECT auth_uid, team_id, partner_name FROM participants WHERE id = ?')
      .bind(row.id)
      .first<{ auth_uid: string | null; team_id: string | null; partner_name: string | null }>();
    expect(p?.auth_uid).toBeNull();
    expect(p?.partner_name).toBeNull();
    expect(p?.team_id).not.toBeNull();
  });

  it('peserta tidak dikenal ditolak', async () => {
    const fac = await staff('facilitator');
    expect((await api('/facilitator/participants/pt_tidak_ada/reset', { token: fac, body: {} })).status).toBe(404);
  });
});

describe('survei per anggota', () => {
  const survei = async (id: string) =>
    (await env.DB.prepare('SELECT instrument_id AS i FROM participants WHERE id = ?').bind(id).first<{ i: string }>())!
      .i;

  it('mengganti survei satu anggota membuat kelompok campuran dengan persona dari survei enumerator', async () => {
    const fac = await staff('facilitator');
    const people = (
      await env.DB.prepare(
        'SELECT id FROM participants WHERE team_id = (SELECT id FROM teams WHERE code = ?) ORDER BY seat',
      )
        .bind(TEAM_A)
        .all<{ id: string }>()
    ).results;
    const other = (await env.DB.prepare(
      "SELECT survey_key FROM instruments WHERE id != (SELECT instrument_id FROM teams WHERE code = ?) AND id IN (SELECT instrument_id FROM personas WHERE answer_key != '{}') LIMIT 1",
    )
      .bind(TEAM_A)
      .first<{ survey_key: string }>())!.survey_key;
    const res = await api(`/facilitator/participants/${people[0].id}/survey`, {
      token: fac,
      method: 'PUT',
      body: { surveyKey: other },
    });
    expect(res.status).toBe(200);
    expect(res.json.mixed).toBe(true);
    const own = await survei(people[0].id);
    expect(own).not.toBe(await survei(people[1].id));
    // Kursi 2 diwawancarai kursi 1: persona sesi 1-nya dari survei kursi 1.
    const persona = await env.DB.prepare(
      'SELECT p.instrument_id AS i FROM participants u JOIN personas p ON p.id = u.persona1_id WHERE u.id = ?',
    )
      .bind(people[1].id)
      .first<{ i: string }>();
    expect(persona?.i).toBe(own);
  });

  it('menolak survei tak dikenal, peserta tak dikenal, dan peran selain fasilitator', async () => {
    const fac = await staff('facilitator');
    const first = (await env.DB.prepare('SELECT id FROM participants WHERE team_id IS NOT NULL LIMIT 1').first<{
      id: string;
    }>())!.id;
    const put = (id: string, token: string, surveyKey: string) =>
      api(`/facilitator/participants/${id}/survey`, { token, method: 'PUT', body: { surveyKey } });
    expect((await put(first, fac, 'tidak-ada')).status).toBe(400);
    expect((await put('pt_tidak_ada', fac, 'sph')).status).toBe(404);
    expect((await put(first, await joinAs(TEAM_A, 1), 'sph')).status).toBe(403);
  });
});
