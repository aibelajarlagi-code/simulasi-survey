// Fase 9: privasi (hapus otomatis 30 hari setelah acara) dan cadangan kertas.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { purgeExpired } from '../lib/retention';
import { api, joinAs, staff, submittedInterview, TEAM_A } from './helpers';
import { setEventPhase } from './phase';

const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;

describe('hapus otomatis data event', () => {
  it('tidak menghapus sebelum 30 hari setelah acara', async () => {
    expect(await purgeExpired(env.DB, new Date('2026-12-06T00:00:00Z'))).toEqual([]);
    expect(await count('SELECT COUNT(*) AS n FROM participants')).toBe(70);
  });

  it('menghapus pekerjaan tim dan semua nama peserta setelah 30 hari, sekali saja', async () => {
    await setEventPhase(env.DB, 'interview');
    await submittedInterview(TEAM_A, 2, 'r1');
    await staff('facilitator');
    expect(await purgeExpired(env.DB, new Date('2026-12-07T00:00:00Z'))).toEqual(['evt_sf2026']);
    expect(await count('SELECT COUNT(*) AS n FROM participants')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM interviews')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM record_versions')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM activity')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM teams')).toBe(14);
    const ev = await env.DB.prepare("SELECT phase, json_extract(settings, '$.purged_at') AS at FROM events").first();
    expect(ev).toMatchObject({ phase: 'closed', at: '2026-12-07T00:00:00.000Z' });
    expect(await purgeExpired(env.DB, new Date('2026-12-08T00:00:00Z'))).toEqual([]);
  });
});

describe('cadangan kertas', () => {
  it('hanya fasilitator; berisi kunci jawaban persona, pertanyaan, checklist, dan indikator', async () => {
    expect((await api('/facilitator/print', { token: await joinAs(TEAM_A, 1) })).status).toBe(403);
    const res = await api('/facilitator/print', { token: await staff('facilitator') });
    expect(res.status).toBe(200);
    expect(res.json.checklist.length).toBeGreaterThan(0);
    expect(res.json.witness.length).toBeGreaterThan(0);
    const pihps = res.json.surveys.find((s: { key: string }) => s.key === 'pihps-trad');
    expect(pihps.teams).toEqual(['Tim 1']);
    expect(pihps.questions[0]).toHaveProperty('text');
    // Pak Joko sells rice (Bu Sari does not), so the first question has an answer and a previous value.
    const joko = pihps.personas.find((p: { name: string }) => p.name === 'Pak Joko');
    expect(joko.answerKey).toHaveProperty(pihps.questions[0].key);
    expect(joko.prior[pihps.questions[0].key]).toEqual(expect.any(Number));
  });
});
