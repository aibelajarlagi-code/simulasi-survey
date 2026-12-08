// Wawancara per ronde. Kriteria: enumerator ronde itu menyelesaikan wawancaranya, versi `entry` tercatat.
// Persona tim 1 (seed): kursi 1 r1/r4, kursi 2 r2/r3, kursi 3 r3/r1. Sesi 2 ronde 2: kursi 2 mewawancarai
// kursi 3 yang memerankan r1 (Bu Yusnita).
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, calmAnswers, joinAs, staff, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string, round = 1) => setEventPhase(env.DB, phase, round);
const SPE = 'UKN6RA';

interface Q {
  key: string;
  answerType: string;
  unitRule: { std?: string };
  history: number[];
}

async function start(team: string, member: number) {
  const token = await joinAs(team, member);
  const res = await api('/interviews', { token, body: {} });
  return { token, id: res.json?.id as string, status: res.status };
}

/** Recorded answers of an interview, one row per record version. */
async function recordsOf(id: string) {
  const { results } = await env.DB.prepare(
    `SELECT q.key AS question_key, v.version_no, v.change_type, v.actor_role, v.actor_id, v.value FROM records r
     JOIN questions q ON q.id = r.question_id JOIN record_versions v ON v.record_id = r.id
     WHERE r.interview_id = ? ORDER BY q.ord, v.version_no`,
  )
    .bind(id)
    .all<{
      question_key: string;
      version_no: number;
      change_type: string;
      actor_role: string;
      actor_id: string;
      value: string;
    }>();
  return results;
}

async function load(token: string, id: string) {
  return (await api(`/interviews/${id}`, { token })).json;
}

describe('memulai wawancara', () => {
  it('ditolak sebelum sesi simulasi dibuka dan setelahnya', async () => {
    expect((await start(TEAM_A, 1)).status).toBe(409);
    for (const phase of ['feedback', 'closed']) {
      await setPhase(phase);
      expect((await start(TEAM_A, 1)).status).toBe(409);
    }
  });

  it('jadwal: tiap ronde satu wawancara, tiap enumerator hanya bisa mengisi rondenya sendiri', async () => {
    await setPhase('session1');
    const res = await api('/interviews', { token: await joinAs(TEAM_A, 1) });
    expect(res.json).toMatchObject({ open: true, session: 1, round: 1 });
    type Slot = {
      session: number;
      round: number;
      current: boolean;
      canStart: boolean;
      enumerator: { name: string };
      respondent: { name: string };
      persona: { key: string; name: string };
    };
    const slots = res.json.slots as Slot[];
    expect(slots.map((x) => `${x.session}.${x.round}:${x.persona.key}`)).toEqual([
      '1.1:r2',
      '1.2:r3',
      '1.3:r1',
      '2.1:r3',
      '2.2:r1',
      '2.3:r4',
    ]);
    expect(slots[0]).toMatchObject({
      current: true,
      canStart: true,
      enumerator: { name: 'Andi A.' },
      respondent: { name: 'Bunga H.' },
      persona: { name: 'Pak Azwar' },
    });
    // Sesi 1 (kertas) dibuka setelah semua ronde selesai: tiap enumerator bisa mengisi ronde miliknya.
    expect(slots.filter((x) => x.canStart)).toHaveLength(1);
    const other = await api('/interviews', { token: await joinAs(TEAM_A, 2) });
    expect(other.json.slots.filter((x: Slot) => x.canStart).map((x: Slot) => `${x.session}.${x.round}`)).toEqual([
      '1.2',
    ]);
    const obs = await api(`/interviews?code=${TEAM_A}`, { token: await staff('observer') });
    expect(obs.json.slots.some((x: Slot) => x.canStart)).toBe(false);
  });

  it('hanya enumerator pemilik ronde; memulai lagi membuka wawancara yang sama', async () => {
    await setPhase('session1');
    expect((await api('/interviews', { token: await staff('observer'), body: {} })).status).toBe(403);
    const second = await start(TEAM_A, 2);
    expect(second.status).toBe(201);
    const first = await start(TEAM_A, 1);
    expect(first.status).toBe(201);
    const again = await api('/interviews', { token: first.token, body: {} });
    expect(again.json.id).toBe(first.id);
    const iv = await load(first.token, first.id);
    expect(iv.interview).toMatchObject({ session: 1, round: 1, respondent: 'Bunga H.' });
    expect(iv.persona.name).toBe('Pak Azwar');
  });

  it('ronde berikutnya: wawancara lama tetap bisa diselesaikan; triad istirahat di ronde 4', async () => {
    await setPhase('session1');
    const first = await start(TEAM_A, 1);
    await setPhase('session1', 2);
    // Joining again replaces the session token.
    const later = await start(TEAM_A, 1);
    // Memulai lagi membuka wawancara yang sama, bukan ronde baru.
    expect(later.id).toBe(first.id);
    const list = await api('/interviews', { token: later.token });
    expect(list.json.slots[0]).toMatchObject({ current: false, canStart: true });
    const body = { answers: { gula: { amount: 18000, unit: 'kg', period: 'hari ini' } } };
    expect((await api(`/interviews/${first.id}/draft`, { token: later.token, method: 'PUT', body })).status).toBe(200);
    expect((await start(TEAM_A, 2)).status).toBe(201);
    await setPhase('session1', 4);
    // Semua ronde Sesi 1 sudah dimulai pemiliknya: tidak ada ronde baru untuk kursi 1 selain yang berjalan.
    expect((await api('/interviews', { token: later.token, body: {} })).json.id).toBe(first.id);
    await setPhase('feedback');
    expect((await api(`/interviews/${first.id}/draft`, { token: later.token, method: 'PUT', body })).status).toBe(409);
  });
});

