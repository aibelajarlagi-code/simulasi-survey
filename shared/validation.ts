// Mesin validasi jawaban (dipakai di perangkat untuk peringatan langsung dan di server untuk menolak
// pengiriman yang belum lengkap). Hanya mengembalikan kode dan angka; teks ada di src/i18n/id.ts.
//
// Aturan: SPEC 5.3 (ambang harga dari pengaturan event + tiga konfirmasi, kosong bukan nol, alasan wajib
// SPH, "sama dengan periode kapan"), ambang TOR per pertanyaan (mis. SHPR naik >12% / turun >1%),
// konsistensi panel, jumlah persen 100%, serta pola dari mockup (volatilitas, salah nol, median responden lain).

export type AnswerType = 'price' | 'number' | 'percent' | 'choice' | 'scale5' | 'multi_choice' | 'text';

export interface Validation {
  warn?: number;
  alert?: number;
  up?: number;
  down?: number;
  warnPP?: number;
  /** Step answers are rounded to; below 1 means the question takes decimals. */
  round?: number;
  min?: number;
  max?: number;
  sticky?: boolean;
  ordinal?: boolean;
  score?: number[] | null;
  realizes?: string;
  na?: string;
  required?: boolean;
  /**
   * Ask the three confirmations (discount, bonus, same size/spec) when the value moves beyond the threshold.
   * Set for property prices (SHPR, PPKom), where discounts, bonuses, and unit specs change the price;
   * not for market commodity prices.
   */
  confirm?: boolean;
  /**
   * SK (permintaan klien 6 Nov): the question compares with "3/6 bulan yang lalu/akan datang". The enumerator picks
   * the month they named to the respondent; `refMonth` is the right one, checked only on the QC and supervisor side.
   */
  askMonth?: boolean;
  /** Expected reference period when it differs from the survey's (SPE: the November estimate in an October survey). */
  period?: string;
  refMonth?: string;
  /** Every question must be answered: no "Responden tidak tahu" (SK, permintaan klien 6 Nov). */
  noNa?: boolean;
}

export interface Question {
  key: string;
  label: string;
  answerType: AnswerType;
  unitOptions: string[];
  unitRule: { std?: string; convert?: Record<string, number> };
  options: string[];
  percentGroup: string | null;
  blankAllowed: boolean;
  validation: Validation;
  /** Skip logic (SPEC 4 questions.skip_logic): asked only when the condition holds. */
  showIf?: ShowIf | null;
}

/** Shown when any listed earlier question has one of the listed choices (and is itself shown). For a multiple-choice
 * question, any ticked option in the list counts. */
export interface ShowIf {
  any: { q: string; in: number[] }[];
}

/** Whether a question is asked, given the answers so far. Hidden questions are not required or checked. */
export function isShown(questions: Question[], key: string, answers: Answers, seen = new Set<string>()): boolean {
  const q = questions.find((x) => x.key === key);
  if (!q?.showIf?.any?.length) return true;
  if (seen.has(key)) return false;
  seen.add(key);
  return q.showIf.any.some((c) => {
    const a = answers[c.q];
    const picked = a?.choices ?? (a?.choice != null ? [a.choice] : []);
    return picked.some((v) => c.in.includes(v)) && isShown(questions, c.q, answers, seen);
  });
}

export const visibleQuestions = <T extends Question>(questions: T[], answers: Answers): T[] =>
  questions.filter((q) => isShown(questions, q.key, answers));

/** Stored as record_versions.value (SPEC 4: amount, unit, period, discount_included, bonus_included, same_size, ...). */
export interface Answer {
  amount?: number | null;
  /** What the person typed when it could not be read as a number. */
  raw?: string;
  unit?: string;
  period?: string;
  /** Month named as the comparison point ("Mei 2026"), for questions with `validation.askMonth`. */
  month?: string;
  na?: boolean;
  /** Left blank or unreadable (kept for answers recorded on paper). */
  blank?: boolean;
  choice?: number | null;
  /** Ticked options of a multiple-choice question ("jawaban boleh lebih dari 1"), in option order. */
  choices?: number[];
  /** Free text; for choice questions, what the respondent named under "Lainnya, sebutkan". */
  text?: string;
  discount_included?: boolean | null;
  bonus_included?: boolean | null;
  same_size?: boolean | null;
  reason?: string;
  same_as?: string;
  note?: string;
  confirmed_anomaly?: boolean;
}

export type Answers = Record<string, Answer | undefined>;

export type Level = 'error' | 'alert' | 'warn' | 'info' | 'missing';

