// Wawancara satu pertanyaan per layar (SPEC 5.3). Simpan otomatis ke server (tertunda 2 detik) dan
// cadangan di perangkat bila koneksi putus; validasi langsung memakai mesin yang sama dengan server.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  checkAll,
  isEmpty,
  paperMissing,
  problems,
  visibleQuestions,
  type Answer,
  type Answers,
} from '../../shared/validation';
import { AnswerBadge, QuestionCard } from '../components/interview';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, ApiError } from '../lib/api';
import { fmtAnswer, time } from '../lib/format';
import { contextFor, type InterviewResponse } from '../lib/interview';

const SAVE_DELAY_MS = 2000;
const FLAGS = ['sinyal_buruk', 'terburu_buru', 'istilah_disalahpahami', 'menolak_sebagian'];

interface Local {
  answers: Answers;
  flags: string[];
  evidence: boolean;
  evidenceNote: string;
  index: number;
}

type SaveState = 'idle' | 'saving' | 'server' | 'local';

const backupKey = (interviewId: string) => `sf.draft.${interviewId}`;

function readBackup(interviewId: string): Local | null {
  try {
    const raw = localStorage.getItem(backupKey(interviewId));
    return raw ? (JSON.parse(raw) as Local) : null;
  } catch {
    return null;
  }
}

function writeBackup(interviewId: string, value: Local | null) {
  try {
    if (value) localStorage.setItem(backupKey(interviewId), JSON.stringify(value));
    else localStorage.removeItem(backupKey(interviewId));
  } catch {
    // Storage full or blocked: the server copy is still saved when online.
  }
}