describe('isi wawancara', () => {
  it('memuat pertanyaan, riwayat responden ini, dan hanya pemiliknya yang bisa mengedit', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    const iv = await load(token, id);
    expect(iv.questions).toHaveLength(24);
    // The identity items (market, trader, address) come first, then the commodity rows.
    expect(iv.questions[3]).toMatchObject({
      key: 'beras_medium',
      answerType: 'price',
      text: expect.stringContaining('beras kualitas medium I'),
    });
    expect(iv.questions.find((q: Q) => q.key === 'cabai_rawit').history.at(-1)).toBe(35500);
    expect(iv.instrument).toMatchObject({ currentPeriod: 'hari ini', priceThreshold: 0.2 });
    expect(iv.interview.canEdit).toBe(true);
    expect((await load(await joinAs(TEAM_A, 3), id)).interview.canEdit).toBe(false);
    expect((await api(`/interviews/${id}`, { token: await joinAs(TEAM_B, 1) })).status).toBe(404);
  });

  it('draf tersimpan otomatis; kunci yang tidak dikenal dibuang; hanya pemilik', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    const body = {
      answers: { gula: { amount: 18000, unit: 'kg', period: 'hari ini' }, palsu: { amount: 1 } },
      flags: ['terburu_buru', 'bukan'],
      index: 3,
    };
    expect((await api(`/interviews/${id}/draft`, { token, method: 'PUT', body })).status).toBe(200);
    const iv = await load(token, id);
    expect(iv.answers).toEqual({ gula: { amount: 18000, unit: 'kg', period: 'hari ini' } });
    expect(iv.draft).toMatchObject({ flags: ['terburu_buru'], index: 3 });
    expect((await api(`/interviews/${id}/draft`, { token: await joinAs(TEAM_A, 3), method: 'PUT', body })).status).toBe(
      403,
    );
  });
});

