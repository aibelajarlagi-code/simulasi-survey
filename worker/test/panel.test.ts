// Fase 8: panel fasilitator. Kriteria: satu event penuh bisa diatur tanpa menyentuh database.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, EVENT, interviewWithInjection, joinAs, staff, submittedInterview, TEAM_A } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);
const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;

function csv(teams: number) {
  const partners = ['Mitra A', 'Mitra B', 'Mitra C', 'Mitra D', 'Mitra E', 'Mitra F'];
  const roles = ['Supervisor', 'Enumerator', 'Enumerator', 'Data entry', 'QC'];
  const lines = ['nama;mitra;peran;tim'];
  let p = 0;
  for (const role of roles)
    for (let i = 0; i < teams; i++) lines.push(`${role} ${i + 1};${partners[p++ % 6]};${role};`);
  return lines.join('\n');
}

describe('akses panel', () => {
  it('hanya fasilitator', async () => {
    const sup = await joinAs(TEAM_A, 1);
    for (const path of [
      '/facilitator/setup',
      '/facilitator/monitor',
      '/facilitator/injections',
      '/facilitator/export.csv',
    ])
      expect((await api(path, { token: sup })).status).toBe(403);
    expect((await api('/facilitator/reset', { token: sup, body: { confirm: EVENT } })).status).toBe(403);
    expect((await api('/facilitator/monitor', { token: await staff('observer') })).status).toBe(403);
  });
});

describe('setup', () => {
  it('menampilkan event, klaster dengan survei, dan tim beserta anggotanya', async () => {
    const res = (await api('/facilitator/setup', { token: await staff('facilitator') })).json;
    expect(res.event).toMatchObject({ joinCode: EVENT, phase: 'setup' });
    expect(res.clusters).toHaveLength(3);
    expect(res.clusters[0].instruments.length).toBeGreaterThan(0);
    expect(res.teams).toHaveLength(14);
    expect(res.teams[0].members).toHaveLength(5);
  });

  it('mengubah nama, tanggal, dan bobot skor', async () => {
    const fac = await staff('facilitator');
    const put = (body: unknown) => api('/facilitator/event', { token: fac, method: 'PUT', body });
    expect((await put({ weights: { accuracy: -1 } })).status).toBe(400);
    expect((await put({ eventDate: '6 Nov' })).status).toBe(400);
    expect((await put({ name: 'Gladi', eventDate: '2026-11-03', weights: { accuracy: 3, audit: 0 } })).status).toBe(
      200,
    );
    const ev = (await api('/facilitator/setup', { token: fac })).json.event;
    expect(ev).toMatchObject({ name: 'Gladi', eventDate: '2026-11-03' });
    expect(ev.weights).toMatchObject({ accuracy: 3, audit: 0, qc_catch: 1 });
  });

  it('impor CSV membangun ulang tim: kode lama dipertahankan, tim baru dibuat, peserta bisa masuk', async () => {
    const fac = await staff('facilitator');
    await setPhase('interview');
    expect((await api('/facilitator/roster', { token: fac, body: { csv: csv(3) } })).status).toBe(409);
    await setPhase('setup');
    const bad = await api('/facilitator/roster', { token: fac, body: { csv: 'nama;peran\nAni;Kasir' } });
    expect(bad.status).toBe(400);
    expect(bad.json.issues[0]).toMatchObject({ line: 2, code: 'bad_role' });

    const res = await api('/facilitator/roster', { token: fac, body: { csv: csv(15) } });
    expect(res.status).toBe(200);
    expect(res.json).toMatchObject({ teams: 15, participants: 75 });
    const setup = (await api('/facilitator/setup', { token: fac })).json;
    expect(setup.teams).toHaveLength(15);
    expect(setup.teams[0].code).toBe(TEAM_A);
    expect(setup.teams[14].code).toMatch(/^[A-Z]{3}5[A-Z]{2}$/);
    for (const t of setup.teams) {
      expect(t.members.map((m: { role: string }) => m.role)).toEqual([
        'pm_supervisor',
        'enumerator',
        'enumerator',
        'data_entry',
        'qc_officer',
      ]);
      expect(new Set(t.members.map((m: { partner: string }) => m.partner)).size).toBe(5);
    }
    // The facilitator's own session survives; a new member can join with the team code.
    expect((await api('/facilitator/setup', { token: fac })).status).toBe(200);
    const lookup = await api('/join/lookup', { body: { joinCode: EVENT, teamCode: setup.teams[14].code } });
    expect(lookup.status).toBe(200);
    expect(lookup.json.members).toHaveLength(5);

    // A smaller roster removes the extra teams.
    expect((await api('/facilitator/roster', { token: fac, body: { csv: csv(2) } })).json.teams).toBe(2);
    expect(await count('SELECT COUNT(*) AS n FROM teams')).toBe(2);
  });

  it('mengganti survei tim sebelum wawancara dimulai', async () => {
    const fac = await staff('facilitator');
    const put = (code: string, surveyKey: string) =>
      api(`/facilitator/teams/${code}`, { token: fac, method: 'PUT', body: { surveyKey } });
    expect((await put(TEAM_A, 'nope')).status).toBe(400);
    expect((await put(TEAM_A, 'sph')).status).toBe(200);
    expect((await api('/facilitator/setup', { token: fac })).json.teams[0].surveyKey).toBe('sph');
    await put(TEAM_A, 'pihps-trad');
    await setPhase('interview');
    await submittedInterview(TEAM_A, 2, 'r1');
    expect((await put(TEAM_A, 'sph')).status).toBe(409);
  });
});

