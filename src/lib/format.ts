// Format angka dan jawaban untuk tampilan (Indonesia).
import type { Answer, Question } from '../../shared/validation';
import { isChoice } from '../../shared/validation';
import { id } from '../i18n/id';

export const nf = (n: number, max = 1) => n.toLocaleString('id-ID', { maximumFractionDigits: max });
export const pct = (p: number) => `${nf(Math.abs(p) * 100, 1)}%`;
export const signedPct = (p: number) => `${p >= 0 ? '+' : '−'}${pct(p)}`;

export const unitLabel = (u: string) => id.units[u] ?? u;

/** A value already in the question's base unit, e.g. "Rp45.000/kg", "1.200 kuintal", "72%". */
export function fmtBase(q: Question, n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '—';
  if (isChoice(q)) return q.options[n] ?? '—';
  const std = q.unitRule.std;
  switch (q.answerType) {
    case 'price':
      return `Rp${nf(n, 0)}${std ? (id.unitShort[std] ?? ` ${unitLabel(std)}`) : ''}`;
    case 'percent':
      return `${nf(n)}%`;
    default:
      return `${nf(n)} ${std ? unitLabel(std) : (q.unitOptions[0] ?? '')}`.trim();
  }
}

/** An answer as entered (original unit and period). */
export function fmtAnswer(q: Question, a: Answer | undefined, notAvailable: string): string {
  if (!a) return '—';
  if (a.blank) return id.interview.blankShort;
  if (a.na) return notAvailable;
  if (q.answerType === 'text') return a.text?.trim() || '—';
  if (q.answerType === 'multi_choice') {
    const v = (a.choices ?? []).map((i) => q.options[i] ?? '—').join('; ') || '—';
    return a.text?.trim() ? `${v} (${a.text.trim()})` : v;
  }
  if (isChoice(q)) {
    let v = a.choice != null ? (q.options[a.choice] ?? '—') : '—';
    if (a.text?.trim()) v = `${v} (${a.text.trim()})`;
    return a.month ? `${v} (dibanding ${a.month})` : v;
  }
  if (a.amount == null) return a.raw || '—';
  const unit = a.unit ?? q.unitRule.std ?? q.unitOptions[0] ?? '';
  const value =
    q.answerType === 'price'
      ? `Rp${nf(a.amount, 0)} ${unitLabel(unit)}`
      : q.answerType === 'percent'
        ? `${nf(a.amount)}%`
        : `${nf(a.amount)} ${unitLabel(unit)}`;
  return a.period ? `${value}, ${a.period}` : value;
}

export const time = (at: string | null | undefined) =>
  at ? new Date(at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
