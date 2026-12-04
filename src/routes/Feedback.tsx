// Umpan balik (Tahap 5): wawancara yang dilakukan peserta sebagai enumerator, dibanding kunci persona, dengan
// jenis kesalahan per jawaban dan lembar observer. Terbuka setelah fasilitator memindah fase ke Umpan balik.
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, retryTransient } from '../lib/api';
import { fmtAnswer } from '../lib/format';
import type { FeedbackInterview, FeedbackQuestion, FeedbackResponse } from '../lib/types';

const pct = (v: number | null | undefined) => (v == null ? '—' : `${Math.round(v * 100)}`);

/** The participant's own official score: sent interviews only, Sesi 1 (paper) next to Sesi 2 (app). */
function ScoreCard({ score }: { score: NonNullable<FeedbackResponse['score']> }) {
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-semibold">{id.scores.mine}</h2>
        <b className="text-2xl font-semibold" data-testid="fb-total">
          {pct(score.total)}
        </b>
      </div>
      <p className="text-sm text-muted">{id.scores.mineHint}</p>
      <ul className="flex flex-col gap-3">
        {(['accuracy', 'probing'] as const).map((k) => (
          <li key={k} className="flex flex-col gap-1 text-sm">
            <span className="flex justify-between gap-3">
              <span>{id.scores.components[k]}</span>
              <b className="font-semibold">{pct(score.scores[k])}</b>
            </span>
            {([1, 2] as const).map((n) => (
              <span key={n} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-2 text-xs text-muted">
                <span>{id.session(n)}</span>
                <span className="h-2 overflow-hidden rounded-full bg-[#e8ecf4]" aria-hidden="true">
                  <span
                    className="block h-full bg-primary"
                    style={{ width: `${(score.sessions[n][k] ?? 0) * 100}%` }}
                  />
                </span>
                <span className="text-right">{pct(score.sessions[n][k])}</span>
              </span>
            ))}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function QuestionRow({ q }: { q: FeedbackQuestion }) {
  const na = q.validation.na ?? id.feedback.na;
  return (
    <li className="flex flex-col gap-1.5 border-t border-line pt-3">
      <div className="flex items-start justify-between gap-3">
        <span className="font-medium">{q.label}</span>
        {q.correct === null ? (
          <Pill tone="wait">{id.feedback.notScored}</Pill>
        ) : q.correct ? (
          <Pill tone="ok">{id.feedback.right}</Pill>
        ) : (
          <Pill tone="warn">{id.feedback.wrong}</Pill>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">{id.feedback.mine}</dt>
        <dd data-testid="fb-mine">{q.mine ? fmtAnswer(q, q.mine, na) : '—'}</dd>
        <dt className="text-muted">{id.feedback.expected}</dt>
        <dd className="font-medium">{q.expected ? fmtAnswer(q, q.expected, na) : '—'}</dd>
      </dl>
      {q.challenge && (
        <p className="rounded-lg bg-accent-soft px-3 py-2 text-sm">
          <b>⚑ {id.feedback.challenge}: </b>
          {id.feedback.challengeHow(q.challenge.first, q.challenge.probe)}
        </p>
      )}
      {q.mistake && <ErrorText>{id.feedback.mistakes[q.mistake] ?? id.feedback.mistakes.value}</ErrorText>}
      {q.note && (
        <p className="text-sm">
          <span className="text-muted">{id.feedback.note}: </span>
          {q.note}
        </p>
      )}
    </li>
  );
}

function Sheets({ iv, indicators }: { iv: FeedbackInterview; indicators: FeedbackResponse['indicators'] }) {
  const text = (k: string) => indicators.find((i) => i.id === k)?.text ?? k;
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-semibold">{id.feedback.observers}</h3>
      {iv.observations.length === 0 && <p className="text-sm text-muted">{id.feedback.noObservers}</p>}
      {iv.observations.map((o, i) => {
        const no = Object.entries(o.scores).filter(([, v]) => v === 'tidak');
        const otherNotes = Object.entries(o.itemNotes).filter(([k]) => o.scores[k] !== 'tidak');
        return (
          <div key={i} className="flex flex-col gap-2 rounded-lg bg-[#f4f6fa] p-3 text-sm">
            <span className="font-medium">
              {o.observer}
              {o.staff && <span className="text-muted"> · {id.feedback.staffObserver}</span>}
            </span>
            <span className="text-muted">{id.feedback.counts(o.leading, o.neutral)}</span>
            {no.length ? (
              <div>
                <span className="text-muted">{id.feedback.notYet}:</span>
                <ul className="mt-1 flex list-disc flex-col gap-1 pl-5">
                  {no.map(([k]) => (
                    <li key={k}>
                      {text(k)}
                      {o.itemNotes[k] && <span className="text-muted"> ({o.itemNotes[k]})</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <span className="text-muted">{id.feedback.allYes}</span>
            )}
            {otherNotes.length > 0 && (
              <ul className="flex list-disc flex-col gap-1 pl-5">
                {otherNotes.map(([k, n]) => (
                  <li key={k}>
                    {text(k)}: {n}
                  </li>
                ))}
              </ul>
            )}
            {o.notes && <p className="whitespace-pre-line">{o.notes}</p>}
          </div>
        );
      })}
    </div>
  );
}

function InterviewCard({ iv, indicators }: { iv: FeedbackInterview; indicators: FeedbackResponse['indicators'] }) {
  const [all, setAll] = useState(false);
  const wrong = iv.questions.filter((q) => q.correct === false || q.challenge);
  const shown = all ? iv.questions : wrong;
  return (
    <Card>
      <span className="text-xs text-muted">
        {id.session(iv.session)} · {id.round(iv.round)}
      </span>
      <h2 className="text-lg font-semibold">
        {iv.persona.name}
        {iv.respondent && <span className="font-normal text-muted"> · {iv.respondent}</span>}
      </h2>
      <p className="text-xl font-semibold">{id.feedback.accuracy(iv.correct, iv.scored)}</p>
      {iv.status !== 'submitted' && <p className="text-sm text-muted">{id.feedback.notSent}</p>}
      <Button variant="outline" className="self-start" onClick={() => setAll((v) => !v)}>
        {all ? id.feedback.onlyWrong : id.feedback.all}
      </Button>
      {shown.length === 0 ? (
        <p className="text-sm">{id.feedback.allRight}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((q) => (
            <QuestionRow key={q.key} q={q} />
          ))}
        </ul>
      )}
      <Sheets iv={iv} indicators={indicators} />
    </Card>
  );
}

export default function Feedback() {
  const query = useQuery({
    queryKey: ['feedback'],
    queryFn: () => api<FeedbackResponse>('/feedback'),
    retry: retryTransient,
  });
  if (query.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (query.isError)
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">{id.feedback.title}</h1>
        <ErrorText>{query.error.message}</ErrorText>
        <Link to="/beranda" className="text-primary underline">
          {id.feedback.back}
        </Link>
      </div>
    );
  const { interviews, indicators, score } = query.data;
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{id.feedback.title}</h1>
        <p className="mt-1 text-sm text-muted">{id.feedback.lead}</p>
      </div>
      {interviews.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">{id.feedback.none}</p>
        </Card>
      ) : (
        score && <ScoreCard score={score} />
      )}
      {interviews.map((iv) => (
        <InterviewCard key={iv.id} iv={iv} indicators={indicators} />
      ))}
    </div>
  );
}
