// Masuk tanpa kode: pilih nama dari daftar acara, instansi diisi sendiri, peserta pengganti lewat "Lainnya".
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, TEAM_A } from './helpers';

const pid = (n: number) => `pt_${TEAM_A}_${n}`;

describe('masuk dengan memilih nama', () => {
  it('daftar nama berisi semua peserta acara dengan kelompok dan survei, tanpa persona', async () => {
    const res = await api('/join/people');
    expect(res.status).toBe(200);
    const andi = res.json.people.find((p: { id: string }) => p.id === pid(1));
    expect(andi).toEqual({
      id: pid(1),
      displayName: 'Andi A.',
      partnerName: 'Mitra A',
      joined: false,
      team: 'Tim 1',
      survey: 'PIHPS Pasar Tradisional',
    });
    expect(res.json.people.length).toBeGreaterThan(30);
    expect(res.text).not.toMatch(/persona|answer_key/);
  });

  it('masuk tanpa kode, instansi tersimpan, dan bisa masuk lagi dengan nama yang sama', async () => {
    const first = await api('/join', { body: { participantId: pid(1), partnerName: '  PT  Contoh ' } });
    expect(first.status).toBe(200);
    expect((await api('/me', { token: first.json.token })).json.me.teamId).toBeTruthy();
    const people = (await api('/join/people')).json.people;
    expect(people.find((p: { id: string }) => p.id === pid(1))).toMatchObject({
      partnerName: 'PT Contoh',
      joined: true,
    });
    // Again without typing the instansi: the stored one is kept; the old device is signed out.
    const again = await api('/join', { body: { participantId: pid(1) } });
    expect(again.status).toBe(200);
    expect((await api('/me', { token: first.json.token })).status).toBe(401);
  });

  it('instansi wajib bila belum pernah diisi', async () => {
    await env.DB.prepare('UPDATE participants SET partner_name = NULL WHERE id = ?').bind(pid(2)).run();
    const res = await api('/join', { body: { participantId: pid(2) } });
    expect(res.status).toBe(400);
    expect(res.json.error).toMatch(/instansi/);
  });

  it('nama yang tidak ada ditolak', async () => {
    expect((await api('/join', { body: { participantId: 'pt_tidak_ada', partnerName: 'X' } })).status).toBe(404);
  });

  it('peserta pengganti mengambil kursi peserta yang belum pernah masuk', async () => {
    const res = await api('/join', { body: { replaceId: pid(3), displayName: 'Dewi P.', partnerName: 'Lembaga D' } });
    expect(res.status).toBe(200);
    expect(res.json.me.displayName).toBe('Dewi P.');
    const row = await env.DB.prepare('SELECT display_name, partner_name FROM participants WHERE id = ?')
      .bind(pid(3))
      .first();
    expect(row).toMatchObject({ display_name: 'Dewi P.', partner_name: 'Lembaga D' });
    // The seat is taken now: nobody else can replace it.
    const twice = await api('/join', { body: { replaceId: pid(3), displayName: 'Eko', partnerName: 'Y' } });
    expect(twice.status).toBe(409);
    expect((await api('/join', { body: { replaceId: pid(1), displayName: '', partnerName: 'Y' } })).status).toBe(400);
  });

  it('staf masuk dengan PIN saja', async () => {
    expect((await api('/staff/login', { body: { pin: '0611' } })).status).toBe(200);
    const wrong = await api('/staff/login', { body: { pin: '9999' } });
    expect(wrong.status).toBe(401);
    expect(wrong.json.error).toBe('PIN salah.');
  });
});
