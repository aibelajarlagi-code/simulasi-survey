// Umpan balik (Tahap 5): jenis kesalahan ("jebakan") yang terpicu pada satu jawaban yang tidak cocok dengan kunci.
// Fungsi murni agar bisa diuji tanpa database. Penilaian benar/salah tetap memakai isCorrect di scoring.ts.
import { isChoice, isEmpty, normalize, type Answer, type Question } from '../../shared/validation';
import { TOLERANCE } from './scoring';

export const MISTAKES = [
  'missing',
  'na_filled',
  'na_missed',
  'choice',
  'period',
  'stale',
  'unit',
  'digits',
  'value',
] as const;
export type Mistake = (typeof MISTAKES)[number];

const near = (x: number, y: number) => Math.abs(x - y) <= Math.abs(y) * TOLERANCE + 1e-9;

/**
 * Why a recorded answer differs from the key. Call only for answers that isCorrect judged wrong.
 * `prior` is the persona's value last period (base unit), when there is one.
 */
export function mistakeOf(
  q: Question,
  key: Answer,
  a: Answer | undefined,
  prior: number | null,
  currentPeriod: string,
): Mistake {
  const empty = !a || isEmpty(q, a);
  if (key.na) return 'na_filled';
  if (!a || (empty && !a.na)) return 'missing';
  if (a.na) return 'na_missed';
  if (isChoice(q) || q.answerType === 'multi_choice') return 'choice';
  if (a.period && a.period !== (q.validation.period ?? currentPeriod) && a.period !== key.period) return 'period';
  const n = normalize(q, a);
  const k = normalize(q, key);
  if (n == null || k == null || Number.isNaN(n) || Number.isNaN(k)) return 'value';
  // Last period's figure written down instead of today's answer: the classic leading-question trap.
  if (prior != null && near(n, prior) && !near(k, prior)) return 'stale';
  // The respondent's number with another unit (e.g. per ons instead of per kg).
  if (a.amount != null && key.amount != null && near(a.amount, key.amount) && a.unit !== key.unit) return 'unit';
  // A zero too many or too few.
  for (const f of [10, 100, 1000]) if (near(n, k * f) || near(n * f, k)) return 'digits';
  return 'value';
}
