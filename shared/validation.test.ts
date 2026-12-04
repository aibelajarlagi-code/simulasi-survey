// Mesin validasi diuji dengan konten seed yang sebenarnya.
import { describe, expect, it } from 'vitest';
import pasar from '../seed/instruments/pasar_harga.json';
import properti from '../seed/instruments/properti.json';
import usaha from '../seed/instruments/usaha_konsumen.json';
import { buildContext, toQuestion, type InstrumentMeta, type QuestionRow } from './instrument';
import {
  checkAll,
  checkRefMonth,
  MONTH_OPTIONS,
  needsConfirm,
  needsReason,
  needsSameAs,
  normalize,
  parseAmount,
  problems,
  visibleQuestions,
  type Answers,
  type Issue,
} from './validation';

type Seed = {
  survey_key: string;
  meta: InstrumentMeta;
  questions: (QuestionRow & { prior_value: Record<string, number[]>; text_verbatim: string })[];
};
const ALL = [...pasar, ...usaha, ...properti] as unknown as Seed[];

function setup(survey: string, persona = 'r1', peers: Record<string, number[]> = {}) {
  const ins = ALL.find((i) => i.survey_key === survey)!;
  const questions = ins.questions.map(toQuestion);
  // Personas only sell (or own) some rows; for engine tests a row the persona lacks borrows another persona's
  // history, so every row can be checked against a previous value.
  const history = Object.fromEntries(
    ins.questions.map((q) => [
      q.key,
      q.prior_value[persona] ?? Object.values(q.prior_value).find((h) => h.length) ?? [],
    ]),
  );
  const ctx = buildContext({ questions, meta: ins.meta, history, peers });
  const q = (key: string) => questions.find((x) => x.key === key)!;
  const prior = (key: string) => history[key][history[key].length - 1];
  return { ctx, q, prior };
}

const TRAD = 'r4';
/** A price about 22% above last period: past the event threshold (20%), as a rounded market price. */
const jump = (p: number) => Math.round((p * 1.22) / 500) * 500;

const codes = (issues: Issue[]) => issues.map((i) => i.code);

describe('parseAmount', () => {
  it('membaca angka gaya Indonesia', () => {
    expect(parseAmount('45.000')).toBe(45000);
    expect(parseAmount('1.250.000')).toBe(1250000);
    expect(parseAmount('14,5')).toBe(14.5);
    expect(parseAmount('1.234,5')).toBe(1234.5);
    expect(parseAmount('Rp 38000')).toBe(38000);
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('empat puluh')).toBeNull();
  });
});

