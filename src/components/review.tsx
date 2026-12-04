// Panel tinjauan satu wawancara untuk data entry, QC, dan supervisor (SPEC 5.4-5.5).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isChoice, isNumeric, parseAmount, type Answer, type Issue } from '../../shared/validation';
import { id } from '../i18n/id';
import { AmountHint } from './AmountHint';
import { api, downloadFile } from '../lib/api';
import { fmtAnswer, time, unitLabel } from '../lib/format';
import { issueText, type InterviewQuestion } from '../lib/interview';
import { Button, Card, ErrorText, Pill } from './ui';

export type ReviewMode = 'input' | 'qc' | 'approve';

interface ReviewRecord {
  id: string;
  key: string;
  state: string;
  entry: Answer;
  current: Answer;
  changed: boolean;
  versions: number;
  issues: Issue[];
}

interface ReviewQuery {
  id: string;
  record_id: string;
  reason: string;
  message: string;
  status: string;
  response: string | null;
  sender: string;
}

interface ReviewResponse {
  interview: {
    id: string;
    holder: string;
    mode: 'app' | 'paper';
    channel: string;
    qualityFlags: string[];
    enumerator: string | null;
    evidence: { kind: string; note: string | null }[];
    canAct: boolean;
  };
  persona: { name: string; profile: string };
  instrument: { title?: string; period?: string; prevLabel: string; periods: string[]; currentPeriod: string };
  questions: InterviewQuestion[];
  records: ReviewRecord[];
  queries: ReviewQuery[];
  handoffs: { trigger: string; created_at: string; actor: string }[];
}

const inputCls =
  'w-full rounded-lg border border-[#b9c4da] bg-white px-3 text-ink outline-none focus:ring-2 focus:ring-primary';
const STATE_TONE: Record<string, 'ok' | 'wait' | 'warn' | 'soft'> = {
  entered: 'wait',
  verified: 'ok',
  flagged: 'warn',
  approved: 'ok',
};
const ISSUE_CLS: Record<string, string> = {
  error: 'border-2 border-[#d9822b] bg-[#fdecdc] text-[#6b2600]',
  alert: 'border border-[#e0a35c] bg-[#fdf6ec] text-warn-fg',
  warn: 'border border-[#e0a35c] bg-[#fdf6ec] text-warn-fg',
  info: 'border border-line bg-[#f2f6fc]',
};

