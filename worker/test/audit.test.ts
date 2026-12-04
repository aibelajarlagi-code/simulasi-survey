// Fase 7: audit, komitmen, penilaian. Kriteria: skor dihitung benar pada data uji.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/validation';
import { sentenceCount } from '../routes/audit';
import {
  auditQuality,
  computeScores,
  isCorrect,
  observationShare,
  weightedTotal,
  type Injection,
  type ScoreFacts,
} from '../lib/scoring';
import { api, joinAs, staff, submittedInterview, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);
const teamId = (code: string) => `tm_${code}`;

const price: Question = {
  key: 'cabai',
  label: 'Cabai',
  answerType: 'price',
  unitOptions: ['kg', 'ons'],
  unitRule: { std: 'kg', convert: { kg: 1, ons: 10 } },
  options: [],
  percentGroup: null,
  blankAllowed: true,
  validation: {},
};
const choice: Question = {
  ...price,
  key: 'arah',
  answerType: 'choice',
  options: ['Naik', 'Tetap', 'Turun'],
  unitRule: {},
};

describe('rumus skor', () => {
  it('akurasi: toleransi ±2%, satuan dikonversi ke baku, periode harus sama', () => {
    const key = { amount: 14500, unit: 'kg', period: undefined };
    expect(isCorrect(price, key, { amount: 14500, unit: 'kg', period: 'Minggu ini' }, 'Minggu ini')).toBe(true);
    expect(isCorrect(price, key, { amount: 14790, unit: 'kg' }, 'Minggu ini')).toBe(true);
    expect(isCorrect(price, key, { amount: 14800, unit: 'kg' }, 'Minggu ini')).toBe(false);
    expect(isCorrect(price, key, { amount: 1450, unit: 'ons' }, 'Minggu ini')).toBe(true);
    expect(isCorrect(price, key, { amount: 14500, unit: 'ons' }, 'Minggu ini')).toBe(false);
    expect(isCorrect(price, key, { amount: 14500, unit: 'kg', period: 'Minggu lalu' }, 'Minggu ini')).toBe(false);
    expect(isCorrect(price, key, { na: true }, 'Minggu ini')).toBe(false);
    expect(isCorrect(price, key, undefined, 'Minggu ini')).toBe(false);
    expect(isCorrect(choice, { choice: 1 }, { choice: 1 }, '')).toBe(true);
    expect(isCorrect(choice, { choice: 1 }, { choice: 2 }, '')).toBe(false);
  });

  it('kualitas audit: presisi, recall, dan F1', () => {
    const inj = (id: string, recs: string[], found: boolean) =>
      ({ id, recordIds: recs, found }) as unknown as Injection;
    const q = auditQuality(
      [inj('a', ['r1'], true), inj('b', ['r2', 'r3'], true), inj('c', ['r4'], false), inj('d', ['r5'], false)],
      [{ recordId: 'r1' }, { recordId: 'r3' }, { recordId: 'r9' }, { recordId: null }],
    );
    expect(q).toEqual({ precision: 0.5, recall: 0.5, f1: 0.5, correct: 2 });
    expect(auditQuality([], []).f1).toBeNull();
  });

  it('observasi: persentase Ya dari indikator yang berlaku; Tidak berlaku tidak dihitung', () => {
    const json = JSON.stringify({
      netral: { v: 'ya' },
      periode: { v: 'tidak', note: 'Tidak bertanya' },
      porsi_pasar: { v: 'na' },
      sapa: { v: 'ya' },
      catatan_saja: { v: null, note: 'Belum sempat dinilai' },
    });
    expect(observationShare(json)).toBeCloseTo(2 / 3);
    expect(observationShare(JSON.stringify({ porsi_pasar: { v: 'na' } }))).toBeNull();
    // Rows saved before 5 Nov held a 1-4 number.
    expect(observationShare(JSON.stringify({ netral: 3, satuan: 4 }))).toBe(0.875);
  });

  it('total memakai bobot dan melewati komponen tanpa data', () => {
    expect(weightedTotal({ accuracy: 1, qc_catch: 0.5, probing: null }, {})).toBe(0.75);
    expect(weightedTotal({ accuracy: 1, qc_catch: 0.5 }, { accuracy: 3, qc_catch: 1 })).toBe(0.875);
    expect(weightedTotal({}, {})).toBeNull();
  });

  it('skor tim, individu, mitra, dan penghargaan dari data uji', () => {
    const injection = (teamId: string, trigger: string, caught: boolean, found: boolean, rec: string): Injection => ({
      id: rec,
      teamId,
      trigger,
      type: 'outlier',
      interviewId: 'iv',
      questionKey: 'q',
      recordIds: [rec],
      caught,
      found,
    });
    const facts: ScoreFacts = {
      teams: [
        { id: 'A', code: 'AAA111', name: 'Tim 1', cluster: 'Pasar', revealed: true },
        { id: 'B', code: 'BBB222', name: 'Tim 2', cluster: 'Pasar', revealed: false },
      ],
      participants: [
        { id: 'a1', teamId: 'A', name: 'Sup A', partner: 'Mitra X', role: 'pm_supervisor' },
        { id: 'a2', teamId: 'A', name: 'Enum A', partner: 'Mitra Y', role: 'enumerator' },
        { id: 'a5', teamId: 'A', name: 'QC A', partner: 'Mitra X', role: 'qc_officer' },
        { id: 'b2', teamId: 'B', name: 'Enum B', partner: 'Mitra Y', role: 'enumerator' },
      ],
      answers: [
        ...Array.from({ length: 8 }, () => ({ teamId: 'A', enumeratorId: 'a2', correct: true })),
        ...Array.from({ length: 2 }, () => ({ teamId: 'A', enumeratorId: 'a2', correct: false })),
        ...Array.from({ length: 5 }, (_, i) => ({ teamId: 'B', enumeratorId: 'b2', correct: i < 4 })),
      ],
      injections: [
        injection('A', 'enumerator_to_data_entry', true, true, 'rA1'),
        injection('A', 'data_entry_to_qc', false, true, 'rA2'),
        injection('A', 'data_entry_to_qc', true, false, 'rA3'),
        // QC cannot catch this one; it does not count for the catch rate, only for the audit.
        injection('A', 'qc_to_supervisor', false, false, 'rA4'),
        injection('B', 'data_entry_to_qc', true, false, 'rB1'),
      ],
      observations: [
        { teamId: 'A', enumeratorId: 'a2', avg: 0.75 },
        { teamId: 'A', enumeratorId: 'a2', avg: 1 },
      ],
      decisionRatings: [
        { teamId: 'A', rating: 4 },
        { teamId: 'A', rating: 2 },
        { teamId: 'B', rating: 4 },
      ],
      findings: [
        { teamId: 'A', recordId: 'rA1' },
        { teamId: 'A', recordId: 'rA2' },
        { teamId: 'A', recordId: 'rX' },
        { teamId: 'A', recordId: 'rX2' },
      ],
      commitments: [
        { teamId: 'A', role: 'enumerator', rating: 4 },
        { teamId: 'A', role: 'pm_supervisor', rating: 2 },
        { teamId: 'A', role: 'qc_officer', rating: null },
      ],
    };
    const s = computeScores(facts, {});
    const a = s.teams.find((t) => t.code === 'AAA111')!;
    expect(a.scores).toEqual({
      accuracy: 0.8,
      qc_catch: 2 / 3,
      probing: 3.5 / 4,
      decisions: 0.75,
      audit: 0.5, // precision 2/4, recall 2/4
      commitment: 0.75,
    });
    expect(a.total).toBeCloseTo((0.8 + 2 / 3 + 0.875 + 0.75 + 0.5 + 0.75) / 6, 10);
    expect(a.detail).toMatchObject({ answers: 10, correct: 8, catchable: 3, caught: 2, found: 2, correctFindings: 2 });

    const b = s.teams.find((t) => t.code === 'BBB222')!;
    // Not revealed yet: no audit score; nothing rated: no commitment or probing.
    expect(b.scores).toEqual({
      accuracy: 0.8,
      qc_catch: 1,
      probing: null,
      decisions: 1,
      audit: null,
      commitment: null,
    });

    const enumA = s.individuals.find((i) => i.id === 'a2')!;
    expect(enumA.scores).toEqual({ audit: 0.5, accuracy: 0.8, probing: 0.875, commitment: 1 });
    const supA = s.individuals.find((i) => i.id === 'a1')!;
    expect(supA.scores).toEqual({ audit: 0.5, decisions: 0.75, commitment: 0.5 });
    expect(supA.total).toBeCloseTo(1.75 / 3, 10);
    expect(s.individuals.find((i) => i.id === 'a5')!.scores).toEqual({ audit: 0.5, qc_catch: 2 / 3, commitment: null });

    expect(s.partners.map((p) => p.name)).toEqual(['Mitra X', 'Mitra Y']);
    expect(s.partners.find((p) => p.name === 'Mitra X')!.people).toBe(2);

    const award = (k: string) => s.awards.find((x) => x.key === k)!;
    expect(award('most_accurate').teams).toEqual(['AAA111', 'BBB222']);
    expect(award('best_qc_catch').teams).toEqual(['BBB222']);
    expect(award('best_probing').teams).toEqual(['AAA111']);
    expect(award('best_problem_solver').teams).toEqual(['BBB222']);
  });

  it('komitmen: satu sampai tiga kalimat', () => {
    expect(sentenceCount('Saya akan membaca pertanyaan apa adanya.')).toBe(1);
    expect(sentenceCount('Satu. Dua! Tiga? Empat.')).toBe(4);
    expect(sentenceCount('   ')).toBe(0);
    expect(sentenceCount('Harga Rp14.500 per kg dicek ulang')).toBe(1);
  });
});

