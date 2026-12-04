// Satu orang dengan dua akun (keputusan 4 Nov): data entry sekaligus QC di satu tim, atau supervisor dua tim.
// Orangnya cukup satu perangkat dan berganti akun dari aplikasi.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, EVENT, staff } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);

const CSV = `nama,mitra,peran,tim
Haris,Mitra A,Supervisor,1
Nadia,Mitra A,Enumerator,1
Ana,Mitra A,Enumerator,1
Fikri,Mitra A,Data entry,1
Fikri,Mitra A,QC,1
Ayu,Mitra B,Supervisor,2
Eva,Mitra B,Enumerator,2
Abel,Mitra B,Enumerator,2
Edo,Mitra B,Data entry,2
Ira,Mitra B,QC,2
Ayu,Mitra B,Supervisor,3
Gita,Mitra B,Enumerator,3
Bela,Mitra B,Enumerator,3
Kiki,Mitra B,Data entry,3
Elsa,Mitra B,QC,3
Iwan,Mitra C,Supervisor,4
Ina,Mitra C,Enumerator,4
Edi,Mitra C,Enumerator,4
Apri,Mitra C,Enumerator,4
Tia,Mitra C,Data entry,4
Agnes,Mitra C,QC,4`;

async function importRoster() {
  await setPhase('setup');
  const res = await api('/facilitator/roster', { token: await staff('facilitator'), body: { csv: CSV } });
  expect(res.status, res.text).toBe(200);
  return (
    await env.DB.prepare('SELECT t.code, t.name FROM teams t ORDER BY t.name').all<{ code: string; name: string }>()
  ).results;
}

async function member(teamName: string, name: string, role: string) {
  return (await env.DB.prepare(
    'SELECT p.id, t.code FROM participants p JOIN teams t ON t.id = p.team_id WHERE t.name = ? AND p.display_name = ? AND p.role = ?',
  )
    .bind(teamName, name, role)
    .first<{ id: string; code: string }>())!;
}

async function join(teamName: string, name: string, role: string) {
  const m = await member(teamName, name, role);
  const res = await api('/join', { body: { joinCode: EVENT, teamCode: m.code, participantId: m.id } });
  return res.json.token as string;
}

describe('impor peserta', () => {
  it('orang yang sama boleh dua peran atau dua tim; tim bernomor boleh 3 enumerator', async () => {
    const teams = await importRoster();
    expect(teams.map((t) => t.name)).toEqual(['Tim 1', 'Tim 2', 'Tim 3', 'Tim 4']);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM participants WHERE display_name = 'Fikri'").first<{
      n: number;
    }>();
    expect(n!.n).toBe(2);
    const enumerators = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM participants p JOIN teams t ON t.id = p.team_id WHERE t.name = 'Tim 4' AND p.role = 'enumerator'",
    ).first<{ n: number }>();
    expect(enumerators!.n).toBe(3);
  });

  it('peran yang sama dua kali di tim yang sama tetap ditolak', async () => {
    await setPhase('setup');
    const res = await api('/facilitator/roster', {
      token: await staff('facilitator'),
      body: { csv: `${CSV}\nFikri,Mitra A,QC,1` },
    });
    expect(res.status).toBe(400);
    expect(res.json.issues.map((i: { code: string }) => i.code)).toContain('duplicate');
  });
});

describe('ganti peran', () => {
  it('data entry beralih ke QC di tim yang sama, lalu kembali', async () => {
    await importRoster();
    const de = await join('Tim 1', 'Fikri', 'data_entry');
    const me = (await api('/me', { token: de })).json;
    expect(me.me.role).toBe('data_entry');
    expect(me.alternates).toEqual([
      { id: (await member('Tim 1', 'Fikri', 'qc_officer')).id, role: 'qc_officer', team: expect.any(Object) },
    ]);
    const res = await api('/switch', { token: de, body: { participantId: me.alternates[0].id } });
    expect(res.status).toBe(200);
    const qc = (await api('/me', { token: res.json.token })).json;
    expect(qc.me.role).toBe('qc_officer');
    expect(qc.alternates.map((a: { role: string }) => a.role)).toEqual(['data_entry']);
    const back = await api('/switch', { token: res.json.token, body: { participantId: qc.alternates[0].id } });
    expect((await api('/me', { token: back.json.token })).json.me.role).toBe('data_entry');
  });

  it('supervisor beralih ke tim lain yang juga dipegangnya', async () => {
    await importRoster();
    const t2 = await join('Tim 2', 'Ayu', 'pm_supervisor');
    const me = (await api('/me', { token: t2 })).json;
    expect(me.alternates).toHaveLength(1);
    expect(me.alternates[0].team.name).toBe('Tim 3');
    const res = await api('/switch', { token: t2, body: { participantId: me.alternates[0].id } });
    const home = (await api('/home', { token: res.json.token })).json;
    expect(home.team.name).toBe('Tim 3');
  });

  it('tidak bisa beralih ke akun orang lain; peserta biasa tidak punya akun lain', async () => {
    await importRoster();
    const de = await join('Tim 1', 'Fikri', 'data_entry');
    const other = await member('Tim 1', 'Haris', 'pm_supervisor');
    expect((await api('/switch', { token: de, body: { participantId: other.id } })).status).toBe(403);
    const anita = await join('Tim 1', 'Ana', 'enumerator');
    expect((await api('/me', { token: anita })).json.alternates).toEqual([]);
    const fac = await staff('facilitator');
    expect((await api('/me', { token: fac })).json.alternates).toEqual([]);
  });
});