describe('harga (PIHPS Tradisional)', () => {
  it('lonjakan di luar pola fluktuasi wajib alasan, tanpa tiga konfirmasi (khusus properti)', () => {
    const { ctx, q, prior } = setup('pihps-trad', TRAD);
    const issues = checkAll(ctx, {
      cabai_rawit: { amount: jump(prior('cabai_rawit')), unit: 'kg', period: 'hari ini' },
    }).cabai_rawit;
    expect(codes(issues)).toContain('change');
    expect(needsReason(issues)).toBe(true);
    expect(needsConfirm(q('cabai_rawit'), issues)).toBe(false);
  });

  it('kenaikan kecil yang wajar tidak memicu peringatan', () => {
    const { ctx, prior } = setup('pihps-trad', TRAD);
    const issues = checkAll(ctx, { gula: { amount: prior('gula') + 100, unit: 'kg', period: 'hari ini' } }).gula;
    expect(issues).toEqual([]);
  });

  it('ambang mengikuti pengaturan event (SPEC 5.3)', () => {
    const { ctx, prior } = setup('pihps-trad', TRAD);
    const answer: Answers = { bawang_putih: { amount: prior('bawang_putih') * 1.25, unit: 'kg', period: 'hari ini' } };
    const level = (thr: number) =>
      checkAll({ ...ctx, priceThreshold: thr }, answer).bawang_putih.find((i) => i.code === 'change')?.level;
    expect(level(0.2)).toBe('warn');
    expect(level(0.1)).toBe('alert');
  });

  it('harga per ons dikonversi ke per kg', () => {
    const { q } = setup('pihps-trad', TRAD);
    expect(normalize(q('cabai_rawit'), { amount: 4500, unit: 'ons' })).toBe(45000);
  });

  it('kosong bukan nol: harga 0 ditolak, "tidak tersedia" diterima', () => {
    const { ctx } = setup('pihps-trad', TRAD);
    const res = checkAll(ctx, { telur: { amount: 0, unit: 'kg' }, gula: { na: true } });
    expect(res.telur).toEqual([{ level: 'error', code: 'zero', block: true }]);
    expect(codes(res.gula)).toEqual(['na_prev']);
  });

  it('nilai sekitar 10x periode lalu ditandai kemungkinan salah nol', () => {
    const { ctx, prior } = setup('pihps-trad', TRAD);
    const res = checkAll(ctx, { daging_ayam: { amount: prior('daging_ayam') * 10, unit: 'kg', period: 'hari ini' } });
    expect(codes(res.daging_ayam)).toEqual(['tenx']);
  });

  it('periode referensi yang bukan "hari ini" ditandai', () => {
    const { ctx, prior } = setup('pihps-trad', TRAD);
    const res = checkAll(ctx, { gula: { amount: prior('gula'), unit: 'kg', period: 'kemarin' } });
    expect(codes(res.gula)).toContain('period');
  });

  it('harga sama persis dengan periode lalu wajib diisi "sama dengan periode kapan"', () => {
    const { ctx, prior } = setup('pihps-trad', TRAD);
    const res = checkAll(ctx, { gula: { amount: prior('gula'), unit: 'kg', period: 'hari ini' } });
    expect(needsSameAs(res.gula)).toBe(true);
    expect(needsReason(res.gula)).toBe(false);
  });

  it('jawaban yang tidak bisa dibaca sebagai angka harus diperbaiki', () => {
    const { ctx } = setup('pihps-trad', TRAD);
    expect(checkAll(ctx, { gula: { amount: null, raw: 'abc' } }).gula[0]).toMatchObject({ code: 'nan', block: true });
  });

  it('berbeda jauh dari median responden lain ditandai', () => {
    const p = setup('pihps-trad', TRAD).prior('telur');
    const { ctx, prior } = setup('pihps-trad', TRAD, { telur: [p * 0.98, p, p * 1.02] });
    const res = checkAll(ctx, { telur: { amount: prior('telur') * 1.45, unit: 'kg', period: 'hari ini' } });
    expect(codes(res.telur)).toContain('peer');
  });
});