export interface Issue {
  level: Level;
  code:
    | 'missing'
    | 'na_prev'
    | 'nan'
    | 'zero'
    | 'period'
    | 'tenx'
    | 'range'
    | 'change'
    | 'change_pp'
    | 'tor'
    | 'sticky'
    | 'any'
    | 'same'
    | 'peer'
    | 'peer_ok'
    | 'jump'
    | 'expect'
    | 'sum'
    | 'month'
    | 'month_wrong'
    | 'no_na';
  /** Cannot be explained away; the answer must be corrected. */
  block?: boolean;
  params?: Record<string, number | string>;
}

export interface Context {
  questions: Question[];
  currentPeriod: string;
  /** Instrument is a panel (same respondent each period); SK is not. */
  panel: boolean;
  /** SPH: every price change needs a reason. */
  reasonAnyChange: boolean;
  /** events.settings.price_anomaly_threshold (SPEC 5.3), default 0.2. */
  priceThreshold: number;
  groups: { id: string; label: string }[];
  /** Normalized values of this respondent in past periods, oldest first. */
  history: (key: string) => number[];
  /** Normalized current values of other respondents in the same team. */
  peers: (key: string) => number[];
}

const NUMERIC: AnswerType[] = ['price', 'number', 'percent'];
const CHOICE: AnswerType[] = ['choice', 'scale5'];

export const isNumeric = (q: Question) => NUMERIC.includes(q.answerType);
export const isChoice = (q: Question) => CHOICE.includes(q.answerType);
/** Option that asks the respondent to name it ("Lainnya, sebutkan"). */
export const isOther = (option: string | undefined) => !!option && /^lain/i.test(option.trim());

export const isRequired = (q: Question) => q.validation.required ?? q.answerType !== 'text';

export function isEmpty(q: Question, a: Answer | undefined): boolean {
  if (!a || a.blank) return true;
  if (a.na) return false;
  if (q.answerType === 'text') return !a.text?.trim();
  if (isChoice(q)) return a.choice == null;
  if (q.answerType === 'multi_choice') return !a.choices?.length;
  return a.amount == null && !a.raw?.trim();
}

/** Value in the question's base unit (e.g. per ons -> per kg); null when empty or N/A; NaN when unreadable. */
export function normalize(q: Question, a: Answer | undefined): number | null {
  if (!a || a.na || isEmpty(q, a)) return null;
  if (q.answerType === 'multi_choice') return null;
  if (isChoice(q)) return a.choice ?? null;
  if (a.amount == null) return NaN;
  const factor = q.unitRule.convert?.[a.unit ?? q.unitRule.std ?? ''] ?? 1;
  return a.amount * factor;
}

/** Reads Indonesian number input: "45.000" -> 45000, "14,5" -> 14.5, "1.234,5" -> 1234.5. */
export function parseAmount(raw: string): number | null {
  let s = raw.trim().replace(/\s|Rp/gi, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function sd(values: number[]): number {
  if (values.length < 2) return 0;
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, b) => a + (b - m) ** 2, 0) / (values.length - 1));
}

function changes(h: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < h.length; i++) if (h[i - 1]) out.push(h[i] / h[i - 1] - 1);
  return out;
}

