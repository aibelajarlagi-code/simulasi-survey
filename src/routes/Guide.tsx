// Panduan responden (Tahap 3): satu pertanyaan per layar dengan jawaban persona yang diperankan.
// Sesi 1 (kertas): responden menggeser sendiri. Sesi 2 (aplikasi): layar mengikuti pertanyaan yang sedang dibuka
// enumerator (ditarik tiap 4 detik); responden bisa pindah manual lalu kembali mengikuti.
import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState, type TouchEvent } from 'react';
import { Link } from 'react-router';
import { visibleQuestions, type Answers } from '../../shared/validation';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, retryTransient } from '../lib/api';
import { fmtAnswer, fmtBase } from '../lib/format';
import type { GuideFollow, GuideQuestion, GuideResponse } from '../lib/types';

export const FOLLOW_MS = 4_000;
const SWIPE_PX = 60;

function ChallengeBlock({ c }: { c: NonNullable<GuideQuestion['challenge']> }) {
  return (
    <div
      className="flex flex-col gap-2 rounded-lg border-2 border-accent bg-accent-soft p-3"
      data-testid="guide-challenge"
    >
      <span className="text-sm font-semibold">
        {id.guide.challengeMark}
        {id.guide.challengeTitle}
      </span>
      <dl className="flex flex-col gap-1.5 text-sm">
        <dt className="font-medium text-muted">{id.guide.challengeFirst}</dt>
        <dd>{c.first}</dd>
        <dt className="font-medium text-muted">{id.guide.challengeProbe}</dt>
        <dd>{c.probe}</dd>
        <dt className="font-medium text-muted">{id.guide.challengeThen}</dt>
        <dd>{c.then}</dd>
        {c.trap && (
          <>
            <dt className="font-medium text-muted">{id.guide.challengeTrap}</dt>
            <dd>{c.trap}</dd>
          </>
        )}
      </dl>
    </div>
  );
}

function AnswerBlock({ q, offPath }: { q: GuideQuestion; offPath: boolean }) {
  if (offPath) return <ErrorText>{id.guide.offPath}</ErrorText>;
  const a = q.answer;
  const tip = !a ? null : a.na ? id.guide.typeTip.na : id.guide.typeTip[q.answerType];
  return (
    <div className="flex flex-col gap-2 rounded-lg border-2 border-primary bg-active p-3">
      <span className="text-xs font-medium text-muted">{id.guide.answer}</span>
      <span className="text-xl font-semibold" data-testid="guide-answer">
        {a ? fmtAnswer(q, a, q.validation.na ?? id.guide.na) : id.guide.noAnswer}
      </span>
      {tip && <span className="text-sm text-muted">{tip}</span>}
      {q.prior != null && !a?.na && (
        <div className="flex flex-col gap-1 rounded-md border border-line bg-white p-2.5">
          <span className="text-xs font-medium text-muted">{id.guide.priorTitle}</span>
          <span className="text-lg font-semibold" data-testid="guide-prior">
            {fmtBase(q, q.prior)}
          </span>
          <span className="text-sm text-muted">{id.guide.priorHint}</span>
        </div>
      )}
      {q.note && (
        <span className="text-sm">
          <span className="text-muted">{id.guide.note}: </span>
          {q.note}
        </span>
      )}
    </div>
  );
}

function FollowBar({
  follow,
  following,
  onToggle,
}: {
  follow: GuideFollow | undefined;
  following: boolean;
  onToggle: () => void;
}) {
  const status = !follow?.interview
    ? id.guide.waiting
    : follow.interview.status === 'submitted'
      ? id.guide.done
      : follow.atSummary
        ? id.guide.summary
        : null;
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-[#f4f6fa] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {following ? <Pill tone="ok">{id.guide.following}</Pill> : <Pill tone="wait">{id.guide.manual}</Pill>}
        <Button variant="outline" onClick={onToggle}>
          {following ? id.guide.manual : id.guide.follow}
        </Button>
      </div>
      {following && <span className="text-sm text-muted">{id.guide.followHint}</span>}
      {status && <span className="text-sm">{status}</span>}
    </div>
  );
}