describe('aturan khusus survei', () => {
  it('SPH: setiap perubahan harga wajib alasan, tanpa tiga konfirmasi bila di bawah ambang', () => {
    const { ctx, q, prior } = setup('sph', 'r2');
    // Rows are asked only for the commodity groups the trader sells (komoditas 30 = gula pasir).
    const res = checkAll(ctx, {
      komoditas: { choices: [30] },
      gula: { amount: prior('gula') + 100, unit: 'kg', period: 'minggu ini' },
    }).gula;
    expect(codes(res)).toEqual(['any']);
    expect(needsReason(res)).toBe(true);
    expect(needsConfirm(q('gula'), res)).toBe(false);
  });

  it('SHPR Primer: ambang TOR naik >12% atau turun >1% qtq', () => {
    const { ctx, prior } = setup('shpr-primer');
    const p = prior('t1_tunai_harga');
    const at = (x: number) =>
      codes(checkAll(ctx, { t1_tunai_harga: { amount: x, period: 'triwulan ini' } }).t1_tunai_harga);
    expect(at(p * 0.98)).toContain('tor');
    expect(at(p * 1.05)).not.toContain('tor');
    expect(at(p * 1.15)).toContain('tor');
  });

  it('properti: harga di luar ambang wajib tiga konfirmasi (diskon, bonus, spesifikasi)', () => {
    for (const [survey, key] of [
      ['shpr-primer', 't1_kpr_harga'],
      ['ppkom-perkantoran', 'c_1_now_harga'],
      ['ppkom-hotel', 'c_0_now_harga'],
    ] as const) {
      const { ctx, q, prior } = setup(survey);
      // PPKom tables are asked only for the rows (floors, room types) the property has.
      const rows = { baris: { choices: [0, 1] } };
      const issues = checkAll(ctx, { ...rows, [key]: { amount: prior(key) * 1.2, period: ctx.currentPeriod } })[key];
      expect(needsConfirm(q(key), issues), survey).toBe(true);
      const calm = checkAll(ctx, { ...rows, [key]: { amount: prior(key), period: ctx.currentPeriod } })[key];
      expect(needsConfirm(q(key), calm), survey).toBe(false);
    }
    // Other property numbers (units sold) are not prices: no confirmations.
    const { ctx, q, prior } = setup('shpr-primer');
    const sold = checkAll(ctx, {
      t1_kpr_unit: { amount: prior('t1_kpr_unit') * 3, period: ctx.currentPeriod },
    }).t1_kpr_unit;
    expect(needsConfirm(q('t1_kpr_unit'), sold)).toBe(false);
  });

  it('SK: proporsi wajib berjumlah 100%, dan bukan survei panel', () => {
    const { ctx } = setup('sk');
    const res = checkAll(ctx, {
      prop_konsumsi: { amount: 70 },
      prop_cicilan: { amount: 15 },
      prop_tabungan: { amount: 20 },
      kegiatan_usaha: { choice: 4, month: 'Mei 2027' },
    });
    for (const k of ['prop_konsumsi', 'prop_cicilan', 'prop_tabungan'])
      expect(res[k].some((i) => i.code === 'sum' && i.block)).toBe(true);
    expect(codes(res.kegiatan_usaha)).toEqual([]);
    const ok = checkAll(ctx, {
      prop_konsumsi: { amount: 65 },
      prop_cicilan: { amount: 15 },
      prop_tabungan: { amount: 20 },
    });
    expect(ok.prop_konsumsi.some((i) => i.code === 'sum')).toBe(false);
  });

  it('SK: bulan pembanding wajib dipilih, kelirunya hanya terlihat QC, dan tidak ada "tidak tahu"', () => {
    const { ctx } = setup('sk');
    const q = ctx.questions.find((x) => x.key === 'penghasilan')!;
    const res = checkAll(ctx, { penghasilan: { choice: 1 }, prop_konsumsi: { na: true } });
    expect(res.penghasilan.some((i) => i.code === 'month' && i.block)).toBe(true);
    expect(res.prop_konsumsi.some((i) => i.code === 'no_na' && i.block)).toBe(true);
    expect(codes(checkAll(ctx, { penghasilan: { choice: 1, month: 'Juli 2026' } }).penghasilan)).toEqual([]);
    expect(checkRefMonth(q, { choice: 1, month: 'Juli 2026' })).toEqual([
      { level: 'alert', code: 'month_wrong', params: { got: 'Juli 2026', want: 'Juni 2026' } },
    ]);
    expect(checkRefMonth(q, { choice: 1, month: 'Juni 2026' })).toEqual([]);
    expect(MONTH_OPTIONS.length).toBeGreaterThanOrEqual(24);
  });

  it('SPE (lag): realisasi November, perkiraan Desember, dan bulan pembanding ekspektasi', () => {
    const { ctx } = setup('spe');
    const per = (k: string, period: string) =>
      checkAll(ctx, { [k]: { amount: 5000, unit: 'Rp juta', period } })[k].filter((i) => i.code === 'period');
    expect(per('omzet_jan', 'November 2026')).toEqual([]);
    expect(per('omzet_feb', 'Desember 2026')).toEqual([]);
    expect(per('omzet_feb', 'November 2026')[0].params).toEqual({ got: 'November 2026', want: 'Desember 2026' });
    // The 2026 questionnaire names the comparison months in the question itself.
    const spe = ALL.find((i) => i.survey_key === 'spe')!;
    expect(spe.questions.find((x) => x.key === 'eksp_harga_12')!.text_verbatim).toContain('November 2027');
  });

  it('perbandingan antarresponden hanya untuk harga barang, dan rentang pasokan memuat angka kartu', () => {
    const sk = setup('sk', 'r1', { prop_konsumsi: [60, 60, 55] });
    expect(codes(checkAll(sk.ctx, { prop_konsumsi: { amount: 80 } }).prop_konsumsi)).not.toContain('peer');
    const pas = setup('pihps-pasokan', 'r1');
    for (const [k, amount] of [
      ['pasokan_bawang_putih', 25],
      ['pasokan_cabai_merah', 22],
      ['pasokan_cabai_rawit_hijau', 12],
    ] as const)
      expect(codes(checkAll(pas.ctx, { [k]: { amount, unit: 'kuintalq', period: 'minggu ini' } })[k])).not.toContain(
        'range',
      );
  });

  it('SPE: pertanyaan lanjutan (skip logic) hanya muncul pada jalur jawabannya', () => {
    const { ctx } = setup('spe');
    const path = (answers: Answers) =>
      visibleQuestions(ctx.questions, answers)
        .map((q) => q.key)
        .filter((k) => k.startsWith('eksp_jual_3'));
    expect(path({})).toEqual(['eksp_jual_3']);
    expect(path({ eksp_jual_3: { choice: 0 } })).toEqual(['eksp_jual_3', 'eksp_jual_3_pct', 'eksp_jual_3_naik']);
    expect(path({ eksp_jual_3: { choice: 1 } })).toEqual(['eksp_jual_3', 'eksp_jual_3_tetap']);
    expect(path({ eksp_jual_3: { choice: 1 }, eksp_jual_3_tetap: { choice: 2 } })).toEqual([
      'eksp_jual_3',
      'eksp_jual_3_tetap',
      'eksp_jual_3_pct',
      'eksp_jual_3_turun',
    ]);
    // An answer left on a branch that is no longer taken does not open its follow-ups.
    expect(path({ eksp_jual_3: { choice: 0 }, eksp_jual_3_tetap: { choice: 2 } })).toEqual([
      'eksp_jual_3',
      'eksp_jual_3_pct',
      'eksp_jual_3_naik',
    ]);
  });

  it('SKDU: pertanyaan tersembunyi tidak wajib dan tidak diperiksa', () => {
    const { ctx } = setup('skdu-industri');
    const opts = { needsEvidence: false, hasEvidence: false };
    expect(problems(ctx, { rencana_naik: { choice: 0 } }, opts).missing).not.toContain('rencana_naik_pct');
    expect(problems(ctx, { rencana_naik: { choice: 1 } }, opts).missing).toContain('rencana_naik_pct');
    expect(checkAll(ctx, { rencana_naik: { choice: 0 }, rencana_naik_pct: { amount: 900 } }).rencana_naik_pct).toEqual(
      [],
    );
  });

  it('PIHPS Pasokan: ton dikonversi ke kuintal', () => {
    const { q } = setup('pihps-pasokan');
    expect(normalize(q('pasokan_bawang'), { amount: 20, unit: 'tonq' })).toBe(200);
  });
});

