// Bagian layar wawancara: kartu pertanyaan, umpan balik anomali, laci probing, foto bukti.
import { useEffect, useState } from 'react';
import {
  blocking,
  isChoice,
  isOther,
  isEmpty,
  isNumeric,
  median,
  needsConfirm,
  needsReason,
  needsSameAs,
  normalize,
  parseAmount,
  type Answer,
  type Issue,
  MONTH_OPTIONS,
} from '../../shared/validation';
import { id } from '../i18n/id';
import { api, getToken } from '../lib/api';
import { fmtBase, unitLabel } from '../lib/format';
import { issueProbes, issueText, type InterviewQuestion, type InterviewResponse } from '../lib/interview';
import { compressPhoto } from '../lib/photo';
import { AmountHint } from './AmountHint';
import { Pill } from './ui';

const inputCls =
  'w-full rounded-lg border border-[#b9c4da] bg-white px-3 text-ink outline-none focus:ring-2 focus:ring-primary disabled:bg-[#f4f6fa] disabled:text-muted';

export function Sparkline({ values, current }: { values: number[]; current: number | null }) {
  const all = [...values, ...(current != null ? [current] : [])].filter((v) => Number.isFinite(v));
  if (all.length < 2) return null;
  const w = 120;
  const h = 30;
  const min = Math.min(...all);
  const span = Math.max(...all) - min || 1;
  const x = (i: number) => (i / (all.length - 1)) * (w - 6) + 3;
  const y = (v: number) => h - 4 - ((v - min) / span) * (h - 8);
  const last = all.length - 1;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" className="flex-none">
      <polyline
        points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
        fill="none"
        stroke="#9aa7c2"
        strokeWidth="1.6"
      />
      {current != null && (
        <>
          <line
            x1={x(last - 1)}
            y1={y(values[values.length - 1])}
            x2={x(last)}
            y2={y(current)}
            stroke="#c2410c"
            strokeWidth="1.6"
            strokeDasharray="3 2"
          />
          <circle cx={x(last)} cy={y(current)} r="3" fill="#c2410c" />
        </>
      )}
    </svg>
  );
}

export function AnswerBadge({ q, a, issues }: { q: InterviewQuestion; a: Answer | undefined; issues: Issue[] }) {
  if (q.answerType === 'text') return null;
  if (a?.blank) return <Pill tone="warn">{id.interview.blankShort}</Pill>;
  if (isEmpty(q, a)) return <Pill tone="wait">{id.interview.badges.empty}</Pill>;
  if (blocking(issues)) return <Pill tone="warn">{id.interview.badges.fix}</Pill>;
  if (needsReason(issues))
    return a?.reason ? (
      <Pill tone="soft">{id.interview.badges.explained}</Pill>
    ) : (
      <Pill tone="warn">{id.interview.badges.anomaly}</Pill>
    );
  return <Pill tone="ok">{id.interview.badges.ok}</Pill>;
}

function YesNo({
  name,
  value,
  onChange,
  disabled,
  label,
}: {
  name: string;
  value: boolean | null | undefined;
  onChange: (v: boolean) => void;
  disabled: boolean;
  label: string;
}) {
  return (
    <fieldset className="flex items-center justify-between gap-3 border-b border-[#e6ebf4] py-1.5 text-sm last:border-b-0">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true">{label}</span>
      <span className="flex flex-none overflow-hidden rounded-lg border border-primary">
        {[true, false].map((v) => (
          <label key={String(v)}>
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={value === v}
              disabled={disabled}
              onChange={() => onChange(v)}
            />
            <span className="flex min-h-10 min-w-12 cursor-pointer items-center justify-center px-3 text-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink">
              {v ? id.interview.yes : id.interview.no}
            </span>
          </label>
        ))}
      </span>
    </fieldset>
  );
}

const LEVEL_CLS: Record<string, string> = {
  error: 'border-2 border-[#d9822b] bg-[#fdecdc] text-[#6b2600]',
  alert: 'border border-[#e0a35c] bg-[#fdf6ec] text-warn-fg',
  warn: 'border border-[#e0a35c] bg-[#fdf6ec] text-warn-fg',
  info: 'border border-line bg-[#f2f6fc] text-ink',
};

