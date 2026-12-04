// Bagian enumerator di halaman Wawancara: menyerahkan wawancara ke data entry dan menjawab query QC.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { parseAmount, type Answer, type Question } from '../../shared/validation';
import { id } from '../i18n/id';
import { api } from '../lib/api';
import { fmtAnswer } from '../lib/format';
import { Button, Card, ErrorText, Pill } from './ui';

export function HandoffControl({ interviewId }: { interviewId: string }) {
  const client = useQueryClient();
  const [checked, setChecked] = useState(false);
  const send = useMutation({
    mutationFn: () => api(`/interviews/${interviewId}/handoff`, { body: { checked: true } }),
    onSuccess: () =>
      Promise.all(['interviews', 'home', 'pipeline'].map((k) => client.invalidateQueries({ queryKey: [k] }))),
  });
  return (
    <div className="flex flex-col gap-2 border-t border-[#e6ebf4] pt-3">
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-5 accent-primary"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        />
        {id.pipeline.checkSend}
      </label>
      <Button className="self-start" disabled={!checked || send.isPending} onClick={() => send.mutate()}>
        {id.pipeline.toDataEntry}
      </Button>
      <ErrorText>{send.error?.message}</ErrorText>
    </div>
  );
}

interface QueryItem {
  id: string;
  reason: string;
  message: string;
  status: string;
  response: string | null;
  label: string;
  text: string | null;
  persona: string;
  sender: string;
  answer_type: string;
  options: string[];
  current: Answer;
}

function QueryCard({ q }: { q: QueryItem }) {
  const client = useQueryClient();
  const [response, setResponse] = useState('');
  const [correction, setCorrection] = useState('');
  const asQuestion = {
    answerType: q.answer_type,
    options: q.options,
    unitRule: {},
    unitOptions: [],
  } as unknown as Question;
  const choice = q.answer_type === 'choice' || q.answer_type === 'scale5';
  const answer = useMutation({
    mutationFn: () => {
      let value: Answer | undefined;
      if (correction !== '') {
        value = choice
          ? { ...q.current, choice: Number(correction) }
          : { ...q.current, amount: parseAmount(correction), na: false };
      }
      return api(`/queries/${q.id}/answer`, { body: { response, value } });
    },
    onSuccess: () =>
      Promise.all(['queries', 'review', 'pipeline'].map((k) => client.invalidateQueries({ queryKey: [k] }))),
  });
  return (
    <li className="flex flex-col gap-2 border-t border-[#e6ebf4] pt-3 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">
          {q.label} · {q.persona}
        </span>
        <Pill tone="warn">{id.pipeline.reasons[q.reason]}</Pill>
      </div>
      {q.text && <p className="text-sm text-muted">{q.text}</p>}
      <p className="rounded-lg bg-[#f4f6fa] px-3 py-2 text-sm">
        “{q.message}” <span className="text-muted">{id.queries.from(q.sender)}</span>
      </p>
      <p className="text-sm">
        {id.queries.current}:{' '}
        <b className="font-medium">{fmtAnswer(asQuestion, q.current, id.interview.notAvailable)}</b>
      </p>
      <label className="flex flex-col gap-1 text-sm font-medium text-muted">
        {id.queries.response}
        <textarea
          rows={2}
          className="rounded-lg border border-[#b9c4da] px-3 py-2 font-normal text-ink"
          value={response}
          onChange={(e) => setResponse(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-muted">
        {id.queries.correct}
        {choice ? (
          <select
            className="h-11 rounded-lg border border-[#b9c4da] px-3 font-normal text-ink"
            value={correction}
            onChange={(e) => setCorrection(e.target.value)}
          >
            <option value="">—</option>
            {q.options.map((o, i) => (
              <option key={o} value={i}>
                {o}
              </option>
            ))}
          </select>
        ) : (
          <input
            inputMode="decimal"
            className="h-11 rounded-lg border border-[#b9c4da] px-3 font-normal text-ink"
            value={correction}
            onChange={(e) => setCorrection(e.target.value)}
          />
        )}
      </label>
      {!choice && <span className="-mt-1 text-xs text-muted">{id.interview.queryAmountHint}</span>}
      <Button className="self-start" disabled={!response.trim() || answer.isPending} onClick={() => answer.mutate()}>
        {id.queries.send}
      </Button>
      <ErrorText>{answer.error?.message}</ErrorText>
    </li>
  );
}

export function QueriesInbox() {
  const list = useQuery({
    queryKey: ['queries'],
    queryFn: () => api<{ queries: QueryItem[] }>('/queries'),
    refetchInterval: 30_000,
  });
  const open = list.data?.queries.filter((q) => q.status === 'open') ?? [];
  if (!open.length) return null;
  return (
    <Card className="border-2 border-[#e0a35c]">
      <h2 className="font-semibold">
        {id.queries.title} ({open.length})
      </h2>
      <ul className="flex flex-col gap-3">
        {open.map((q) => (
          <QueryCard key={q.id} q={q} />
        ))}
      </ul>
    </Card>
  );
}
