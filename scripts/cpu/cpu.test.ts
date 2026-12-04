// Perkiraan waktu CPU per permintaan untuk paket gratis Workers (batas 10 ms CPU). Data acara penuh dibangun
// dari isi seed/: tiap peserta mengirim dua wawancara (Sesi 1 dan 2) dan tiap wawancara punya satu lembar observer.
// Skor per wawancara dan per lembar disimpan saat data masuk (migrasi 0002), jadi dasbor cukup menjumlahkan.
// Waktu di Node (V8 yang sama dengan Workers) hanya perkiraan: angka di Cloudflare tetap perlu dilihat di dasbor.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { toQuestion, type QuestionRow } from '../../shared/instrument';
import { visibleQuestions, type Answers } from '../../shared/validation';
import { csvResponse } from '../../worker/lib/csv';
import { mistakeOf } from '../../worker/lib/feedback';
import { computeScores, isCorrect, loadScoreFacts, observationShare, tally } from '../../worker/lib/scoring';

const read = (dir: string) =>
  readdirSync(dir).flatMap((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Record<string, unknown>[]);
const instruments = read('seed/instruments') as {
  survey_key: string;
  title: string;
  meta: object;
  questions: Record<string, unknown>[];
}[];
const personas = read('seed/personas') as { survey_key: string; key: string; answer_key: Answers }[];
const event = JSON.parse(readFileSync('seed/event.json', 'utf8')) as {
  event: { settings: object };
  teams: { survey_key: string }[];
};

/** A question as D1 returns it: JSON columns as strings. */
const asRow = (q: Record<string, unknown>, instrumentId: string) => ({
  ...q,
  instrument_id: instrumentId,
  unit_options: JSON.stringify(q.unit_options),
  unit_rule: JSON.stringify(q.unit_rule),
  options: JSON.stringify(q.options),
  validation: JSON.stringify(q.validation),
  skip_logic: q.skip_logic ? JSON.stringify(q.skip_logic) : null,
  prior_value: JSON.stringify(q.prior_value),
});

const SHEET = JSON.stringify(
  Object.fromEntries(
    ['sapa', 'rahasia', 'netral', 'tidak_mengarahkan', 'klarifikasi'].map((k) => [k, { v: 'ya', note: 'catatan' }]),
  ),
);

/** The rows loadScoreFacts reads, for `teams` groups of 3, each on `survey` (or the seed's own survey). */
function eventRows(teams: number, survey?: string) {
  const t: Record<string, unknown>[] = [];
  const people: Record<string, unknown>[] = [];
  const ivs: Record<string, unknown>[] = [];
  let answers = 0;
  const obs: Record<string, unknown>[] = [];
  const used = new Set<string>();
  for (let n = 0; n < teams; n++) {
    const key = survey ?? event.teams[n % event.teams.length].survey_key;
    const ins = instruments.find((i) => i.survey_key === key)!;
    used.add(key);
    t.push({ id: `t${n}`, code: `T${n}`, name: `Tim ${n + 1}`, survey: ins.title });
    const qs = ins.questions.map((q) => toQuestion(asRow(q, key) as unknown as QuestionRow));
    const ps = personas.filter((p) => p.survey_key === key);
    for (let seat = 0; seat < 3; seat++) {
      const pid = `p${n}_${seat}`;
      people.push({
        id: pid,
        team_id: `t${n}`,
        display_name: pid,
        partner_name: `Lembaga ${seat}`,
        role: 'enumerator',
      });
      for (const session of [1, 2]) {
        const persona = ps[(seat + session) % ps.length];
        const iv = `${pid}_${session}`;
        void iv;
        // Stored at submit time: the tally of this interview (recorded = key).
        const score = tally(qs, persona.answer_key, persona.answer_key, '');
        answers += score.total;
        ivs.push({
          team_id: `t${n}`,
          enumerator_id: pid,
          session,
          score_correct: score.correct,
          score_answers: score.total,
        });
        obs.push({ team_id: `t${n}`, enumerator_id: pid, session, share: observationShare(SHEET) });
      }
    }
  }
  return { rows: [t, people, ivs, obs, [{ settings: JSON.stringify(event.event.settings) }]], answers };
}

/** Enough of D1 for loadScoreFacts: one batch, answered in order. */
function fakeDb(results: Record<string, unknown>[][]) {
  const stmt = { bind: () => stmt };
  return { prepare: () => stmt, batch: async () => results.map((r) => ({ results: r })) } as unknown as D1Database;
}

/** Median wall time in ms of `fn` (after warm-up), as a stand-in for CPU time. */
async function median(fn: () => unknown | Promise<unknown>, runs = 15) {
  for (let i = 0; i < 3; i++) await fn();
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    await fn();
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)];
}