function Feedback(props: {
  q: InterviewQuestion;
  all: InterviewQuestion[];
  a: Answer | undefined;
  issues: Issue[];
  data: InterviewResponse;
  editable: boolean;
  onChange: (patch: Partial<Answer>) => void;
}) {
  const { q, a, issues, data, editable, onChange } = props;
  const prevLabel = data.instrument.prevLabel;
  if (q.answerType === 'text') return null;
  if (isEmpty(q, a)) return <p className="text-sm text-muted">{id.interview.compareLater}</p>;
  const n = normalize(q, a);
  const prev = q.history.length ? q.history[q.history.length - 1] : null;
  const peers = data.peers[q.key] ?? [];
  const visible = issues.filter((i) => i.level !== 'missing');
  return (
    <div className="flex flex-col gap-2">
      {!a?.na && prev != null && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-[#f4f6fa] px-3 py-2 text-sm text-muted">
          {isNumeric(q) && <Sparkline values={q.history} current={n != null && !Number.isNaN(n) ? n : null} />}
          {(isNumeric(q) || data.instrument.panel) && (
            <span>
              {id.interview.prev(prevLabel)}: <b className="font-medium text-ink">{fmtBase(q, prev)}</b>
            </span>
          )}
          {isNumeric(q) && peers.length > 0 && (
            <span>
              {id.interview.peerMedian(peers.length)}:{' '}
              <b className="font-medium text-ink">{fmtBase(q, median(peers))}</b>
            </span>
          )}
          {isNumeric(q) && a?.unit && q.unitRule.std && a.unit !== q.unitRule.std && n != null && !Number.isNaN(n) && (
            <span>
              {id.interview.converted}: <b className="font-medium text-ink">{fmtBase(q, n)}</b>
            </span>
          )}
        </div>
      )}
      {visible.map((issue, i) => {
        const probes = issueProbes(issue, q, props.all, prevLabel);
        return (
          <div key={i} className={`rounded-lg px-3 py-2 text-sm ${LEVEL_CLS[issue.level]}`}>
            <b>{id.interview.levels[issue.level]}.</b> {issueText(issue, q, props.all, prevLabel)}
            {probes.length > 0 && (
              <ul className="mt-1.5 list-disc pl-5 text-ink">
                {probes.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {blocking(issues) && <p className="text-sm font-semibold text-warn-fg">{id.interview.mustFix}</p>}
      {needsConfirm(q, issues) && (
        <div className="rounded-lg border border-[#e0a35c] bg-[#fdf6ec] px-3 py-2">
          <span className="text-sm font-medium text-muted">{id.interview.confirmTitle}</span>
          <YesNo
            name={`d-${q.key}`}
            label={id.interview.confirmDiscount}
            value={a?.discount_included}
            disabled={!editable}
            onChange={(v) => onChange({ discount_included: v })}
          />
          <YesNo
            name={`b-${q.key}`}
            label={id.interview.confirmBonus}
            value={a?.bonus_included}
            disabled={!editable}
            onChange={(v) => onChange({ bonus_included: v })}
          />
          <YesNo
            name={`s-${q.key}`}
            label={id.interview.confirmSize}
            value={a?.same_size}
            disabled={!editable}
            onChange={(v) => onChange({ same_size: v })}
          />
        </div>
      )}
      {needsSameAs(issues) && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`same-${q.key}`} className="text-sm font-medium text-muted">
            {id.interview.sameAs}
          </label>
          <select
            id={`same-${q.key}`}
            className={`${inputCls} h-11`}
            disabled={!editable}
            value={a?.same_as ?? ''}
            onChange={(e) => onChange({ same_as: e.target.value || undefined })}
          >
            <option value="">{id.interview.pick}</option>
            {id.interview.sameAsOptions(prevLabel).map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      )}
      {needsReason(issues) && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`reason-${q.key}`} className="text-sm font-medium text-muted">
            {id.interview.reason}
          </label>
          <select
            id={`reason-${q.key}`}
            className={`${inputCls} h-11`}
            disabled={!editable}
            value={a?.reason ?? ''}
            onChange={(e) => onChange({ reason: e.target.value || undefined })}
          >
            <option value="">{id.interview.pick}</option>
            {data.instrument.reasons.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}

function ProbeDrawer({ q, data }: { q: InterviewQuestion; data: InterviewResponse }) {
  const neutral = q.probeHints.neutral ?? [];
  const avoid = [...(q.probeHints.avoid ?? []), id.interviews.avoidFill];
  const pitfalls = [...data.instrument.pitfalls, ...q.pitfalls];
  return (
    <details className="rounded-lg border border-line px-3 open:pb-3">
      <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">
        {id.interview.drawer}
      </summary>
      <div className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-muted">{id.interview.neutral}</span>
        <ul className="list-disc pl-5">
          {neutral.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <span className="font-medium text-muted">{id.interview.avoid}</span>
        <ul className="list-disc pl-5 text-warn-fg">
          {avoid.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        {pitfalls.length > 0 && (
          <>
            <span className="font-medium text-muted">{id.interview.pitfalls}</span>
            <ul className="list-disc pl-5">
              {pitfalls.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </>
        )}
        {q.probeHints.note && (
          <>
            <span className="font-medium text-muted">{id.interview.instrumentNote}</span>
            <p>{q.probeHints.note}</p>
          </>
        )}
      </div>
    </details>
  );
}

function Thumb({ photoId, onRemove }: { photoId: string; onRemove?: () => void }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    fetch(`/api/photos/${photoId}`, { headers: { authorization: `Bearer ${getToken()}` } })
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (b) setSrc((url = URL.createObjectURL(b)));
      })
      .catch(() => {});
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [photoId]);
  return (
    <span className="relative inline-block">
      {src ? (
        <img src={src} alt={id.interview.photo} className="size-20 rounded-lg object-cover" />
      ) : (
        <span className="block size-20 rounded-lg bg-[#e8ecf4]" />
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={id.interview.photoRemove}
          className="absolute -top-2 -right-2 flex size-8 items-center justify-center rounded-full border border-line bg-white text-warn-fg"
        >
          ×
        </button>
      )}
    </span>
  );
}

/** Foto bukti disembunyikan untuk sementara. Ubah ke true untuk menampilkannya lagi; server dan kodenya tetap ada. */
const SHOW_PHOTOS = false;

function PhotoField({
  q,
  interviewId,
  photos,
  editable,
  onChange,
}: {
  q: InterviewQuestion;
  interviewId: string;
  photos: string[];
  editable: boolean;
  onChange: (ids: string[]) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function add(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const body = { questionKey: q.key, ...(await compressPhoto(file)) };
      const res = await api<{ id: string }>(`/interviews/${interviewId}/photos`, { body });
      onChange([...photos, res.id]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(pid: string) {
    await api(`/photos/${pid}`, { method: 'DELETE' }).catch(() => {});
    onChange(photos.filter((x) => x !== pid));
  }
  if (!editable && !photos.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        {photos.map((pid) => (
          <Thumb key={pid} photoId={pid} onRemove={editable ? () => remove(pid) : undefined} />
        ))}
        {editable && photos.length < 3 && (
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-primary px-3 text-sm font-medium text-primary">
            {busy ? id.interview.photoUploading : id.interview.photo}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              disabled={busy}
              onChange={(e) => add(e.target.files?.[0])}
            />
          </label>
        )}
      </div>
      {editable && <span className="text-xs text-muted">{id.interview.photoHint}</span>}
      {error && <span className="text-sm text-warn-fg">{error}</span>}
    </div>
  );
}

export function QuestionCard(props: {
  q: InterviewQuestion;
  index: number;
  /** Questions asked on this path (skip logic). */
  total: number;
  data: InterviewResponse;
  answer: Answer | undefined;
  issues: Issue[];
  editable: boolean;
  photos: string[];
  onPhotos: (ids: string[]) => void;
  onChange: (patch: Partial<Answer>) => void;
}) {
  const { q, data, answer: a, onChange, editable } = props;
  const n = props.total;
  const [text, setText] = useState(() => (a?.amount != null ? String(a.amount).replace('.', ',') : (a?.raw ?? '')));
  const fieldId = `ans-${q.key}`;
  const numeric = isNumeric(q);
  const units = q.unitRule.std ? q.unitOptions : [];

  function setAmount(raw: string) {
    setText(raw);
    const amount = parseAmount(raw);
    onChange({
      amount,
      raw: amount == null && raw.trim() ? raw : undefined,
      unit: a?.unit ?? q.unitRule.std,
      period: a?.period ?? (q.referencePeriod ? data.instrument.currentPeriod : undefined),
      na: false,
    });
  }

  return (
    <section
      className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
      aria-labelledby={`label-${q.key}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-medium text-white">{id.interview.readAsIs}</span>
        <AnswerBadge q={q} a={a} issues={props.issues} />
      </div>
      <span id={`label-${q.key}`} className="text-sm font-medium text-muted">
        {id.interview.position(props.index + 1, n)} · {q.label}
      </span>
      <p className="text-xl leading-snug font-medium">{q.text}</p>

      {numeric && (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fieldId} className="text-sm font-medium text-muted">
              {id.interview.answer}
            </label>
            <div className="flex items-center gap-2">
              {q.answerType === 'price' && <span className="text-muted">Rp</span>}
              <input
                id={fieldId}
                inputMode="decimal"
                autoComplete="off"
                className={`${inputCls} h-12 flex-1 text-lg`}
                value={a?.na ? '' : text}
                disabled={!editable || !!a?.na}
                onChange={(e) => setAmount(e.target.value)}
              />
              {units.length > 1 ? (
                <select
                  aria-label={id.interview.unit}
                  className={`${inputCls} h-12 w-auto max-w-[45%]`}
                  disabled={!editable}
                  value={a?.unit ?? q.unitRule.std}
                  onChange={(e) => onChange({ unit: e.target.value })}
                >
                  {units.map((u) => (
                    <option key={u} value={u}>
                      {unitLabel(u)}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="max-w-[40%] text-sm text-muted">
                  {q.answerType === 'percent' ? '%' : unitLabel(units[0] ?? q.unitOptions[0] ?? '')}
                </span>
              )}
            </div>
            {!a?.na && <AmountHint q={q} raw={text} amount={a?.amount} unit={a?.unit} />}
          </div>
          {q.referencePeriod && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`period-${q.key}`} className="text-sm font-medium text-muted">
                {id.interview.period}
              </label>
              <select
                id={`period-${q.key}`}
                className={`${inputCls} h-11`}
                disabled={!editable}
                value={a?.period ?? data.instrument.currentPeriod}
                onChange={(e) => onChange({ period: e.target.value })}
              >
                {data.instrument.periods.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
          )}
          {!q.validation.noNa && (
            <label className="flex min-h-8 items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={!!a?.na}
                disabled={!editable}
                onChange={(e) => {
                  setText('');
                  onChange(e.target.checked ? { na: true, amount: null, raw: undefined } : { na: false });
                }}
              />
              {q.blankAllowed
                ? `${q.validation.na ?? id.interview.notAvailable} (${id.interview.notAvailableHint})`
                : id.interview.dontKnow}
            </label>
          )}
        </>
      )}

      {isChoice(q) && q.validation.askMonth && (
        <div className="flex flex-col gap-1">
          <label htmlFor={`month-${q.key}`} className="text-sm font-medium text-muted">
            {id.interview.month}
          </label>
          <select
            id={`month-${q.key}`}
            className={`${inputCls} h-11`}
            disabled={!editable}
            value={a?.month ?? ''}
            onChange={(e) => onChange({ month: e.target.value || undefined })}
          >
            <option value="">{id.interview.monthPick}</option>
            {MONTH_OPTIONS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <span className="text-xs text-muted">{id.interview.monthHint}</span>
        </div>
      )}

      {isChoice(q) && (
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">{q.label}</legend>
          {q.options.map((o, i) => (
            <label key={o} className="relative">
              <input
                type="radio"
                name={`c-${q.key}`}
                className="peer sr-only"
                checked={a?.choice === i}
                disabled={!editable}
                onChange={() => onChange({ choice: i, na: false })}
              />
              <span className="flex min-h-12 cursor-pointer items-center rounded-lg border border-[#b9c4da] px-4 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink peer-disabled:cursor-default">
                {o}
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {q.answerType === 'multi_choice' && (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-muted">{id.interview.multiPick}</legend>
          {q.options.map((o, i) => {
            const picked = a?.choices ?? [];
            return (
              <label key={o} className="relative">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={picked.includes(i)}
                  disabled={!editable}
                  onChange={(e) => {
                    const next = e.target.checked ? [...picked, i] : picked.filter((v) => v !== i);
                    onChange({ choices: [...new Set(next)].sort((x, y) => x - y), na: false });
                  }}
                />
                <span className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-[#b9c4da] px-4 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink peer-disabled:cursor-default">
                  <span aria-hidden="true">{picked.includes(i) ? '☑' : '☐'}</span>
                  {o}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      {(q.answerType === 'multi_choice'
        ? (a?.choices ?? []).some((i) => isOther(q.options[i]))
        : isChoice(q) && a?.choice != null && isOther(q.options[a.choice])) && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`other-${q.key}`} className="text-sm font-medium text-muted">
            {id.interview.otherSpecify}
          </label>
          <input
            id={`other-${q.key}`}
            autoComplete="off"
            className={`${inputCls} h-12`}
            disabled={!editable}
            value={a?.text ?? ''}
            onChange={(e) => onChange({ text: e.target.value || undefined })}
          />
        </div>
      )}

      {q.answerType === 'text' && (
        <textarea
          id={fieldId}
          aria-labelledby={`label-${q.key}`}
          rows={3}
          className={`${inputCls} py-2.5`}
          disabled={!editable}
          value={a?.text ?? ''}
          onChange={(e) => onChange({ text: e.target.value })}
        />
      )}

      <Feedback
        q={q}
        all={data.questions}
        a={a}
        issues={props.issues}
        data={data}
        editable={editable}
        onChange={onChange}
      />

      {q.answerType !== 'text' && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`note-${q.key}`} className="text-sm font-medium text-muted">
            {id.interview.note}
          </label>
          <textarea
            id={`note-${q.key}`}
            rows={2}
            className={`${inputCls} py-2`}
            disabled={!props.editable}
            value={a?.note ?? ''}
            onChange={(e) => onChange({ note: e.target.value || undefined })}
          />
        </div>
      )}
      {SHOW_PHOTOS && (
        <PhotoField
          q={q}
          interviewId={data.interview.id}
          photos={props.photos}
          editable={editable}
          onChange={props.onPhotos}
        />
      )}
      <ProbeDrawer q={q} data={data} />
    </section>
  );
}