const round = (n: number, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

function checkChoice(ctx: Context, q: Question, a: Answer): Issue[] {
  const out: Issue[] = [];
  const hist = ctx.history(q.key);
  const prev = hist.length ? hist[hist.length - 1] : null;
  const v = a.choice!;
  if (!ctx.panel) return out;
  if (q.validation.ordinal && prev != null && Math.abs(v - prev) >= 2) {
    out.push({ level: 'warn', code: 'jump', params: { from: prev, to: v } });
  }
  if (q.validation.realizes) {
    const exp = ctx.questions.find((x) => x.key === q.validation.realizes);
    const eh = exp ? ctx.history(exp.key) : [];
    const e = eh.length ? eh[eh.length - 1] : null;
    const s1 = q.validation.score?.[v];
    const s2 = e != null ? exp?.validation.score?.[e] : undefined;
    if (exp && e != null && s1 != null && s2 != null && s1 * s2 < 0) {
      out.push({ level: 'warn', code: 'expect', params: { expectedKey: exp.key, expected: e, actual: v } });
    }
  }
  return out;
}

function checkNumeric(ctx: Context, q: Question, a: Answer): Issue[] {
  const out: Issue[] = [];
  const n = normalize(q, a);
  if (n == null || Number.isNaN(n)) return [{ level: 'error', code: 'nan', block: true }];
  if (q.answerType === 'price' && n === 0) return [{ level: 'error', code: 'zero', block: true }];
  const wantPeriod = q.validation.period ?? ctx.currentPeriod;
  if (a.period && a.period !== wantPeriod) {
    out.push({ level: 'error', code: 'period', params: { got: a.period, want: wantPeriod } });
  }
  const v = q.validation;
  const hist = ctx.history(q.key);
  const prev = hist.length ? hist[hist.length - 1] : null;

  let tenx = false;
  if (prev) {
    const ratio = n / prev;
    if ((ratio >= 7 && ratio <= 13) || (ratio >= 1 / 13 && ratio <= 1 / 7)) {
      tenx = true;
      out.push({ level: 'error', code: 'tenx', params: { dir: ratio > 1 ? 'up' : 'down', prev } });
    }
  }
  if (!tenx && ((v.min != null && n < v.min) || (v.max != null && n > v.max))) {
    out.push({ level: 'error', code: 'range', params: { min: v.min ?? 0, max: v.max ?? 0 } });
  }

  let changed: Level | null = null;
  if (prev != null && !tenx) {
    if (q.answerType === 'percent') {
      const d = n - prev;
      const pp = v.warnPP ?? 10;
      if (Math.abs(d) >= pp) {
        changed = Math.abs(d) >= 2 * pp ? 'alert' : 'warn';
        out.push({
          level: changed,
          code: 'change_pp',
          params: { dir: d > 0 ? 'up' : 'down', pp: round(Math.abs(d), 1), prev },
        });
      }
    } else if (prev) {
      const c = n / prev - 1;
      const vol = sd(changes(hist));
      const base = { dir: c > 0 ? 'up' : 'down', pct: round(Math.abs(c)), prev };
      const extra: Record<string, number> = {};
      if (vol > 0 && Math.abs(c) > 2.5 * vol) extra.vol = round(vol);
      if (hist.length >= 13 && hist[hist.length - 12]) extra.yoy = round(n / hist[hist.length - 12] - 1);
      if (v.up != null || v.down != null) {
        if ((v.up != null && c > v.up) || (v.down != null && c < -v.down)) {
          changed = 'alert';
          out.push({ level: 'alert', code: 'tor', params: { ...base, ...extra, up: v.up ?? 0, down: v.down ?? 0 } });
        }
      } else {
        const thr = q.answerType === 'price' ? ctx.priceThreshold : (v.warn ?? 0.15);
        const alertAt = q.answerType === 'price' ? thr * 2 : (v.alert ?? thr * 2);
        if (Math.abs(c) >= alertAt) changed = 'alert';
        else if (Math.abs(c) >= thr) changed = 'warn';
        else if (vol > 0 && Math.abs(c) > 3 * vol && Math.abs(c) >= thr / 2) changed = 'warn';
        if (changed) out.push({ level: changed, code: 'change', params: { ...base, ...extra } });
        else if (v.sticky && c <= -0.005) {
          changed = 'warn';
          out.push({ level: 'warn', code: 'sticky', params: base });
        } else if (ctx.reasonAnyChange && Math.abs(c) >= 0.0001) {
          out.push({ level: 'warn', code: 'any', params: base });
        }
      }
      if (q.answerType === 'price' && n === prev) out.push({ level: 'info', code: 'same', params: { prev } });
    }
  }

  // Only commodity prices are comparable across respondents (same market, same item). Household shares (SK),
  // shop turnover (SPE), supply volumes, and building figures differ by respondent by nature (6 Nov).
  const peers = q.answerType === 'price' ? ctx.peers(q.key) : [];
  if (peers.length >= 2 && !tenx) {
    const med = median(peers)!;
    const pct = q.answerType === 'percent';
    const dev = pct ? n - med : med ? n / med - 1 : 0;
    const tol = pct
      ? (v.warnPP ?? 10)
      : Math.max(0.15, (q.answerType === 'price' ? ctx.priceThreshold : (v.warn ?? 0.1)) * 1.5);
    if (Math.abs(dev) >= tol) {
      out.push({
        level: 'warn',
        code: 'peer',
        params: { dev: round(Math.abs(dev)), med, n: peers.length, pp: pct ? 1 : 0 },
      });
    } else if (changed && Math.abs(dev) < tol / 2) {
      out.push({ level: 'info', code: 'peer_ok', params: { med } });
    }
  }
  return out;
}

export function checkAnswer(ctx: Context, q: Question, a: Answer | undefined): Issue[] {
  if (q.answerType === 'text') return [];
  if (q.answerType === 'multi_choice')
    return isEmpty(q, a) && isRequired(q) ? [{ level: 'missing', code: 'missing' }] : [];
  if (isEmpty(q, a)) return isRequired(q) ? [{ level: 'missing', code: 'missing' }] : [];
  if (a!.na && q.validation.noNa) return [{ level: 'error', code: 'no_na', block: true }];
  if (a!.na) {
    const h = ctx.history(q.key);
    return isNumeric(q) && h.length ? [{ level: 'info', code: 'na_prev', params: { prev: h[h.length - 1] } }] : [];
  }
  const issues = isChoice(q) ? checkChoice(ctx, q, a!) : checkNumeric(ctx, q, a!);
  if (q.validation.askMonth && !a!.month) issues.unshift({ level: 'error', code: 'month', block: true });
  return issues;
}

/** QC/supervisor only: the month the enumerator named differs from the right one (not shown to the enumerator). */
export function checkRefMonth(q: Question, a: Answer | undefined): Issue[] {
  const want = q.validation.refMonth;
  if (!want || !a?.month || a.month === want) return [];
  return [{ level: 'alert', code: 'month_wrong', params: { got: a.month, want } }];
}

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
/** Months offered in the "bulan pembanding" dropdown: many on purpose, so a wrong pick is possible. */
export const MONTH_OPTIONS: string[] = [2025, 2026, 2027].flatMap((y) => MONTH_NAMES.map((m) => `${m} ${y}`));

/** Every answer's issues, including rules across questions (shares that must total 100%). */
export function checkAll(ctx: Context, answers: Answers): Record<string, Issue[]> {
  const out: Record<string, Issue[]> = {};
  for (const q of ctx.questions)
    out[q.key] = isShown(ctx.questions, q.key, answers) ? checkAnswer(ctx, q, answers[q.key]) : [];
  for (const g of ctx.groups) {
    const qs = ctx.questions.filter((q) => q.percentGroup === g.id && isShown(ctx.questions, q.key, answers));
    const vals = qs.map((q) => normalize(q, answers[q.key]));
    if (!qs.length || vals.some((x) => x == null || Number.isNaN(x))) continue;
    const total = round(
      (vals as number[]).reduce((a, b) => a + b, 0),
      2,
    );
    if (Math.abs(total - 100) > 0.5) {
      for (const q of qs)
        out[q.key].push({ level: 'error', code: 'sum', block: true, params: { group: g.label, total } });
    }
  }
  return out;
}

export const blocking = (issues: Issue[]) => issues.some((i) => i.block);

/** Anomalies the enumerator must explain with the respondent's reason. */
export const needsReason = (issues: Issue[]) =>
  issues.some((i) => !i.block && (i.level === 'error' || i.level === 'alert' || i.level === 'warn'));

/**
 * SPEC 5.3 "pengecekan kepekaan angka": three confirmations when a value moves beyond the threshold.
 * Only for questions marked `validation.confirm` (property prices), per decision 27 Okt (NOTES.md).
 */
export const needsConfirm = (q: Question, issues: Issue[]) =>
  q.validation.confirm === true && issues.some((i) => ['change', 'tor', 'sticky'].includes(i.code));

export const needsSameAs = (issues: Issue[]) => issues.some((i) => i.code === 'same');

export interface Problems {
  missing: string[];
  blocked: string[];
  reason: string[];
  confirm: string[];
  sameAs: string[];
  evidence: boolean;
  count: number;
}

/** What still stands between this interview and submission. */
export function problems(
  ctx: Context,
  answers: Answers,
  opts: { needsEvidence: boolean; hasEvidence: boolean },
  issues = checkAll(ctx, answers),
): Problems {
  const p: Problems = { missing: [], blocked: [], reason: [], confirm: [], sameAs: [], evidence: false, count: 0 };
  for (const q of ctx.questions) {
    if (!isShown(ctx.questions, q.key, answers)) continue;
    const a = answers[q.key];
    const iss = issues[q.key];
    if (isRequired(q) && isEmpty(q, a)) p.missing.push(q.key);
    if (blocking(iss)) p.blocked.push(q.key);
    if (needsReason(iss) && !a?.reason) p.reason.push(q.key);
    if (needsConfirm(q, iss) && (a?.discount_included == null || a?.bonus_included == null || a?.same_size == null)) {
      p.confirm.push(q.key);
    }
    if (needsSameAs(iss) && !a?.same_as) p.sameAs.push(q.key);
  }
  p.evidence = opts.needsEvidence && !opts.hasEvidence;
  // Pertanyaan kosong dan anomali tanpa alasan tidak menghalangi pengiriman: hanya kesalahan yang harus diperbaiki,
  // konfirmasi, isian "sama dengan", dan bukti rekaman yang menghalangi.
  p.count = p.blocked.length + p.confirm.length + p.sameAs.length + (p.evidence ? 1 : 0);
  return p;
}