/** Two interviews through every handoff; QC flags the records changed at data entry -> QC. */
async function chainWithFlags(team: string) {
  await setPhase('interview');
  const ivs = [await submittedInterview(team, 2, 'r1'), await submittedInterview(team, 3, 'r2')];
  for (const iv of ivs) await api(`/interviews/${iv.id}/handoff`, { token: iv.token, body: { checked: true } });
  await setPhase('qc');
  const de = await joinAs(team, 4);
  for (const iv of ivs) await api(`/interviews/${iv.id}/handoff`, { token: de, body: { checked: true } });
  const { results } = await env.DB.prepare(
    "SELECT target FROM injection_rules WHERE team_id = ? AND trigger = 'data_entry_to_qc' AND status = 'fired'",
  )
    .bind(teamId(team))
    .all<{ target: string }>();
  const flagged = new Set(results.flatMap((r) => JSON.parse(r.target).record_ids as string[]));
  const qc = await joinAs(team, 5);
  for (const iv of ivs) {
    const rev = (await api(`/interviews/${iv.id}/review`, { token: qc })).json;
    for (const r of rev.records)
      await api(`/records/${r.id}/review`, {
        token: qc,
        body: { action: flagged.has(r.id) ? 'flag' : 'verify', note: 'cek' },
      });
    await api(`/interviews/${iv.id}/handoff`, { token: qc, body: { checked: true } });
  }
  return { ids: ivs.map((i) => i.id), flagged };
}