const report: string[] = [];
const note = (label: string, ms: number) => report.push(`${label}: ${ms.toFixed(2)} ms`);

describe('waktu CPU dengan data penuh', () => {
  it('dasbor skor fasilitator (/facilitator/scores)', async () => {
    for (const [label, teams, survey] of [
      ['14 kelompok seed (42 peserta)', 14, undefined],
      ['14 kelompok, semua SPE (survei terpanjang)', 14, 'spe'],
      ['30 kelompok seed (90 peserta)', 30, undefined],
    ] as const) {
      const { rows, answers } = eventRows(teams, survey);
      const ms = await median(async () => {
        const { facts, weights } = await loadScoreFacts(fakeDb(rows), 'e');
        return computeScores(facts, weights);
      });
      note(`skor, ${label}, ${answers} jawaban`, ms);
      expect(ms).toBeLessThan(5);
    }
  });

  it('umpan balik satu peserta dan panduan (survei terpanjang)', async () => {
    const ins = instruments.find((i) => i.survey_key === 'spe')!;
    const qs = ins.questions.map((q) => toQuestion(asRow(q, 'spe') as unknown as QuestionRow));
    const ps = personas.filter((p) => p.survey_key === 'spe');
    note(
      'umpan balik, 2 wawancara SPE (tanpa skor tim)',
      await median(() => {
        for (const p of ps.slice(0, 2))
          for (const q of qs) {
            const k = p.answer_key[q.key];
            if (!k) continue;
            const a = { ...k, amount: k.amount != null ? k.amount * 10 : k.amount };
            if (!isCorrect(q, k, a, '')) mistakeOf(q, k, a, null, '');
          }
      }),
    );
    const team = eventRows(1, 'spe').rows;
    note(
      'umpan balik, skor satu kelompok SPE',
      await median(async () => {
        const { facts, weights } = await loadScoreFacts(fakeDb(team), 'e');
        return computeScores(facts, weights);
      }),
    );
    note(
      'kirim wawancara: hitung skor satu wawancara SPE',
      await median(() => tally(qs, ps[0].answer_key, ps[0].answer_key, '')),
    );
    note(
      'ikuti enumerator (/guide/follow), SPE',
      await median(() =>
        visibleQuestions(
          ins.questions.map((q) => toQuestion(asRow(q, 'spe') as unknown as QuestionRow)),
          ps[0].answer_key,
        ),
      ),
    );
  });

  it('ekspor data lengkap (/facilitator/export.csv), 42 peserta', async () => {
    // One row per recorded answer: about 85 per interview, 84 interviews.
    const rows = Array.from({ length: 84 * 85 }, (_, i) => [
      'Tim 1',
      'PSR1KQ',
      'spe',
      1,
      2,
      `iv-${i % 84}`,
      'Bu Yusnita',
      'Andi A.',
      'Mitra A',
      'Harga cabai rawit merah segar',
      1,
      'entry',
      'enumerator',
      'Andi A.',
      JSON.stringify({ amount: 37000, unit: 'kg', period: 'hari ini' }),
      null,
      '2026-11-06T03:04:05.000Z',
    ]);
    const header = Array.from({ length: 17 }, (_, i) => `k${i}`);
    note('ekspor CSV 7.140 baris', await median(() => csvResponse('x.csv', header, rows)));
  });

  it('laporan', () => {
    console.log(['', 'Perkiraan waktu CPU (median):', ...report.map((r) => `  ${r}`)].join('\n'));
    expect(report.length).toBe(8);
  });
});