describe('problems', () => {
  it('menghitung yang belum lengkap, termasuk bukti rekaman untuk telepon/online', () => {
    const { ctx } = setup('pihps-trad', TRAD);
    const { prior } = setup('pihps-trad', TRAD);
    const p = problems(
      ctx,
      { cabai_rawit: { amount: jump(prior('cabai_rawit')), unit: 'kg', period: 'hari ini' } },
      { needsEvidence: true, hasEvidence: false },
    );
    expect(p.missing).toHaveLength(ctx.questions.length - 1);
    expect(p.missing).toContain('nama_pasar');
    expect(p.reason).toEqual(['cabai_rawit']);
    expect(p.confirm).toEqual([]);
    expect(p.evidence).toBe(true);
  });

  it('nol masalah setelah alasan, konfirmasi, dan semua jawaban terisi', () => {
    const { ctx, prior } = setup('pihps-trad', TRAD);
    const answers: Answers = {};
    for (const q of ctx.questions) {
      if (q.answerType === 'text') {
        answers[q.key] = { text: 'Pasar Cik Puan' };
        continue;
      }
      answers[q.key] = {
        amount: prior(q.key) + (q.key === 'gula' ? 100 : 0),
        unit: q.unitRule.std,
        period: 'hari ini',
        same_as: 'kemarin',
      };
    }
    answers.cabai_rawit = {
      amount: jump(prior('cabai_rawit')),
      unit: 'kg',
      period: 'hari ini',
      reason: 'Pasokan berkurang',
      discount_included: false,
      bonus_included: false,
      same_size: true,
    };
    expect(problems(ctx, answers, { needsEvidence: false, hasEvidence: false }).count).toBe(0);
  });
});
