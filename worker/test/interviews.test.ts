// Wawancara. Kriteria: enumerator menyelesaikan satu wawancara, versi `entry` tercatat.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, calmAnswers, joinAs, staff, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);
const SPE = 'UKN6RA';

interface Q {
  key: string;
  answerType: string;
  unitRule: { std?: string };
  history: number[];
}

async function start(team: string, member: number, personaKey: string) {
  const token = await joinAs(team, member);
  const res = await api('/interviews', { token, body: { personaKey } });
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
  it('ditolak sebelum fase wawancara dibuka dan setelah acara ditutup', async () => {
    expect((await start(TEAM_A, 2, 'r1')).status).toBe(409);
    await setPhase('closed');
    expect((await start(TEAM_A, 2, 'r1')).status).toBe(409);
  });

  it('daftar menampilkan responden kartu aktor (Bu Sari, Pak Joko) dan siapa yang bisa memulai', async () => {
    await setPhase('interview');
    const res = await api('/interviews', { token: await joinAs(TEAM_A, 2) });
    expect(res.json.open).toBe(true);
    expect(res.json.respondents.map((r: { name: string }) => r.name)).toEqual(['Bu Sari', 'Pak Joko']);
    expect(res.json.respondents.every((r: { canStart: boolean }) => r.canStart)).toBe(true);
    const obs = await api(`/interviews?code=${TEAM_A}`, { token: await staff('observer') });
    expect(obs.json.respondents.some((r: { canStart: boolean }) => r.canStart)).toBe(false);
  });

  it('hanya enumerator; tidak bisa merebut responden enumerator lain', async () => {
    await setPhase('interview');
    expect((await api('/interviews', { token: await staff('observer'), body: { personaKey: 'r1' } })).status).toBe(403);
    const first = await start(TEAM_A, 3, 'r1');
    expect(first.status).toBe(201);
    const again = await api('/interviews', { token: first.token, body: { personaKey: 'r1' } });
    expect(again.json.id).toBe(first.id);
    expect((await start(TEAM_A, 2, 'r1')).status).toBe(409);
    const list = await api('/interviews', { token: await joinAs(TEAM_A, 2) });
    expect(list.json.respondents.find((r: { key: string }) => r.key === 'r1').canStart).toBe(false);
  });

  it('responden cadangan dan responden dari instrumen lain ditolak', async () => {
    await setPhase('interview');
    expect((await start(TEAM_A, 2, 'r5')).status).toBe(404);
    expect((await start(TEAM_A, 2, 'tidak-ada')).status).toBe(404);
  });
});

