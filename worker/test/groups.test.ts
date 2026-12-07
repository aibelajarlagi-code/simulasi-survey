// Editor kelompok: fasilitator menentukan isi dan ukuran kelompok serta survei tiap orang.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, joinAs, staff, TEAM_A } from './helpers';
import { setEventPhase } from './phase';

const put = async (groups: unknown, token?: string) =>
  api('/facilitator/groups', { token: token ?? (await staff('facilitator')), method: 'PUT', body: { groups } });

async function names(n: number) {
  const fac = await staff('facilitator');
  const pool = (await api('/facilitator/setup', { token: fac })).json.pool as { name: string; partner: string }[];
  return pool.slice(0, n);
}

const surveys = async () =>
  (await env.DB.prepare('SELECT survey_key FROM instruments ORDER BY id').all<{ survey_key: string }>()).results.map(
    (r) => r.survey_key,
  );

describe('editor kelompok', () => {
  it('menyusun kelompok berukuran 2, 3, dan 4 dengan survei berbeda dalam satu kelompok', async () => {
    const [s1, s2] = await surveys();
    const p = await names(9);
    const m = (i: number, surveyKey: string) => ({ ...p[i], surveyKey });
    const res = await put([
      { members: [m(0, s1), m(1, s1)] },
      { members: [m(2, s1), m(3, s2), m(4, s1)] },
      { members: [m(5, s2), m(6, s2), m(7, s1), m(8, s2)] },
    ]);
    expect(res.status).toBe(200);
    expect(res.json).toMatchObject({ teams: 3, participants: 9 });
    const setup = (await api('/facilitator/setup', { token: await staff('facilitator') })).json;
    expect(setup.teams.map((t: { members: unknown[] }) => t.members.length)).toEqual([2, 3, 4]);
    // Kelompok campuran: survei tiap orang tersimpan, persona kursi 2 mengikuti survei kursi 1.
    const mixed = setup.teams[1].members as { survey: string }[];
    expect(mixed.map((x) => x.survey)).toEqual([s1, s2, s1]);
    // Nama yang tidak dipakai tetap ada di daftar pilihan.
    expect(setup.pool.length).toBeGreaterThan(9);
  });

  it('menolak ukuran kelompok di luar 2-4, nama ganda atau tak dikenal, survei tak dikenal', async () => {
    const [s1] = await surveys();
    const p = await names(6);
    const m = (i: number) => ({ ...p[i], surveyKey: s1 });
    expect((await put([{ members: [m(0)] }])).status).toBe(400);
    expect((await put([{ members: [m(0), m(1), m(2), m(3), m(4)] }])).status).toBe(400);
    expect((await put([{ members: [m(0), m(0)] }])).status).toBe(400);
    expect((await put([{ members: [m(0), { name: 'Orang Asing', partner: '', surveyKey: s1 }] }])).status).toBe(400);
    expect((await put([{ members: [m(0), { ...p[1], surveyKey: 'tidak-ada' }] }])).status).toBe(400);
    expect((await put([])).status).toBe(400);
  });

  it('hanya fasilitator dan hanya pada fase setup', async () => {
    const [s1] = await surveys();
    const p = await names(2);
    const body = [{ members: p.map((x) => ({ ...x, surveyKey: s1 })) }];
    expect((await put(body, await joinAs(TEAM_A, 1))).status).toBe(403);
    await setEventPhase(env.DB, 'session1', 1);
    expect((await put(body)).status).toBe(409);
  });
});
