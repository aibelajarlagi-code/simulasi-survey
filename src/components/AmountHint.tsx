// Keterangan di bawah kolom angka (permintaan 5 Nov): ketik angka saja, perhatikan satuan, dan lihat bagaimana
// aplikasi membaca angka itu sebelum disimpan.
import type { Question } from '../../shared/validation';
import { id } from '../i18n/id';
import { unitLabel } from '../lib/format';

/** Questions whose answers may have decimals (for example 2,5% inflation, 5,2 juta wages). */
export const allowsDecimal = (q: Pick<Question, 'validation'>) => (q.validation.round ?? 1) < 1;

export function AmountHint({
  q,
  raw,
  amount,
  unit,
}: {
  q: Pick<Question, 'answerType' | 'validation' | 'unitRule' | 'unitOptions'>;
  raw: string;
  amount: number | null | undefined;
  unit?: string;
}) {
  const decimal = allowsDecimal(q);
  const units = q.unitRule.std ? q.unitOptions : [];
  const u = q.answerType === 'percent' ? '%' : unitLabel(unit ?? q.unitRule.std ?? q.unitOptions[0] ?? '');
  const typed = raw.trim() !== '';
  const fractional = amount != null && !Number.isInteger(amount);
  const shown =
    amount == null
      ? ''
      : `${q.answerType === 'price' ? 'Rp' : ''}${amount.toLocaleString('id-ID', { maximumFractionDigits: 4 })}${
          q.answerType === 'percent' ? '%' : u ? ` ${u}` : ''
        }`;
  return (
    <div className="flex flex-col gap-0.5 text-xs">
      <span className="text-muted">
        {decimal
          ? id.interview.amountHintDecimal
          : q.answerType === 'percent'
            ? id.interview.amountHintPercent
            : id.interview.amountHintWhole}{' '}
        {u && q.answerType !== 'percent' && (units.length > 1 ? id.interview.unitPick : id.interview.unitIs(u))}
      </span>
      {typed &&
        (amount == null ? (
          <span className="font-medium text-warn-fg">{id.interview.unreadable}</span>
        ) : !decimal && fractional ? (
          <span className="font-medium text-warn-fg">{id.interview.noDecimal(shown)}</span>
        ) : (
          <span className="font-medium text-ink">{id.interview.readAs(shown)}</span>
        ))}
    </div>
  );
}