/** Value editor for one answer, in the question's own units. */
function ValueEditor({
  q,
  initial,
  periods,
  noteDefault,
  onSave,
  onCancel,
  busy,
}: {
  q: InterviewQuestion;
  initial: Answer;
  periods: string[];
  noteDefault: string;
  onSave: (value: Answer, note: string) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [value, setValue] = useState<Answer>(initial);
  const [text, setText] = useState(initial.amount != null ? String(initial.amount).replace('.', ',') : '');
  const [note, setNote] = useState(noteDefault);
  const units = q.unitRule.std ? q.unitOptions : [];
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-[#f4f6fa] p-3">
      {isNumeric(q) && (
        <div className="flex flex-wrap gap-2">
          <input
            aria-label={id.interview.answer}
            inputMode="decimal"
            className={`${inputCls} h-11 flex-1`}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setValue({ ...value, amount: parseAmount(e.target.value), na: false });
            }}
          />
          {units.length > 1 && (
            <select
              aria-label={id.interview.unit}
              className={`${inputCls} h-11 w-auto`}
              value={value.unit ?? q.unitRule.std}
              onChange={(e) => setValue({ ...value, unit: e.target.value })}
            >
              {units.map((u) => (
                <option key={u} value={u}>
                  {unitLabel(u)}
                </option>
              ))}
            </select>
          )}
          {value.period && (
            <select
              aria-label={id.interview.period}
              className={`${inputCls} h-11 w-auto`}
              value={value.period}
              onChange={(e) => setValue({ ...value, period: e.target.value })}
            >
              {periods.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {isNumeric(q) && !value.na && <AmountHint q={q} raw={text} amount={value.amount} unit={value.unit} />}
      {isChoice(q) && (
        <select
          aria-label={id.interview.answer}
          className={`${inputCls} h-11`}
          value={value.choice ?? ''}
          onChange={(e) => setValue({ ...value, choice: Number(e.target.value), na: false })}
        >
          {q.options.map((o, i) => (
            <option key={o} value={i}>
              {o}
            </option>
          ))}
        </select>
      )}
      {q.answerType === 'text' && (
        <textarea
          aria-label={id.interview.answer}
          rows={2}
          className={`${inputCls} py-2`}
          value={value.text ?? ''}
          onChange={(e) => setValue({ ...value, text: e.target.value })}
        />
      )}
      <label className="flex flex-col gap-1 text-sm font-medium text-muted">
        {id.pipeline.note}
        <input className={`${inputCls} h-11 font-normal`} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className="flex gap-2">
        <Button disabled={busy || note.trim().length < 3} onClick={() => onSave(value, note)}>
          {id.pipeline.save}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          {id.pipeline.cancel}
        </Button>
      </div>
    </div>
  );
}

function QueryForm({
  onSend,
  onCancel,
  busy,
}: {
  onSend: (reason: string, message: string) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [reason, setReason] = useState('unit');
  const [message, setMessage] = useState('');
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-[#f4f6fa] p-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-muted">
        {id.pipeline.queryReason}
        <select className={`${inputCls} h-11 font-normal`} value={reason} onChange={(e) => setReason(e.target.value)}>
          {Object.entries(id.pipeline.reasons).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-muted">
        {id.pipeline.queryMessage}
        <textarea
          rows={2}
          className={`${inputCls} py-2 font-normal`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      <div className="flex gap-2">
        <Button disabled={busy || !message.trim()} onClick={() => onSend(reason, message)}>
          {id.pipeline.send}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          {id.pipeline.cancel}
        </Button>
      </div>
    </div>
  );
}

const downloadSlip = (interviewId: string) =>
  downloadFile(`/interviews/${interviewId}/slips.csv`, `routing-slip-${interviewId.slice(0, 8)}.csv`);

export function ReviewPanel({ interviewId, mode }: { interviewId: string; mode: ReviewMode }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['review', interviewId],
    queryFn: () => api<ReviewResponse>(`/interviews/${interviewId}/review`),
  });
  const [open, setOpen] = useState<{ record: string; kind: 'edit' | 'restore' | 'query' | 'flag' } | null>(null);
  const [checked, setChecked] = useState(false);
  const refresh = () =>
    Promise.all(['review', 'pipeline', 'home', 'interviews'].map((k) => client.invalidateQueries({ queryKey: [k] })));
  const act = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: async () => {
      setOpen(null);
      await refresh();
    },
  });

  if (query.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (query.isError) return <ErrorText>{query.error.message}</ErrorText>;
  const r = query.data;
  const can = r.interview.canAct;
  const pending = r.records.filter((x) => x.state !== 'verified' && x.state !== 'flagged').length;
  const openQueries = r.queries.filter((q) => q.status === 'open').length;
  const qOf = (key: string) => r.questions.find((q) => q.key === key)!;

  return (
    <div className="flex flex-col gap-4">
      <Card className="gap-2">
        {r.instrument.title && (
          <span className="text-sm font-medium text-primary">
            {id.interview.surveyPeriod(r.instrument.title, r.instrument.period)}
          </span>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">{r.persona.name}</span>
          <span className="flex gap-1">
            {r.interview.mode === 'paper' && <Pill tone="wait">{id.paper.mode.paper}</Pill>}
            <Pill tone="soft">{id.pipeline.holder[r.interview.holder]}</Pill>
          </span>
        </div>
        <span className="text-sm text-muted">
          {r.persona.profile} · {r.interview.enumerator} · {id.plan.channels[r.interview.channel]}
        </span>
        <span className="text-sm">
          {id.pipeline.quality}:{' '}
          {r.interview.qualityFlags.length
            ? r.interview.qualityFlags.map((f) => id.interview.flags[f]).join(', ')
            : id.pipeline.none}
        </span>
        {r.interview.channel !== 'face_to_face' && (
          <span className="text-sm">
            {id.pipeline.evidence}: {r.interview.evidence.map((e) => e.note).join(', ') || id.pipeline.none}
          </span>
        )}
      </Card>

      <ul className="flex flex-col gap-3">
        {r.records.map((rec) => {
          const q = qOf(rec.key);
          const queries = r.queries.filter((x) => x.record_id === rec.id);
          const openQ = queries.some((x) => x.status === 'open');
          const visible = rec.issues.filter((i) => i.level !== 'missing');
          return (
            <li
              key={rec.id}
              className={`flex flex-col gap-2 rounded-xl border bg-white p-4 ${rec.changed ? 'border-[#e0a35c] bg-[#fdf6ec]' : 'border-line'}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="font-medium">{q.label}</span>
                {/* QC's checking status; data entry cannot change it, so it is not shown there (6 Nov). */}
                {mode !== 'input' && (
                  <Pill tone={STATE_TONE[rec.state] ?? 'wait'}>{id.pipeline.states[rec.state]}</Pill>
                )}
              </div>
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted">
                    {r.interview.mode === 'paper' ? id.pipeline.entryPaper : id.pipeline.entry}
                  </dt>
                  <dd>{fmtAnswer(q, rec.entry, id.interview.notAvailable)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">{id.pipeline.received}</dt>
                  <dd className={rec.changed ? 'font-medium text-warn-fg' : ''}>
                    {fmtAnswer(q, rec.current, id.interview.notAvailable)}
                    {rec.changed && <span className="block text-xs">{id.pipeline.changed}</span>}
                  </dd>
                </div>
              </dl>
              {(mode === 'qc' || mode === 'approve') &&
                visible.map((issue, i) => (
                  <p key={i} className={`rounded-lg px-3 py-2 text-sm ${ISSUE_CLS[issue.level]}`}>
                    {issueText(issue, q, r.questions, r.instrument.prevLabel)}
                  </p>
                ))}
              {rec.current.reason && (
                <p className="text-sm text-muted">
                  {id.interview.reason.replace(' (wajib)', '')}:{' '}
                  <b className="font-medium text-ink">{rec.current.reason}</b>
                </p>
              )}
              {queries.map((x) => (
                <p key={x.id} className="rounded-lg bg-[#f4f6fa] px-3 py-2 text-sm">
                  <b>{id.pipeline.reasons[x.reason]}:</b> {x.message}
                  <span className="block text-muted">
                    {x.status === 'open' ? id.pipeline.queryOpen : id.pipeline.queryAnswered(x.response ?? '')}
                  </span>
                </p>
              ))}

              {can && open?.record === rec.id && (open.kind === 'edit' || open.kind === 'restore') && (
                <ValueEditor
                  q={q}
                  initial={open.kind === 'restore' ? rec.entry : rec.current}
                  periods={r.instrument.periods}
                  noteDefault={open.kind === 'restore' ? id.pipeline.restoreNote : ''}
                  busy={act.isPending}
                  onCancel={() => setOpen(null)}
                  onSave={(value, note) =>
                    act.mutate(() => api(`/records/${rec.id}`, { method: 'PUT', body: { value, note } }))
                  }
                />
              )}
              {can && open?.record === rec.id && open.kind === 'query' && (
                <QueryForm
                  busy={act.isPending}
                  onCancel={() => setOpen(null)}
                  onSend={(reason, message) =>
                    act.mutate(() => api(`/records/${rec.id}/queries`, { body: { reason, message } }))
                  }
                />
              )}

              {can && open?.record !== rec.id && (
                <div className="flex flex-wrap gap-2">
                  {mode === 'input' && rec.changed && (
                    <Button variant="outline" onClick={() => setOpen({ record: rec.id, kind: 'restore' })}>
                      {id.pipeline.restore}
                    </Button>
                  )}
                  {mode === 'input' && (
                    <Button variant="outline" onClick={() => setOpen({ record: rec.id, kind: 'edit' })}>
                      {id.pipeline.edit}
                    </Button>
                  )}
                  {mode === 'qc' && (
                    <>
                      <Button
                        disabled={openQ || rec.state === 'verified' || act.isPending}
                        onClick={() =>
                          act.mutate(() => api(`/records/${rec.id}/review`, { body: { action: 'verify' } }))
                        }
                      >
                        {id.pipeline.verify}
                      </Button>
                      <Button
                        variant="outline"
                        disabled={rec.state === 'flagged' || act.isPending}
                        onClick={() => act.mutate(() => api(`/records/${rec.id}/review`, { body: { action: 'flag' } }))}
                      >
                        {id.pipeline.flag}
                      </Button>
                      {!openQ && (
                        <Button variant="outline" onClick={() => setOpen({ record: rec.id, kind: 'query' })}>
                          {id.pipeline.query}
                        </Button>
                      )}
                      <Button variant="outline" onClick={() => setOpen({ record: rec.id, kind: 'edit' })}>
                        {id.pipeline.correct}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <ErrorText>{act.error?.message}</ErrorText>

      <Card>
        <h3 className="font-semibold">{id.pipeline.log}</h3>
        {r.handoffs.length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {r.handoffs.map((h, i) => (
              <li key={i}>
                {id.pipeline.triggers[h.trigger]} · {h.actor} · {time(h.created_at)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{id.pipeline.none}</p>
        )}
        {mode !== 'input' && (
          <Button variant="outline" className="self-start" onClick={() => downloadSlip(r.interview.id)}>
            {id.pipeline.slip}
          </Button>
        )}
      </Card>

      {can && mode !== 'approve' && (
        <Card>
          {mode === 'qc' && pending > 0 && (
            <p className="text-sm text-warn-fg">{id.pipeline.pendingForward(pending)}</p>
          )}
          {mode === 'qc' && openQueries > 0 && (
            <p className="text-sm text-warn-fg">{id.pipeline.openQueries(openQueries)}</p>
          )}
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-5 accent-primary"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
            />
            {id.pipeline.checkReceive}
          </label>
          <Button
            className="self-start"
            disabled={!checked || act.isPending || (mode === 'qc' && (pending > 0 || openQueries > 0))}
            onClick={() => act.mutate(() => api(`/interviews/${r.interview.id}/handoff`, { body: { checked: true } }))}
          >
            {mode === 'input' ? id.pipeline.toQC : id.pipeline.toSupervisor}
          </Button>
        </Card>
      )}
      {can && mode === 'approve' && (
        <Button
          className="self-start"
          disabled={act.isPending || r.records.every((x) => x.state === 'approved')}
          onClick={() => act.mutate(() => api(`/interviews/${r.interview.id}/approve`, { method: 'POST' }))}
        >
          {r.records.every((x) => x.state === 'approved') ? id.pipeline.approved : id.pipeline.approve}
        </Button>
      )}
    </div>
  );
}