export default function Interview() {
  const { interviewId = '' } = useParams();
  const query = useQuery({
    queryKey: ['interview', interviewId],
    queryFn: () => api<InterviewResponse>(`/interviews/${interviewId}`),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  if (query.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (query.isError) return <ErrorText>{query.error.message}</ErrorText>;
  const iv = query.data.interview;
  if (iv.mode === 'paper' && iv.status === 'in_progress' && !iv.canEdit)
    return <PaperHandover key={interviewId} data={query.data} />;
  return <Runner key={interviewId} data={query.data} />;
}

function PersonaCard({ data }: { data: InterviewResponse }) {
  return (
    <Card className="gap-2">
      <span className="text-sm font-medium text-primary">
        {id.interview.surveyPeriod(data.instrument.title, data.instrument.period)}
      </span>
      <div className="flex items-start justify-between gap-2">
        <span className="font-semibold">{data.persona.name}</span>
        <div className="flex gap-1.5">
          {data.interview.mode === 'paper' && <Pill tone="run">{id.paper.mode.paper}</Pill>}
          <Pill tone={data.interview.status === 'submitted' ? 'ok' : 'run'}>
            {id.interviews.status[data.interview.status]}
          </Pill>
        </div>
      </div>
      <span className="text-sm text-muted">
        {data.persona.profile}
        {data.interview.enumerator ? ` · ${data.interview.enumerator.name}` : ''}
      </span>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Pill tone="ok">{id.plan.channels[data.interview.channel]}</Pill>
        <span>{id.plan.difficulty(data.persona.difficulty)}</span>
        {data.interview.startedAt && <span>{id.interview.started(time(data.interview.startedAt))}</span>}
      </div>
      {id.interview.channelHint[data.interview.channel] && (
        <p className="text-sm text-muted">{id.interview.channelHint[data.interview.channel]}</p>
      )}
      {data.interview.status === 'submitted' && <p className="text-sm font-medium">{id.interview.submitted}</p>}
    </Card>
  );
}

/** Paper mode, enumerator side: interview on the sheet, then hand it to data entry. */
function PaperHandover({ data }: { data: InterviewResponse }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const iv = data.interview;
  const [flags, setFlags] = useState<string[]>(data.draft.flags);
  const [evidence, setEvidence] = useState(data.draft.evidence);
  const [evidenceNote, setEvidenceNote] = useState(data.draft.evidenceNote);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const needsEvidence = iv.channel !== 'face_to_face';

  async function handOver() {
    setBusy(true);
    setError('');
    try {
      await api(`/interviews/${iv.id}/paper-handoff`, { body: { checked, flags, evidence, evidenceNote } });
      await Promise.all(
        ['interview', 'interviews', 'home', 'pipeline'].map((k) => client.invalidateQueries({ queryKey: [k] })),
      );
      navigate('/wawancara');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : id.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3 pb-6">
      <Link to="/wawancara" className="inline-flex min-h-10 items-center text-sm font-medium text-primary">
        ‹ {id.interview.back}
      </Link>
      <PersonaCard data={data} />
      <Card>
        <h2 className="font-semibold">{id.paper.handTitle}</h2>
        {iv.paperHandedAt ? (
          <p className="text-sm">{id.paper.handed(time(iv.paperHandedAt))}</p>
        ) : (
          <p className="text-sm text-muted">{id.paper.handLead}</p>
        )}
      </Card>
      {iv.canHandPaper && (
        <>
          <Card>
            <h2 className="font-semibold">{id.interview.quality}</h2>
            <p className="text-sm text-muted">{id.interview.qualityHint}</p>
            <div className="flex flex-wrap gap-2">
              {FLAGS.map((f) => {
                const on = flags.includes(f);
                return (
                  <label key={f} className="relative">
                    <input
                      type="checkbox"
                      className="peer absolute inset-0 opacity-0"
                      checked={on}
                      onChange={() => setFlags(on ? flags.filter((x) => x !== f) : [...flags, f])}
                    />
                    <span className="flex min-h-10 cursor-pointer items-center rounded-full border border-[#e0a35c] bg-accent-soft px-3 text-sm peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink">
                      {id.interview.flags[f]}
                    </span>
                  </label>
                );
              })}
            </div>
          </Card>
          {needsEvidence && (
            <Card>
              <h2 className="font-semibold">{id.interview.evidence}</h2>
              <p className="text-sm text-muted">{id.interview.evidenceHint}</p>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 accent-primary"
                  checked={evidence}
                  onChange={(e) => setEvidence(e.target.checked)}
                />
                {id.interview.evidenceCheck}
              </label>
              <label htmlFor="paper-evidence-note" className="text-sm font-medium text-muted">
                {id.interview.evidenceNote}
              </label>
              <input
                id="paper-evidence-note"
                className="h-11 rounded-lg border border-[#b9c4da] px-3"
                value={evidenceNote}
                onChange={(e) => setEvidenceNote(e.target.value)}
              />
            </Card>
          )}
          <Card>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-5 accent-primary"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              {id.paper.handCheck}
            </label>
            <Button
              className="self-start"
              disabled={!checked || (needsEvidence && !evidence) || busy}
              onClick={handOver}
            >
              {id.paper.handBtn}
            </Button>
            <ErrorText>{error}</ErrorText>
          </Card>
        </>
      )}
    </div>
  );
}

function Runner({ data }: { data: InterviewResponse }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const ivId = data.interview.id;
  const editable = data.interview.canEdit;
  const n = data.questions.length;
  const ctx = useMemo(() => contextFor(data), [data]);
  // Data entry typing a paper sheet: every question on one page, numbered as on the printed sheet.
  const typing = data.interview.mode === 'paper' && editable;
  const back = typing ? '/input' : '/wawancara';

  // An unsynced backup on this device wins over the server copy (it is newer by construction).
  const [local, setLocal] = useState<Local>(
    () =>
      (editable ? readBackup(ivId) : null) ?? {
        answers: data.answers,
        flags: data.interview.status === 'submitted' ? data.qualityFlags : data.draft.flags,
        evidence: data.draft.evidence,
        evidenceNote: data.draft.evidenceNote,
        index: Math.min(data.draft.index, n),
      },
  );
  const [photos, setPhotos] = useState<Record<string, string[]>>(() => {
    const out: Record<string, string[]> = {};
    for (const p of data.photos) (out[p.questionKey] ??= []).push(p.id);
    return out;
  });
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [submitError, setSubmitError] = useState('');
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(local);
  useEffect(() => {
    latest.current = local;
  }, [local]);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!editable || !dirty.current) return true;
    setSaveState('saving');
    const sent = latest.current;
    try {
      await api(`/interviews/${ivId}/draft`, { method: 'PUT', body: sent });
      // Keep the cached interview in step with what the server now holds (bug 6 Nov): the screen reads this
      // cache when the enumerator comes back from another tab, and a stale copy showed empty answers that the
      // next autosave would then write over the saved ones.
      client.setQueryData<InterviewResponse>(['interview', ivId], (old) =>
        old
          ? {
              ...old,
              answers: sent.answers,
              draft: {
                flags: sent.flags,
                evidence: sent.evidence,
                evidenceNote: sent.evidenceNote,
                index: sent.index,
              },
            }
          : old,
      );
      if (latest.current === sent) {
        dirty.current = false;
        writeBackup(ivId, null);
      }
      setSaveState('server');
      return true;
    } catch {
      setSaveState('local');
      return false;
    }
  }, [client, editable, ivId]);

  const update = useCallback(
    (patch: Partial<Local>) => {
      if (!editable) {
        if ('index' in patch) setLocal((s) => ({ ...s, index: patch.index! }));
        return;
      }
      setLocal((s) => {
        const next = { ...s, ...patch };
        writeBackup(ivId, next);
        return next;
      });
      dirty.current = true;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [editable, flush, ivId],
  );

  // Resend edits kept on the device as soon as the connection returns, and retry while offline.
  useEffect(() => {
    if (saveState !== 'local') return;
    const retry = () => flush();
    window.addEventListener('online', retry);
    const every = setInterval(retry, 15_000);
    return () => {
      window.removeEventListener('online', retry);
      clearInterval(every);
    };
  }, [saveState, flush]);

  // Save pending edits when leaving the screen or hiding the app.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    if (editable && readBackup(ivId)) {
      dirty.current = true;
      // Resync a backup left from an earlier visit, outside the effect body.
      setTimeout(flush, 0);
    }
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, [editable, flush, ivId]);

  const issues = useMemo(() => checkAll(ctx, local.answers), [ctx, local.answers]);
  const needsEvidence = data.interview.channel !== 'face_to_face';
  const probs = problems(ctx, local.answers, { needsEvidence, hasEvidence: local.evidence }, issues);
  // Skip logic: only the questions asked on this path are numbered and navigated.
  const shown = useMemo(() => visibleQuestions(data.questions, local.answers), [data.questions, local.answers]);
  const m = shown.length;
  const index = Math.min(local.index, m);
  const go = (i: number) => {
    update({ index: Math.max(0, Math.min(m, i)) });
    window.scrollTo(0, 0);
  };
  const setAnswer = (key: string, patch: Partial<Answer>) =>
    update({ answers: { ...local.answers, [key]: { ...local.answers[key], ...patch } } });

  async function submit() {
    if (typing ? missingOnSheet.length : probs.count) {
      setSubmitError(id.interview.notReady);
      return;
    }
    if (!window.confirm(typing ? id.paper.submitAsk : id.interview.submitAsk)) return;
    setSubmitError('');
    dirty.current = true;
    if (!(await flush())) {
      setSubmitError(id.errors.network);
      return;
    }
    try {
      await api(`/interviews/${ivId}/submit`, { method: 'POST' });
      writeBackup(ivId, null);
      await Promise.all(
        ['interview', 'interviews', 'home', 'pipeline'].map((k) => client.invalidateQueries({ queryKey: [k] })),
      );
      navigate(back);
    } catch (e) {
      setSubmitError(e instanceof ApiError ? e.message : id.errors.generic);
    }
  }

  const keyState = (key: string) => {
    const q = data.questions.find((x) => x.key === key)!;
    if (probs.blocked.includes(key)) return 'bad';
    if (probs.missing.includes(key)) return 'empty';
    if (probs.reason.includes(key) || probs.confirm.includes(key) || probs.sameAs.includes(key)) return 'warn';
    return isEmpty(q, local.answers[key]) ? 'empty' : 'ok';
  };
  const DOT: Record<string, string> = {
    ok: 'border-[#dbe8f8] bg-[#dbe8f8]',
    warn: 'border-[#e0a35c] bg-warn-bg text-warn-fg',
    bad: 'border-[#d9822b] bg-[#fcd2b0] text-[#6b2600]',
    empty: 'border-[#b9c4da] bg-white',
  };
  const missingOnSheet = typing ? paperMissing(data.questions, local.answers) : [];
  const problemList = [
    probs.missing.length && id.interview.problems.missing(probs.missing.length),
    probs.blocked.length && id.interview.problems.blocked(probs.blocked.length),
    probs.reason.length && id.interview.problems.reason(probs.reason.length),
    probs.confirm.length && id.interview.problems.confirm(probs.confirm.length),
    probs.sameAs.length && id.interview.problems.sameAs(probs.sameAs.length),
    probs.evidence && id.interview.problems.evidence,
  ].filter(Boolean);
  const q = index < m ? shown[index] : null;
  const saveText = (
    <>
      {editable && saveState === 'saving' && id.interview.saving}
      {editable && saveState === 'server' && id.interview.savedServer}
      {editable && saveState === 'local' && id.interview.savedLocal}
    </>
  );

  if (typing) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-3 pb-6">
        <Link to={back} className="inline-flex min-h-10 items-center text-sm font-medium text-primary">
          ‹ {id.pipeline.inputTitle}
        </Link>
        <PersonaCard data={data} />
        <Card>
          <h1 className="font-semibold">{id.paper.entryTitle}</h1>
          <p className="text-sm text-muted">{id.paper.entryHint}</p>
        </Card>
        {shown.map((x) => (
          <QuestionCard
            key={x.key}
            q={x}
            index={data.questions.indexOf(x)}
            total={data.questions.length}
            data={data}
            answer={local.answers[x.key]}
            issues={issues[x.key]}
            editable
            paper
            photos={[]}
            onPhotos={() => undefined}
            onChange={(patch) => setAnswer(x.key, patch)}
          />
        ))}
        {missingOnSheet.length > 0 && (
          <p className="rounded-lg border border-[#e0a35c] bg-[#fdf6ec] px-3 py-2 text-sm text-warn-fg">
            {id.paper.missing(missingOnSheet.length)}
          </p>
        )}
        <ErrorText>{submitError && submitError !== id.interview.notReady ? submitError : ''}</ErrorText>
        <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-10 flex items-center justify-between gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_-4px_16px_rgba(29,52,95,0.08)] lg:bottom-4">
          <span role="status" className="flex-1 text-xs text-muted">
            {saveText}
          </span>
          <Button onClick={submit} aria-disabled={missingOnSheet.length > 0}>
            {id.paper.submit}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3 pb-6">
      <Link to="/wawancara" className="inline-flex min-h-10 items-center text-sm font-medium text-primary">
        ‹ {id.interview.back}
      </Link>
      <PersonaCard data={data} />

      <nav aria-label={id.interview.summary} className="flex gap-1.5 overflow-x-auto pb-1">
        {shown.map((x, i) => (
          <button
            key={x.key}
            type="button"
            onClick={() => go(i)}
            aria-label={`${id.interview.position(i + 1, m)}: ${x.label}`}
            aria-current={i === index ? 'step' : undefined}
            className={`min-w-9 flex-none rounded-full border px-2.5 py-1.5 text-sm ${DOT[keyState(x.key)]} ${i === index ? 'font-semibold ring-2 ring-primary' : ''}`}
          >
            {i + 1}
          </button>
        ))}
        <button
          type="button"
          onClick={() => go(m)}
          aria-current={index === m ? 'step' : undefined}
          className={`flex-none rounded-full border border-[#b9c4da] bg-white px-3 py-1.5 text-sm ${index === m ? 'font-semibold ring-2 ring-primary' : ''}`}
        >
          {id.interview.summaryBtn}
        </button>
      </nav>

      {q ? (
        <QuestionCard
          key={q.key}
          q={q}
          index={index}
          total={m}
          data={data}
          answer={local.answers[q.key]}
          issues={issues[q.key]}
          editable={editable}
          photos={photos[q.key] ?? []}
          onPhotos={(ids) => setPhotos((p) => ({ ...p, [q.key]: ids }))}
          onChange={(patch) => setAnswer(q.key, patch)}
        />
      ) : (
        <>
          <Card>
            <h2 className="font-semibold">{id.interview.summary}</h2>
            <ul className="flex flex-col">
              {shown.map((x, i) => (
                <li key={x.key}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    className="flex min-h-13 w-full items-center justify-between gap-3 border-t border-[#e6ebf4] py-2 text-left"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="text-sm font-medium">
                        {i + 1}. {x.label}
                      </span>
                      <span className="truncate text-sm text-muted">
                        {fmtAnswer(x, local.answers[x.key], id.interview.notAvailable)}
                      </span>
                    </span>
                    <AnswerBadge q={x} a={local.answers[x.key]} issues={issues[x.key]} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="font-semibold">{id.interview.quality}</h2>
            <p className="text-sm text-muted">{id.interview.qualityHint}</p>
            <div className="flex flex-wrap gap-2">
              {FLAGS.map((f) => {
                const on = local.flags.includes(f);
                return (
                  <label key={f} className="relative">
                    <input
                      type="checkbox"
                      className="peer absolute inset-0 opacity-0"
                      checked={on}
                      disabled={!editable}
                      onChange={() => update({ flags: on ? local.flags.filter((x) => x !== f) : [...local.flags, f] })}
                    />
                    <span className="flex min-h-10 cursor-pointer items-center rounded-full border border-[#e0a35c] bg-accent-soft px-3 text-sm peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink">
                      {id.interview.flags[f]}
                    </span>
                  </label>
                );
              })}
            </div>
          </Card>
          {needsEvidence && (
            <Card className={probs.evidence && editable ? 'border-2 border-[#e0a35c]' : ''}>
              <h2 className="font-semibold">{id.interview.evidence}</h2>
              <p className="text-sm text-muted">{id.interview.evidenceHint}</p>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 accent-primary"
                  checked={local.evidence}
                  disabled={!editable}
                  onChange={(e) => update({ evidence: e.target.checked })}
                />
                {id.interview.evidenceCheck}
              </label>
              <label htmlFor="evidence-note" className="text-sm font-medium text-muted">
                {id.interview.evidenceNote}
              </label>
              <input
                id="evidence-note"
                className="h-11 rounded-lg border border-[#b9c4da] px-3 disabled:bg-[#f4f6fa]"
                disabled={!editable}
                value={local.evidenceNote}
                onChange={(e) => update({ evidenceNote: e.target.value })}
              />
            </Card>
          )}
          {editable && problemList.length > 0 && (
            <p className="rounded-lg border border-[#e0a35c] bg-[#fdf6ec] px-3 py-2 text-sm text-warn-fg">
              <b>{id.interview.notReady}</b> {problemList.join(', ')}.
            </p>
          )}
          <ErrorText>{submitError && submitError !== id.interview.notReady ? submitError : ''}</ErrorText>
        </>
      )}

      <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-10 flex items-center justify-between gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_-4px_16px_rgba(29,52,95,0.08)] lg:bottom-4">
        {index > 0 ? (
          <Button variant="outline" onClick={() => go(index - 1)}>
            {id.interview.prevBtn}
          </Button>
        ) : (
          <span />
        )}
        <span role="status" className="flex-1 text-center text-xs text-muted">
          {editable && saveState === 'saving' && id.interview.saving}
          {editable && saveState === 'server' && id.interview.savedServer}
          {editable && saveState === 'local' && id.interview.savedLocal}
          {(!editable || saveState === 'idle') && (q ? id.interview.position(index + 1, m) : '')}
        </span>
        {q ? (
          <Button onClick={() => go(index + 1)}>
            {index === m - 1 ? id.interview.summaryBtn : id.interview.nextBtn}
          </Button>
        ) : (
          editable && (
            <Button onClick={submit} aria-disabled={probs.count > 0}>
              {id.interview.submit}
            </Button>
          )
        )}
      </div>
    </div>
  );
}