describe('pantauan, mode latihan, dan ekspor', () => {
  it('pantauan menghitung tahap, record, dan query terbuka tiap tim', async () => {
    await setPhase('interview');
    await submittedInterview(TEAM_A, 2, 'r1');
    await joinAs(TEAM_A, 1);
    const res = (await api('/facilitator/monitor', { token: await staff('facilitator') })).json;
    expect(res.phase).toBe('interview');
    expect(res.teams).toHaveLength(14);
    const a = res.teams[0];
    expect(a).toMatchObject({ code: TEAM_A, members: 5, openQueries: 0 });
    expect(a.joined).toBeGreaterThanOrEqual(2);
    expect(a.records).toBeGreaterThan(0);
    expect(a.holders).toEqual({ enumerator: 1 });
    expect(a.stages.find((s: { key: string }) => s.key === 'wawancara').status).toBe('running');
  });

  it('mode latihan menghapus pekerjaan tim, tim dan peserta tetap', async () => {
    await setPhase('interview');
    await submittedInterview(TEAM_A, 2, 'r1');
    const fac = await staff('facilitator');
    await api('/facilitator/injections/prepare', { token: fac, method: 'POST' });
    expect((await api('/facilitator/reset', { token: fac, body: { confirm: 'SALAH' } })).status).toBe(400);
    expect((await api('/facilitator/reset', { token: fac, body: { confirm: EVENT.toLowerCase() } })).status).toBe(200);
    expect(await count('SELECT COUNT(*) AS n FROM interviews')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM record_versions')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM injection_rules WHERE team_id IS NOT NULL')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM injection_rules WHERE team_id IS NULL')).toBeGreaterThan(0);
    expect(await count('SELECT COUNT(*) AS n FROM participants WHERE team_id IS NOT NULL')).toBe(70);
    expect((await env.DB.prepare('SELECT phase FROM events').first<{ phase: string }>())!.phase).toBe('setup');
  });

  it('ekspor skor dan seluruh data event sebagai CSV', async () => {
    await setPhase('interview');
    await submittedInterview(TEAM_A, 2, 'r1');
    const fac = await staff('facilitator');
    for (const kind of ['teams', 'individuals', 'partners']) {
      const r = await api(`/facilitator/scores.csv?kind=${kind}`, { token: fac });
      expect(r.status).toBe(200);
      expect(r.type).toContain('text/csv');
    }
    expect((await api('/facilitator/scores.csv', { token: fac })).text.split('\n')).toHaveLength(16);
    const all = await api('/facilitator/export.csv', { token: fac });
    expect(all.text).toContain('tim,kode_tim,wawancara');
    expect(all.text).toContain('Tim 1,PSR1KQ');
  });
});