describe('audit tim', () => {
  it('terkunci sebelum fase audit; staf boleh melihat', async () => {
    await setPhase('qc');
    const token = await joinAs(TEAM_A, 1);
    expect((await api('/audit', { token })).status).toBe(409);
    expect((await api(`/audit?code=${TEAM_A}`, { token: await staff('facilitator') })).status).toBe(200);
  });

  it('sebelum Ungkap: linimasa tanpa penanda injeksi dan tanpa hasil pengungkapan', async () => {
    await chainWithFlags(TEAM_A);
    await setPhase('audit');
    const res = await api('/audit', { token: await joinAs(TEAM_A, 2) });
    expect(res.status).toBe(200);
    expect(res.json.revealed).toBe(false);
    expect(res.json.reveal).toBeNull();
    expect(res.text).not.toMatch(/is_?injected|"injected"|"system"|unit_swap|value_swap|drop_value|outlier|caught/i);
    expect(res.json.interviews).toHaveLength(2);
    const versions = res.json.interviews[0].records[0].versions;
    expect(versions.map((v: { changeType: string }) => v.changeType)).toEqual([
      'entry',
      'handoff',
      'handoff',
      'handoff',
    ]);
    expect(versions.every((v: { actorName: string | null }) => v.actorName)).toBe(true);
  });

  it('temuan: tambah, hapus, hanya record tim sendiri, dikirim supervisor lalu terkunci', async () => {
    await setPhase('interview');
    const a = await submittedInterview(TEAM_A, 2, 'r1');
    const b = await submittedInterview(TEAM_B, 2, 'r1');
    await setPhase('audit');
    const recA = (await api('/audit', { token: a.token })).json.interviews[0].records[0].id;
    const recB = (await api('/audit', { token: b.token })).json.interviews[0].records[0].id;
    const enumA = await joinAs(TEAM_A, 2);
    const body = {
      recordId: recA,
      stage: 'input',
      errorType: 'unit',
      cause: 'Satuan tidak dicek',
      prevention: 'Cek satuan',
    };
    expect((await api('/audit/findings', { token: enumA, body: { ...body, recordId: recB } })).status).toBe(400);
    expect((await api('/audit/findings', { token: enumA, body: { ...body, cause: '' } })).status).toBe(400);
    expect((await api('/audit/findings', { token: enumA, body: { ...body, stage: 'x' } })).status).toBe(400);
    const f1 = await api('/audit/findings', { token: enumA, body });
    expect(f1.status).toBe(200);
    const f2 = await api('/audit/findings', { token: enumA, body: { ...body, errorType: 'outlier' } });
    expect((await api(`/audit/findings/${f2.json.id}`, { token: enumA, method: 'DELETE' })).status).toBe(200);
    // Another team cannot delete it.
    expect(
      (await api(`/audit/findings/${f1.json.id}`, { token: await joinAs(TEAM_B, 1), method: 'DELETE' })).status,
    ).toBe(404);
    expect((await api('/audit/findings/submit', { token: enumA, method: 'POST' })).status).toBe(403);
    const sup = await joinAs(TEAM_A, 1);
    expect((await api('/audit/findings/submit', { token: sup, method: 'POST' })).status).toBe(200);
    expect((await api('/audit/findings', { token: enumA, body })).status).toBe(409);
    const view = (await api('/audit', { token: sup })).json;
    expect(view.findings).toHaveLength(1);
    expect(view.findingsSubmittedAt).toBeTruthy();
    expect((await api('/audit', { token: b.token })).json.findings).toHaveLength(0);
    expect((await api('/audit/findings', { token: await staff('facilitator'), body })).status).toBe(403);
  });

  it('setelah Ungkap: kesalahan dicocokkan dengan temuan, QC catch dihitung', async () => {
    const { flagged } = await chainWithFlags(TEAM_A);
    await setPhase('audit');
    const enumA = await joinAs(TEAM_A, 2);
    const anyFlagged = [...flagged][0];
    await api('/audit/findings', {
      token: enumA,
      body: { recordId: anyFlagged, stage: 'input', errorType: 'other', cause: 'Berubah saat serah terima' },
    });
    const fac = await staff('facilitator');
    await api(`/facilitator/teams/${TEAM_A}/reveal`, { token: fac, method: 'POST' });
    const res = (await api('/audit', { token: enumA })).json;
    expect(res.revealed).toBe(true);
    expect(res.findingsSubmittedAt).toBeTruthy();
    expect(res.reveal.injections).toHaveLength(4);
    expect(res.reveal.precision).toBe(1);
    expect(res.reveal.recall).toBe(0.25);
    const byTrigger = (t: string) =>
      res.reveal.injections.filter((i: { trigger: string }) => i.trigger === t) as { caught: boolean | null }[];
    expect(byTrigger('data_entry_to_qc').every((i) => i.caught === true)).toBe(true);
    expect(byTrigger('enumerator_to_data_entry').every((i) => i.caught === false)).toBe(true);
    expect(byTrigger('qc_to_supervisor').every((i) => i.caught === null)).toBe(true);
    expect(res.reveal).toMatchObject({ caught: 2, catchable: 3 });
    // Team B still sees nothing of team A.
    expect((await api(`/audit?code=${TEAM_A}`, { token: await joinAs(TEAM_B, 1) })).json.interviews).toHaveLength(0);
  });
});