describe('mengirim wawancara', () => {
  it('wawancara dengan pertanyaan kosong tetap bisa dikirim; yang kosong dinilai belum terjawab', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    const res = await api(`/interviews/${id}/submit`, { token, method: 'POST' });
    expect(res.status).toBe(200);
    const iv = await load(token, id);
    expect(iv.interview.status).toBe('submitted');
    expect(iv.interview.scoreCorrect ?? 0).toBe(0);
  });

  it('wawancara selesai dan setiap jawaban tercatat sebagai versi entry', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    const iv = await load(token, id);
    await api(`/interviews/${id}/draft`, {
      token,
      method: 'PUT',
      body: { answers: calmAnswers(iv.questions, 'hari ini'), flags: ['sinyal_buruk'] },
    });
    const res = await api(`/interviews/${id}/submit`, { token, method: 'POST' });
    expect(res.status, res.text).toBe(200);

    const records = await recordsOf(id);
    expect(records).toHaveLength(24);
    for (const r of records)
      expect(r).toMatchObject({
        version_no: 1,
        change_type: 'entry',
        actor_role: 'enumerator',
        actor_id: `pt_${TEAM_A}_2`,
      });
    const after = await load(token, id);
    expect(after.interview).toMatchObject({ status: 'submitted', canEdit: false });
    expect(after.qualityFlags).toEqual(['sinyal_buruk']);
    expect((await api(`/interviews/${id}/draft`, { token, method: 'PUT', body: {} })).status).toBe(409);
    expect((await api(`/interviews/${id}/submit`, { token, method: 'POST' })).status).toBe(409);
    const home = await api('/home', { token });
    expect(home.json.activity.map((a: { text: string }) => a.text)).toContain('menyelesaikan wawancara Bu Yusnita');
  });

  it('skip logic: jawaban pada cabang yang tidak dilalui tidak tercatat', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(SPE, 2);
    const iv = await load(token, id);
    expect(iv.questions.find((q: Q) => q.key === 'eksp_jual_3_tetap').showIf).toEqual({
      any: [{ q: 'eksp_jual_3', in: [1] }],
    });
    const answers = calmAnswers(iv.questions, iv.instrument.currentPeriod) as Record<string, Record<string, unknown>>;
    // "Naik", but a "tetap" follow-up is still in the draft from an earlier path.
    answers.eksp_jual_3 = { choice: 0, month: 'Januari 2027' };
    answers.eksp_jual_3_tetap = { choice: 1 };
    await api(`/interviews/${id}/draft`, { token, method: 'PUT', body: { answers, evidence: true } });
    const res = await api(`/interviews/${id}/submit`, { token, method: 'POST' });
    expect(res.status, res.text).toBe(200);
    const keys = (await recordsOf(id)).map((r) => r.question_key);
    expect(keys).toContain('eksp_jual_3_naik');
    expect(keys).toContain('eksp_jual_3_pct');
    expect(keys).not.toContain('eksp_jual_3_tetap');
    expect(keys).not.toContain('eksp_jual_3_turun');
  });

  it('anomali harga komoditas tidak menghalangi kirim; alasan tersimpan bila diisi', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    const iv = await load(token, id);
    const answers = calmAnswers(iv.questions, 'hari ini') as Record<string, Record<string, unknown>>;
    answers.cabai_rawit = { amount: 60000, unit: 'kg', period: 'hari ini' };
    await api(`/interviews/${id}/draft`, { token, method: 'PUT', body: { answers } });
    expect((await api(`/interviews/${id}/submit`, { token, method: 'POST' })).status).toBe(200);
    const rec = (await recordsOf(id)).find((r) => r.question_key === 'cabai_rawit')!;
    expect(JSON.parse(rec.value)).toMatchObject({ amount: 60000, confirmed_anomaly: true });
    expect(JSON.parse(rec.value).reason).toBeUndefined();
  });

  it('alasan anomali yang diisi ikut tersimpan di nilai versi', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    const iv = await load(token, id);
    const answers = calmAnswers(iv.questions, 'hari ini') as Record<string, Record<string, unknown>>;
    answers.cabai_rawit = { amount: 60000, unit: 'kg', period: 'hari ini', reason: 'Pasokan berkurang' };
    await api(`/interviews/${id}/draft`, { token, method: 'PUT', body: { answers } });
    expect((await api(`/interviews/${id}/submit`, { token, method: 'POST' })).status).toBe(200);
    const rec = (await recordsOf(id)).find((r) => r.question_key === 'cabai_rawit')!;
    expect(JSON.parse(rec.value)).toMatchObject({
      amount: 60000,
      reason: 'Pasokan berkurang',
      confirmed_anomaly: true,
    });
  });

  it('wawancara telepon wajib bukti rekaman (SPE)', async () => {
    await setPhase('session2', 1);
    const { token, id } = await start(SPE, 1);
    const iv = await load(token, id);
    expect(iv.interview.channel).toBe('phone');
    const answers = calmAnswers(iv.questions, 'bulan ini');
    await api(`/interviews/${id}/draft`, { token, method: 'PUT', body: { answers } });
    const bad = await api(`/interviews/${id}/submit`, { token, method: 'POST' });
    expect(bad.json.problems.evidence).toBe(true);
    await api(`/interviews/${id}/draft`, {
      token,
      method: 'PUT',
      body: { answers, evidence: true, evidenceNote: 'rekaman-01.m4a' },
    });
    expect((await api(`/interviews/${id}/submit`, { token, method: 'POST' })).status).toBe(200);
    const ev = await env.DB.prepare('SELECT kind, note FROM evidence WHERE interview_id = ?').bind(id).first();
    expect(ev).toEqual({ kind: 'recording', note: 'rekaman-01.m4a' });
  });

  it('jawaban yang sudah dikirim menjadi pembanding (median) untuk wawancara berikutnya', async () => {
    await setPhase('session2', 1);
    for (const member of [1]) {
      const { token, id } = await start(TEAM_A, member);
      const iv = await load(token, id);
      await api(`/interviews/${id}/draft`, {
        token,
        method: 'PUT',
        body: { answers: calmAnswers(iv.questions, 'hari ini') },
      });
      expect((await api(`/interviews/${id}/submit`, { token, method: 'POST' })).status).toBe(200);
    }
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    // r3 (session 2 round 1) and r1 (round 2) both sell cabai rawit.
    expect((await load(token, id)).peers.cabai_rawit).toHaveLength(1);
  });
});

