// Fase 3: Rencana Lapangan dan checklist. Kriteria: rencana tersimpan dan terlihat anggota tim.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, joinAs, staff, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);
const ENUM_1 = `pt_${TEAM_A}_2`;
const ENUM_2 = `pt_${TEAM_A}_3`;
const FULL = {
  objective: 'Memperoleh harga eceran hari ini.',
  area: 'Jakarta Timur',
  assignments: { r1: ENUM_1, r2: ENUM_2 },
  risks: ['Responden menolak', 'Satuan harga berbeda'],
  riskNotes: 'Hujan di pagi hari',
};

describe('membaca rencana', () => {
  it('menampilkan instrumen, responden aktif sesuai kartu aktor (tanpa cadangan), dua enumerator, dan checklist per peran', async () => {
    await setPhase('preparation');
    const res = await api('/plan', { token: await joinAs(TEAM_A, 2) });
    expect(res.status).toBe(200);
    expect(res.json.instrument.title).toBe('PIHPS Pasar Tradisional');
    expect(res.json.personas.map((p: { key: string }) => p.key)).toEqual(['r1', 'r2']);
    expect(res.json.enumerators).toHaveLength(2);
    expect(res.json.riskOptions).toContain('Responden menolak');
    const roles = new Set(res.json.checklist.map((i: { role: string }) => i.role));
    expect(roles).toEqual(new Set(['enumerator', 'data_entry', 'qc_officer', 'pm_supervisor']));
    expect(res.json.checklist.some((i: { id: string }) => i.id === 'pihps-trad-1')).toBe(true);
    expect(res.json.plan.objective).toContain('harga eceran');
    expect(res.json.canEdit).toBe(false);
  });

  it('supervisor bisa mengedit saat fase persiapan', async () => {
    await setPhase('preparation');
    expect((await api('/plan', { token: await joinAs(TEAM_A, 1) })).json.canEdit).toBe(true);
  });
});

describe('menyimpan dan mengonfirmasi', () => {
  it('draf supervisor terlihat oleh anggota tim lain', async () => {
    await setPhase('preparation');
    const sup = await joinAs(TEAM_A, 1);
    expect((await api('/plan', { token: sup, method: 'PUT', body: FULL })).status).toBe(200);
    const seen = await api('/plan', { token: await joinAs(TEAM_A, 5) });
    expect(seen.json.plan).toMatchObject({ ...FULL, saved: true, confirmedAt: null });
  });

  it('tim lain tidak melihat rencana tim A', async () => {
    await setPhase('preparation');
    await api('/plan', { token: await joinAs(TEAM_A, 1), method: 'PUT', body: FULL });
    const other = await api('/plan', { token: await joinAs(TEAM_B, 1) });
    expect(other.json.team.code).toBe(TEAM_B);
    expect(other.json.plan.saved).toBe(false);
    expect(other.json.plan.area).toBe('');
  });

  it('hanya supervisor yang boleh menyimpan', async () => {
    await setPhase('preparation');
    expect((await api('/plan', { token: await joinAs(TEAM_A, 2), method: 'PUT', body: FULL })).status).toBe(403);
    expect(
      (await api(`/plan?code=${TEAM_A}`, { token: await staff('facilitator'), method: 'PUT', body: FULL })).status,
    ).toBe(403);
  });

  it('ditolak sebelum fasilitator membuka fase persiapan', async () => {
    expect((await api('/plan', { token: await joinAs(TEAM_A, 1), method: 'PUT', body: FULL })).status).toBe(409);
  });

  it('menolak penugasan ke non-enumerator atau anggota tim lain, dan risiko yang tidak dikenal', async () => {
    await setPhase('preparation');
    const sup = await joinAs(TEAM_A, 1);
    const bad = (body: object) => api('/plan', { token: sup, method: 'PUT', body: { ...FULL, ...body } });
    expect((await bad({ assignments: { r1: `pt_${TEAM_A}_4` } })).status).toBe(400);
    expect((await bad({ assignments: { r1: `pt_${TEAM_B}_2` } })).status).toBe(400);
    expect((await bad({ assignments: { r9: ENUM_1 } })).status).toBe(400);
    expect((await bad({ risks: ['Risiko karangan'] })).status).toBe(400);
  });

  it('konfirmasi butuh tujuan dan semua responden tertugaskan, lalu rencana terkunci', async () => {
    await setPhase('preparation');
    const sup = await joinAs(TEAM_A, 1);
    expect((await api('/plan/confirm', { token: sup, method: 'POST' })).status).toBe(400);
    await api('/plan', { token: sup, method: 'PUT', body: { ...FULL, assignments: { r1: ENUM_1 } } });
    const partial = await api('/plan/confirm', { token: sup, method: 'POST' });
    expect(partial.status).toBe(400);
    expect(partial.json.error).toContain('enumerator untuk setiap responden');

    await api('/plan', { token: sup, method: 'PUT', body: FULL });
    expect((await api('/plan/confirm', { token: sup, method: 'POST' })).status).toBe(200);
    const after = await api('/plan', { token: await joinAs(TEAM_A, 3) });
    const supName = await env.DB.prepare('SELECT display_name AS n FROM participants WHERE id = ?')
      .bind(`pt_${TEAM_A}_1`)
      .first<{ n: string }>();
    expect(after.json.plan.confirmedBy).toBe(supName!.n);
    expect(after.json.plan.confirmedAt).not.toBeNull();
    expect((await api('/plan', { token: sup, method: 'PUT', body: FULL })).status).toBe(409);
  });

  it('rencana yang dikonfirmasi tampil Selesai di Beranda dan tercatat di aktivitas', async () => {
    await setPhase('preparation');
    const sup = await joinAs(TEAM_A, 1);
    await api('/plan', { token: sup, method: 'PUT', body: FULL });
    await api('/plan/confirm', { token: sup, method: 'POST' });
    const home = await api('/home', { token: sup });
    expect(home.json.stages.find((s: { key: string }) => s.key === 'rencana').status).toBe('done');
    expect(home.json.activity.map((a: { text: string }) => a.text)).toContain('mengonfirmasi rencana lapangan');
  });
});