function Runner({ g }: { g: GuideResponse }) {
  const answers = useMemo(() => {
    const out: Answers = {};
    for (const q of g.questions) if (q.answer) out[q.key] = q.answer;
    return out;
  }, [g.questions]);
  // The persona's own path through the skip logic.
  const shown = useMemo(() => visibleQuestions(g.questions, answers), [g.questions, answers]);
  const [index, setIndex] = useState(0);
  const challenged = shown.filter((x) => x.challenge).length;
  const canFollow = g.session === 2 && !!g.myRound;
  const [following, setFollowing] = useState(canFollow);

  const follow = useQuery({
    queryKey: ['guide-follow'],
    queryFn: () => api<GuideFollow>('/guide/follow'),
    enabled: canFollow,
    refetchInterval: following ? FOLLOW_MS : false,
    refetchIntervalInBackground: false,
  });

  const followedKey = following ? (follow.data?.currentKey ?? null) : null;
  const followed = followedKey ? g.questions.find((q) => q.key === followedKey) : undefined;
  const followedAt = followed ? shown.findIndex((q) => q.key === followed.key) : -1;
  const q = followed ?? shown[Math.min(index, shown.length - 1)];
  const at = followed ? followedAt : Math.min(index, shown.length - 1);
  const offPath = !!followed && followedAt < 0;

  const go = (i: number) => {
    // Moving by hand stops following; the respondent can turn it back on.
    if (following) setFollowing(false);
    setIndex(Math.max(0, Math.min(shown.length - 1, i)));
    window.scrollTo(0, 0);
  };
  const toggle = () => {
    if (following) {
      setIndex(Math.max(0, at));
      setFollowing(false);
    } else {
      setFollowing(true);
      void follow.refetch();
    }
  };

  const touch = useRef<number | null>(null);
  const onTouchStart = (e: TouchEvent) => (touch.current = e.touches[0]?.clientX ?? null);
  const onTouchEnd = (e: TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    const end = e.changedTouches[0]?.clientX;
    if (start == null || end == null || Math.abs(end - start) < SWIPE_PX) return;
    go((at < 0 ? index : at) + (end < start ? 1 : -1));
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{id.guide.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {g.instrument.title} · {id.session(g.session)}
        </p>
      </div>

      <Card>
        <span className="text-lg font-semibold">{g.persona.name}</span>
        {g.persona.profile && <p className="text-sm">{g.persona.profile}</p>}
        <span className="flex flex-wrap gap-2">
          <Pill tone="soft">{id.interviews.channels[g.persona.channel] ?? g.persona.channel}</Pill>
          <Pill tone="wait">{id.interviews.difficulty(g.persona.difficulty)}</Pill>
        </span>
        <p className="text-sm">
          {g.myRound ? id.guide.myRound(g.myRound.round, g.myRound.enumerator) : id.guide.noRound}
        </p>
        {g.persona.note && <p className="text-sm text-muted">{g.persona.note}</p>}
        {challenged > 0 && <p className="text-sm font-medium">{id.guide.challengeCount(challenged)}</p>}
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-medium text-primary">{id.guide.howTo}</summary>
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {id.guide.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </details>
      </Card>

      {canFollow ? (
        <FollowBar follow={follow.data} following={following} onToggle={toggle} />
      ) : (
        g.session === 1 && <p className="text-sm text-muted">{id.guide.paper}</p>
      )}

      {q && (
        <Card className="touch-pan-y">
          <div className="flex flex-col gap-3" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <span className="text-xs text-muted">
              {at >= 0 ? id.guide.position(at + 1, shown.length) : id.guide.question}
            </span>
            <h2 className="text-lg font-semibold">{q.label}</h2>
            <p className="text-sm text-muted">{q.text}</p>
            {q.challenge && !offPath && <ChallengeBlock c={q.challenge} />}
            <AnswerBlock q={q} offPath={offPath} />
          </div>
        </Card>
      )}

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-muted">{id.guide.jump}</span>
        <select
          className="h-11 rounded-lg border border-[#b9c4da] bg-white px-3 text-base"
          value={at >= 0 ? at : ''}
          onChange={(e) => go(Number(e.target.value))}
        >
          {at < 0 && <option value="">{id.guide.question}</option>}
          {shown.map((x, i) => (
            <option key={x.key} value={i}>
              {i + 1}. {x.challenge ? id.guide.challengeMark : ''}
              {x.label}
            </option>
          ))}
        </select>
      </label>

      <div className="flex justify-between gap-3">
        <Button variant="outline" disabled={at <= 0 && !offPath} onClick={() => go((at < 0 ? index : at) - 1)}>
          {id.guide.prev}
        </Button>
        <Button disabled={at >= shown.length - 1} onClick={() => go((at < 0 ? index : at) + 1)}>
          {id.guide.next}
        </Button>
      </div>
      <p className="text-xs text-muted">{id.guide.swipe}</p>
    </div>
  );
}

export default function Guide() {
  const guide = useQuery({ queryKey: ['guide'], queryFn: () => api<GuideResponse>('/guide'), retry: retryTransient });
  if (guide.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (guide.isError)
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">{id.guide.title}</h1>
        <ErrorText>{guide.error.message}</ErrorText>
        <Link to="/beranda" className="text-primary underline">
          {id.guide.back}
        </Link>
      </div>
    );
  return <Runner g={guide.data} />;
}