describe('foto bukti', () => {
  const PNG = btoa(String.fromCharCode(137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0));

  it('unggah, lihat oleh rekan tim, tidak oleh tim lain, dan hapus', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    const up = await api(`/interviews/${id}/photos`, {
      token,
      body: { questionKey: 'gula', mime: 'image/png', data: PNG },
    });
    expect(up.status).toBe(201);
    expect((await load(token, id)).photos).toEqual([{ id: up.json.id, questionKey: 'gula' }]);
    const seen = await api(`/photos/${up.json.id}`, { token: await joinAs(TEAM_A, 3) });
    expect(seen.status).toBe(200);
    expect(seen.type).toBe('image/png');
    expect((await api(`/photos/${up.json.id}`, { token: await joinAs(TEAM_B, 1) })).status).toBe(404);
    expect((await api(`/photos/${up.json.id}`, { token, method: 'DELETE' })).status).toBe(200);
  });

  it('menolak jenis file lain dan lebih dari tiga foto per pertanyaan', async () => {
    await setPhase('session2', 2);
    const { token, id } = await start(TEAM_A, 2);
    expect(
      (
        await api(`/interviews/${id}/photos`, {
          token,
          body: { questionKey: 'gula', mime: 'application/pdf', data: PNG },
        })
      ).status,
    ).toBe(400);
    for (let i = 0; i < 3; i++)
      await api(`/interviews/${id}/photos`, { token, body: { questionKey: 'gula', mime: 'image/png', data: PNG } });
    expect(
      (await api(`/interviews/${id}/photos`, { token, body: { questionKey: 'gula', mime: 'image/png', data: PNG } }))
        .status,
    ).toBe(409);
  });
});

describe('observasi', () => {
  it('observer menandai 10 indikator Ya / Tidak / Tidak berlaku dengan catatan; peserta tidak bisa', async () => {
    await setPhase('session2', 2);
    const { id } = await start(TEAM_A, 2);
    const obs = await staff('observer');
    const list = await api(`/observations?code=${TEAM_A}`, { token: obs });
    expect(list.json.indicators).toHaveLength(10);
    expect(new Set(list.json.indicators.map((i: { group: string }) => i.group))).toEqual(
      new Set(['Sikap dan Probing', 'Ketepatan Angka']),
    );
    expect(list.json.interviews.map((i: { id: string }) => i.id)).toEqual([id]);

    const body = {
      scores: { netral: 'ya', periode: 'tidak', wajar: 'na' },
      itemNotes: { periode: 'Tidak menanyakan sama dengan kapan.' },
      leading: 1,
      neutral: 4,
      notes: 'Sekali menyebut angka kemarin.',
    };
    expect((await api(`/observations/${id}`, { token: obs, method: 'PUT', body })).status).toBe(200);
    await api(`/observations/${id}`, { token: obs, method: 'PUT', body: { ...body, leading: 2 } });
    const again = await api(`/observations?code=${TEAM_A}`, { token: obs });
    expect(again.json.interviews[0].observation).toMatchObject({
      scores: { netral: 'ya', periode: 'tidak', wajar: 'na' },
      itemNotes: { periode: 'Tidak menanyakan sama dengan kapan.' },
      leading: 2,
      neutral: 4,
    });

    expect(
      (await api(`/observations/${id}`, { token: obs, method: 'PUT', body: { scores: { netral: 3 } } })).status,
    ).toBe(400);
    expect(
      (await api(`/observations/${id}`, { token: obs, method: 'PUT', body: { scores: { karangan: 'ya' } } })).status,
    ).toBe(400);
    expect((await api(`/observations?code=${TEAM_A}`, { token: await joinAs(TEAM_A, 1) })).status).toBe(403);

    // Rangkuman per enumerator untuk debriefing: gabungan semua observer, hanya untuk fasilitator.
    const fac = await staff('facilitator');
    await api(`/observations/${id}`, {
      token: fac,
      method: 'PUT',
      body: { scores: { netral: 'tidak', periode: 'ya' } },
    });
    const sum = await api('/facilitator/observations/summary', { token: fac });
    expect(sum.status).toBe(200);
    expect(sum.json.people).toHaveLength(1);
    const person = sum.json.people[0];
    expect(person).toMatchObject({ interviews: 1, teams: [expect.any(String)] });
    expect(person.items.netral).toMatchObject({ ya: 1, tidak: 1 });
    expect(person.items.periode.notes[0].text).toBe('Tidak menanyakan sama dengan kapan.');
    expect(person.share).toBe(0.5);
    expect((await api('/facilitator/observations/summary', { token: obs })).status).toBe(403);
  });
});