describe('checklist per peran', () => {
  it('setiap peran hanya menandai itemnya sendiri; namanya tercatat', async () => {
    await setPhase('preparation');
    const enumToken = await joinAs(TEAM_A, 2);
    expect(
      (await api('/plan/checks/dasar-1', { token: enumToken, method: 'PUT', body: { checked: true } })).status,
    ).toBe(200);
    expect(
      (await api('/plan/checks/dasar-4', { token: enumToken, method: 'PUT', body: { checked: true } })).status,
    ).toBe(403);
    const view = await api('/plan', { token: await joinAs(TEAM_A, 5) });
    const item = view.json.checklist.find((i: { id: string }) => i.id === 'dasar-1');
    expect(item.checkedBy).toBe(view.json.enumerators[0].displayName);
  });

  it('bisa dibatalkan, dan item yang tidak dikenal ditolak', async () => {
    await setPhase('preparation');
    const qc = await joinAs(TEAM_A, 5);
    await api('/plan/checks/dasar-4', { token: qc, method: 'PUT', body: { checked: true } });
    await api('/plan/checks/dasar-4', { token: qc, method: 'PUT', body: { checked: false } });
    const view = await api('/plan', { token: qc });
    expect(view.json.checklist.find((i: { id: string }) => i.id === 'dasar-4').checkedBy).toBeNull();
    expect((await api('/plan/checks/tidak-ada', { token: qc, method: 'PUT', body: { checked: true } })).status).toBe(
      404,
    );
  });

  it('centang tim A tidak tampil di tim B', async () => {
    await setPhase('preparation');
    await api('/plan/checks/dasar-1', { token: await joinAs(TEAM_A, 2), method: 'PUT', body: { checked: true } });
    const b = await api('/plan', { token: await joinAs(TEAM_B, 1) });
    expect(b.json.checklist.find((i: { id: string }) => i.id === 'dasar-1').checkedBy).toBeNull();
  });

  it('staf hanya membaca checklist', async () => {
    await setPhase('preparation');
    const fac = await staff('facilitator');
    expect((await api(`/plan?code=${TEAM_A}`, { token: fac })).status).toBe(200);
    expect((await api('/plan/checks/dasar-1', { token: fac, method: 'PUT', body: { checked: true } })).status).toBe(
      403,
    );
  });
});