describe('isi wawancara', () => {
  it('memuat pertanyaan, riwayat responden ini, dan hanya pemiliknya yang bisa mengedit', async () => {
    await setPhase('interview');
    const { token, id } = await start(TEAM_A, 2, 'r1');
    const iv = await load(token, id);
    expect(iv.questions).toHaveLength(21);
    expect(iv.questions[0]).toMatchObject({
      key: 'beras_medium',
      answerType: 'price',
      text: expect.stringContaining('beras kualitas medium I'),
    });
    expect(iv.questions.find((q: Q) => q.key === 'cabai_rawit').history.at(-1)).toBe(46000);
    expect(iv.instrument).toMatchObject({ currentPeriod: 'hari ini', priceThreshold: 0.2 });
    expect(iv.interview.canEdit).toBe(true);
    expect((await load(await joinAs(TEAM_A, 3), id)).interview.canEdit).toBe(false);
    expect((await api(`/interviews/${id}`, { token: await joinAs(TEAM_B, 1) })).status).toBe(404);
  });

  it('draf tersimpan otomatis; kunci yang tidak dikenal dibuang; hanya pemilik', async () => {
    await setPhase('interview');
    const { token, id } = await start(TEAM_A, 2, 'r1');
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
  it('menolak wawancara yang belum lengkap dan menyebut apa yang kurang', async () => {
    await setPhase('interview');
    const { token, id } = await start(TEAM_A, 2, 'r1');
    const res = await api(`/interviews/${id}/submit`, { token, method: 'POST' });
    expect(res.status).toBe(400);
    expect(res.json.problems.missing).toHaveLength(21);
  });

  it('wawancara selesai dan setiap jawaban tercatat sebagai versi entry', async () => {
    await setPhase('interview');
    const { token, id } = await start(TEAM_A, 2, 'r1');
    const iv = await load(token, id);
    await api(`/interviews/${id}/draft`, {
      token,
      method: 'PUT',
      body: { answers: calmAnswers(iv.questions, 'hari ini'), flags: ['sinyal_buruk'] },
    });
    const res = await api(`/interviews/${id}/submit`, { token, method: 'POST' });
    expect(res.status, res.text).toBe(200);

    const records = await recordsOf(id);
    expect(records).toHaveLength(21);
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
    expect(home.json.activity.map((a: { text: string }) => a.text)).toContain('menyelesaikan wawancara Bu Sari');
  });

  it('skip logic: jawaban pada cabang yang tidak dilalui tidak tercatat', async () => {
    await setPhase('interview');
    const { token, id } = await start(SPE, 2, 'r1');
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

  it('anomali harga komoditas wajib alasan (tanpa tiga konfirmasi); tersimpan di nilai versi', async () => {
    await setPhase('interview');
    const { token, id } = await start(TEAM_A, 2, 'r1');
    const iv = await load(token, id);
    const answers = calmAnswers(iv.questions, 'hari ini') as Record<string, Record<string, unknown>>;
    answers.cabai_rawit = { amount: 60000, unit: 'kg', period: 'hari ini' };
    await api(`/interviews/${id}/draft`, { token, method: 'PUT', body: { answers } });
    const bad = await api(`/interviews/${id}/submit`, { token, method: 'POST' });
    expect(bad.json.problems).toMatchObject({ reason: ['cabai_rawit'], confirm: [] });

    answers.cabai_rawit = { ...answers.cabai_rawit, reason: 'Pasokan berkurang' };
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
    await setPhase('interview');
    const { token, id } = await start(SPE, 2, 'r3');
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
    await setPhase('interview');
    for (const [member, persona] of [[3, 'r2']] as const) {
      const { token, id } = await start(TEAM_A, member, persona);
      const iv = await load(token, id);
      await api(`/interviews/${id}/draft`, {
        token,
        method: 'PUT',
        body: { answers: calmAnswers(iv.questions, 'hari ini') },
      });
      expect((await api(`/interviews/${id}/submit`, { token, method: 'POST' })).status).toBe(200);
    }
    const { token, id } = await start(TEAM_A, 2, 'r1');
    expect((await load(token, id)).peers.telur).toHaveLength(1);
  });
});

describe('foto bukti', () => {
  const PNG = btoa(String.fromCharCode(137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0));

  it('unggah, lihat oleh rekan tim, tidak oleh tim lain, dan hapus', async () => {
    await setPhase('interview');
    const { token, id } = await start(TEAM_A, 2, 'r1');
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
    await setPhase('interview');
    const { token, id } = await start(TEAM_A, 2, 'r1');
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
  it('observer menandai 15 indikator Ya / Tidak / Tidak berlaku dengan catatan; peserta tidak bisa', async () => {
    await setPhase('interview');
    const { id } = await start(TEAM_A, 2, 'r1');
    const obs = await staff('observer');
    const list = await api(`/observations?code=${TEAM_A}`, { token: obs });
    expect(list.json.indicators).toHaveLength(15);
    expect(new Set(list.json.indicators.map((i: { group: string }) => i.group))).toEqual(
      new Set(['Sikap dan Probing', 'Ketepatan Angka']),
    );
    expect(list.json.interviews.map((i: { id: string }) => i.id)).toEqual([id]);

    const body = {
      scores: { netral: 'ya', periode: 'tidak', porsi_pasar: 'na' },
      itemNotes: { periode: 'Tidak menanyakan sama dengan kapan.' },
      leading: 1,
      neutral: 4,
      notes: 'Sekali menyebut angka kemarin.',
    };
    expect((await api(`/observations/${id}`, { token: obs, method: 'PUT', body })).status).toBe(200);
    await api(`/observations/${id}`, { token: obs, method: 'PUT', body: { ...body, leading: 2 } });
    const again = await api(`/observations?code=${TEAM_A}`, { token: obs });
    expect(again.json.interviews[0].observation).toMatchObject({
      scores: { netral: 'ya', periode: 'tidak', porsi_pasar: 'na' },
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