describe('komitmen', () => {
  it('per peran, satu sampai tiga kalimat, dinilai fasilitator', async () => {
    await setPhase('audit');
    const enumA = await joinAs(TEAM_A, 2);
    const put = (token: string, text: string) => api('/audit/commitments', { token, method: 'PUT', body: { text } });
    expect((await put(enumA, '')).status).toBe(400);
    expect((await put(enumA, 'Satu. Dua. Tiga. Empat.')).status).toBe(400);
    expect((await put(enumA, 'Saya membaca pertanyaan apa adanya.')).status).toBe(200);
    // The second enumerator edits the same role commitment.
    expect((await put(await joinAs(TEAM_A, 3), 'Saya mengecek satuan. Saya mengecek periode.')).status).toBe(200);
    const list = (await api('/audit', { token: enumA })).json.commitments;
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ role: 'enumerator', text: 'Saya mengecek satuan. Saya mengecek periode.' });
    expect(
      (await api(`/facilitator/commitments/${list[0].id}/rating`, { token: enumA, method: 'PUT', body: { rating: 4 } }))
        .status,
    ).toBe(403);
    const fac = await staff('facilitator');
    expect(
      (await api(`/facilitator/commitments/${list[0].id}/rating`, { token: fac, method: 'PUT', body: { rating: 5 } }))
        .status,
    ).toBe(400);
    expect(
      (await api(`/facilitator/commitments/${list[0].id}/rating`, { token: fac, method: 'PUT', body: { rating: 3 } }))
        .status,
    ).toBe(200);
    expect((await api('/audit', { token: enumA })).json.commitments[0].rating).toBe(3);
    await setPhase('closed');
    expect((await put(enumA, 'Terlambat.')).status).toBe(409);
  });
});