describe('injeksi dari panel', () => {
  it('menyiapkan aturan semua tim dan menilai keseimbangan', async () => {
    const fac = await staff('facilitator');
    expect((await api('/facilitator/injections', { token: fac })).json.balanced).toBe(false);
    expect((await api('/facilitator/injections/prepare', { token: fac, method: 'POST' })).json.prepared).toBe(14);
    const res = (await api('/facilitator/injections', { token: fac })).json;
    expect(res.balanced).toBe(true);
    for (const t of res.teams) {
      expect(t.rules).toHaveLength(4);
      expect(t.rules.every((r: { status: string; question: string }) => r.status === 'scheduled' && r.question)).toBe(
        true,
      );
    }
  });

  it('picu manual: tersamar sebagai serah terima sampai Ungkap', async () => {
    const fac = await staff('facilitator');
    await api('/facilitator/injections/prepare', { token: fac, method: 'POST' });
    const rules = (await api('/facilitator/injections', { token: fac })).json.teams[0].rules as {
      id: string;
      trigger: string;
      n: number;
    }[];
    const rule = rules.find((r) => r.trigger === 'enumerator_to_data_entry')!;
    // Nothing has passed this handoff yet.
    expect((await api(`/facilitator/rules/${rule.id}/fire`, { token: fac, method: 'POST' })).status).toBe(409);

    await setPhase('interview');
    const iv = await submittedInterview(TEAM_A, 2, 'r1');
    await api(`/interviews/${iv.id}/handoff`, { token: iv.token, body: { checked: true } });
    const status = async () =>
      (await env.DB.prepare('SELECT status FROM injection_rules WHERE id = ?')
        .bind(rule.id)
        .first<{ status: string }>())!.status;
    if ((await status()) === 'scheduled') {
      const fired = await api(`/facilitator/rules/${rule.id}/fire`, { token: fac, method: 'POST' });
      expect(fired.status).toBe(200);
    }
    expect(await status()).toBe('fired');
    expect((await api(`/facilitator/rules/${rule.id}/fire`, { token: fac, method: 'POST' })).status).toBe(409);
    const view = await api(`/interviews/${iv.id}/records`, { token: await joinAs(TEAM_A, 1) });
    expect(view.text).not.toMatch(/"injected"|"system"|is_?injected/);
  });

  it('picu manual aturan n=2 setelah satu serah terima', async () => {
    const fac = await staff('facilitator');
    await api('/facilitator/injections/prepare', { token: fac, method: 'POST' });
    const rules = (await api('/facilitator/injections', { token: fac })).json.teams[0].rules as {
      id: string;
      trigger: string;
      n: number;
    }[];
    const late = rules.find((r) => r.trigger === 'data_entry_to_qc' && r.n === 2) ?? rules.find((r) => r.n === 2);
    if (!late) return; // this team's seed put every rule on the first handoff
    await setPhase('interview');
    const iv = await submittedInterview(TEAM_A, 2, 'r1');
    await api(`/interviews/${iv.id}/handoff`, { token: iv.token, body: { checked: true } });
    if (late.trigger !== 'enumerator_to_data_entry') {
      await setPhase('qc');
      await api(`/interviews/${iv.id}/handoff`, { token: await joinAs(TEAM_A, 4), body: { checked: true } });
    }
    const res = await api(`/facilitator/rules/${late.id}/fire`, { token: fac, method: 'POST' });
    expect([200, 409]).toContain(res.status);
    if (res.status === 200) {
      const v = await env.DB.prepare(
        'SELECT handoff_actor_id, actor_role FROM record_versions WHERE is_injected = 1 ORDER BY created_at DESC LIMIT 1',
      ).first<{ handoff_actor_id: string; actor_role: string }>();
      expect(v).toMatchObject({ actor_role: 'system' });
      expect(v!.handoff_actor_id).toMatch(/^pt_PSR1KQ_[2-4]$/);
    }
  });
});

describe('mode latihan setelah injeksi terpicu', () => {
  it('reset berhasil walau aturan sudah menunjuk record', async () => {
    await interviewWithInjection(TEAM_A);
    const fac = await staff('facilitator');
    expect((await api('/facilitator/reset', { token: fac, body: { confirm: EVENT } })).status).toBe(200);
    expect(await count('SELECT COUNT(*) AS n FROM records')).toBe(0);
  });
});