describe('dasbor skor', () => {
  it('hanya fasilitator', async () => {
    expect((await api('/facilitator/scores', { token: await joinAs(TEAM_A, 1) })).status).toBe(403);
    const res = await api('/facilitator/scores', { token: await staff('facilitator') });
    expect(res.status).toBe(200);
    expect(res.json.teams).toHaveLength(14);
    expect(res.json.awards).toHaveLength(4);
  });

  it('akurasi dihitung dari kunci jawaban persona pada data akhir', async () => {
    await setPhase('interview');
    const iv = await submittedInterview(TEAM_A, 2, 'r1');
    const persona = await env.DB.prepare(
      'SELECT p.answer_key, p.instrument_id FROM interviews i JOIN personas p ON p.id = i.persona_id WHERE i.id = ?',
    )
      .bind(iv.id)
      .first<{ answer_key: string; instrument_id: string }>();
    const key = JSON.parse(persona!.answer_key) as Record<string, Record<string, unknown>>;
    const { results: recs } = await env.DB.prepare(
      `SELECT r.current_version_id AS v, q.key, q.answer_type FROM records r JOIN questions q ON q.id = r.question_id WHERE r.interview_id = ?`,
    )
      .bind(iv.id)
      .all<{ v: string; key: string; answer_type: string }>();
    // Make the final data equal to the answer key, then break one price by changing its unit.
    const keyed = recs.filter((r) => key[r.key] && r.answer_type !== 'text');
    for (const r of keyed)
      await env.DB.prepare('UPDATE record_versions SET value = ? WHERE id = ?')
        .bind(JSON.stringify({ ...key[r.key], period: undefined }), r.v)
        .run();
    const total = Object.values(key).filter((k) => !('text' in k)).length;
    const fac = await staff('facilitator');
    const score = async () =>
      (await api('/facilitator/scores', { token: fac })).json.teams.find((t: { code: string }) => t.code === TEAM_A);
    expect((await score()).detail).toMatchObject({ answers: total, correct: keyed.length });
    const priceRec = keyed.find((r) => r.answer_type === 'price' && key[r.key].amount != null)!;
    await env.DB.prepare('UPDATE record_versions SET value = ? WHERE id = ?')
      .bind(JSON.stringify({ ...key[priceRec.key], unit: 'ons' }), priceRec.v)
      .run();
    const after = await score();
    expect(after.detail.correct).toBe(keyed.length - 1);
    expect(after.scores.accuracy).toBeCloseTo((keyed.length - 1) / total, 10);
  });

  it('QC catch dan penilaian keputusan masuk ke skor tim', async () => {
    const { flagged } = await chainWithFlags(TEAM_A);
    expect(flagged.size).toBeGreaterThan(0);
    const fac = await staff('facilitator');
    const res = await api('/facilitator/scores', { token: fac });
    const a = res.json.teams.find((t: { code: string }) => t.code === TEAM_A);
    expect(a.detail).toMatchObject({ injections: 4, catchable: 3, caught: 2 });
    expect(a.scores.qc_catch).toBeCloseTo(2 / 3, 10);
    expect(a.scores.audit).toBeNull();
    const b = res.json.teams.find((t: { code: string }) => t.code === TEAM_B);
    expect(b.scores.qc_catch).toBeNull();
  });
});
