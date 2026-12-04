// Audit Data (SPEC 5.7): linimasa per record, temuan tim, hasil pengungkapan, komitmen per peran.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { Answer, Question } from '../../shared/validation';
import { ModeComparison, type ModeStats } from '../components/ModeComparison';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, getViewTeam } from '../lib/api';
import { fmtAnswer, time } from '../lib/format';
import { POLL_MS, useHome, useMe } from '../lib/session';
import StagePage from './StagePage';

interface Version {
  id: string;
  versionNo: number;
  value: Answer;
  actorId: string | null;
  actorName: string | null;
  actorRole: string;
  changeType: string;
  note: string | null;
  createdAt: string;
  isInjected?: boolean;
}

interface AuditRecord {
  id: string;
  key: string;
  versions: Version[];
}

interface Finding {
  id: string;
  record_id: string;
  suspected_stage: string;
  error_type: string;
  cause: string;
  prevention: string | null;
  author: string | null;
}

interface Commitment {
  id: string;
  role: string;
  text: string;
  rating: number | null;
  author: string | null;
}

interface RevealInjection {
  id: string;
  type: string;
  trigger: string;
  interviewId: string | null;
  questionKey: string | null;
  recordIds: string[];
  caught: boolean | null;
  found: boolean;
}

interface AuditResponse {
  phase: string;
  revealed: boolean;
  findingsSubmittedAt: string | null;
  canWork: boolean;
  questions: Question[];
  interviews: { id: string; persona: string; enumerator: string | null; records: AuditRecord[] }[];
  findings: Finding[];
  commitments: Commitment[];
  reveal: null | {
    injections: RevealInjection[];
    precision: number | null;
    recall: number | null;
    caught: number;
    catchable: number;
    modes?: ModeStats[];
  };
}

const fieldCls =
  'w-full rounded-lg border border-[#b9c4da] bg-white px-3 text-ink outline-none focus:ring-2 focus:ring-primary';
const pctText = (v: number | null) => (v == null ? '—' : `${Math.round(v * 100)}%`);

function Kpi({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col rounded-lg bg-[#f4f6fa] px-3 py-2">
      <span className="text-xl font-semibold">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

function Timeline({ q, record, revealed }: { q: Question; record: AuditRecord | undefined; revealed: boolean }) {
  if (!record?.versions.length) return <p className="text-sm text-muted">{id.audit.noHistory}</p>;
  const shownValues = record.versions.map((v) => {
    const val = fmtAnswer(q, v.value, id.interview.notAvailable);
    return val === '—' ? id.audit.empty : val;
  });
  return (
    <ol className="flex flex-col">
      {record.versions.map((v, i) => {
        const shown = shownValues[i];
        const changed = i > 0 && shown !== shownValues[i - 1];
        const who =
          v.actorName ?? (v.actorRole === 'system' ? id.audit.system : (id.roles[v.actorRole] ?? v.actorRole));
        const injected = revealed && v.isInjected;
        return (
          <li key={v.id} className="relative flex gap-3 pb-4 last:pb-0">
            <span
              aria-hidden="true"
              className={`mt-1.5 size-3 flex-none rounded-full ${injected ? 'bg-[#d9822b]' : v.changeType === 'handoff' ? 'bg-[#9aa7c2]' : 'bg-primary'}`}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-sm font-medium">
                  {who}
                  {v.actorName && v.actorRole !== 'system' ? ` (${id.roles[v.actorRole] ?? v.actorRole})` : ''} ·{' '}
                  {id.audit.actions[v.changeType] ?? v.changeType}
                </span>
                <span className="text-xs text-muted">{time(v.createdAt)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-sm ${changed ? 'border border-[#e0a35c] bg-[#fdf6ec] font-medium' : 'bg-[#f4f6fa]'}`}
                >
                  {shown}
                </span>
                {changed && <Pill tone="warn">{id.audit.changedPill}</Pill>}
                {injected && <Pill tone="warn">{id.audit.injectedPill}</Pill>}
              </div>
              {v.note && v.changeType !== 'injected' && <span className="text-xs text-muted">{v.note}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function FindingForm({ recordId, onDone }: { recordId: string | undefined; onDone: () => void }) {
  const [stage, setStage] = useState('wawancara');
  const [errorType, setErrorType] = useState('unit');
  const [cause, setCause] = useState('');
  const [prevention, setPrevention] = useState('');
  const add = useMutation({
    mutationFn: () => api('/audit/findings', { body: { recordId, stage, errorType, cause, prevention } }),
    onSuccess: () => {
      setCause('');
      setPrevention('');
      onDone();
    },
  });
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium text-muted">
          {id.audit.stage}
          <select className={`${fieldCls} h-11`} value={stage} onChange={(e) => setStage(e.target.value)}>
            {Object.entries(id.audit.stages).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-muted">
          {id.audit.type}
          <select className={`${fieldCls} h-11`} value={errorType} onChange={(e) => setErrorType(e.target.value)}>
            {Object.entries(id.audit.types).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm font-medium text-muted">
        {id.audit.cause}
        <input
          className={`${fieldCls} h-11 font-normal`}
          placeholder={id.audit.causePlaceholder}
          value={cause}
          onChange={(e) => setCause(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-muted">
        {id.audit.prevention}
        <input
          className={`${fieldCls} h-11 font-normal`}
          placeholder={id.audit.preventionPlaceholder}
          value={prevention}
          onChange={(e) => setPrevention(e.target.value)}
        />
      </label>
      <Button
        variant="outline"
        className="self-start"
        disabled={!recordId || !cause.trim() || add.isPending}
        onClick={() => add.mutate()}
      >
        {id.audit.add}
      </Button>
      <ErrorText>{add.error?.message}</ErrorText>
    </div>
  );
}

function CommitmentRow({
  role,
  c,
  editable,
  isFacilitator,
}: {
  role: string;
  c: Commitment | undefined;
  editable: boolean;
  isFacilitator: boolean;
}) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: () => api('/audit/commitments', { method: 'PUT', body: { text: draft } }),
    onSuccess: () => {
      setDraft(null);
      return client.invalidateQueries({ queryKey: ['audit'] });
    },
  });
  const rate = useMutation({
    mutationFn: (rating: number) =>
      api(`/facilitator/commitments/${c!.id}/rating`, { method: 'PUT', body: { rating } }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['audit'] }),
  });
  const fieldId = `cm-${role}`;
  return (
    <div className="flex flex-col gap-1.5 border-t border-line pt-3 first:border-t-0 first:pt-0">
      <label htmlFor={fieldId} className="text-sm font-medium">
        {id.roles[role]}
      </label>
      {editable ? (
        <>
          <textarea
            id={fieldId}
            rows={2}
            className="rounded-lg border border-[#b9c4da] px-3 py-2 text-ink"
            value={draft ?? c?.text ?? ''}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button
            variant="outline"
            className="self-start"
            disabled={draft == null || !draft.trim() || save.isPending}
            onClick={() => save.mutate()}
          >
            {id.audit.saveCommitment}
          </Button>
        </>
      ) : (
        <p id={fieldId} className="text-sm">
          {c?.text ?? <span className="text-muted">{id.audit.notWritten}</span>}
        </p>
      )}
      {c && (
        <span className="text-xs text-muted">
          {c.author ? id.audit.savedBy(c.author) : ''}
          {c.rating ? ` · ${id.audit.rating(c.rating)}` : ''}
        </span>
      )}
      {isFacilitator && c && (
        <div className="flex items-center gap-2">
          <span className="text-sm">{id.audit.rate}:</span>
          {[1, 2, 3, 4].map((v) => (
            <Button
              key={v}
              variant={c.rating === v ? 'primary' : 'outline'}
              className="min-w-11"
              onClick={() => rate.mutate(v)}
            >
              {v}
            </Button>
          ))}
        </div>
      )}
      <ErrorText>{save.error?.message || rate.error?.message}</ErrorText>
    </div>
  );
}

export default function Audit() {
  const team = getViewTeam();
  const me = useMe().data?.me;
  const home = useHome();
  const client = useQueryClient();
  const status = home.data?.stages.find((s) => s.key === 'audit')?.status;
  const locked = status === 'locked' && !(me?.role === 'facilitator' || me?.role === 'observer');
  const q = useQuery({
    queryKey: ['audit', team],
    queryFn: () => api<AuditResponse>('/audit' + (team ? `?code=${encodeURIComponent(team)}` : '')),
    enabled: !!status && !locked,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  const [pick, setPick] = useState<{ interview?: string; question?: string }>({});
  const refresh = () => client.invalidateQueries({ queryKey: ['audit'] });
  const remove = useMutation({
    mutationFn: (fid: string) => api(`/audit/findings/${fid}`, { method: 'DELETE' }),
    onSuccess: refresh,
  });
  const submit = useMutation({
    mutationFn: () => api('/audit/findings/submit', { method: 'POST' }),
    onSuccess: () => Promise.all([refresh(), client.invalidateQueries({ queryKey: ['home'] })]),
  });

  if (locked) return <StagePage stage="audit" />;
  const d = q.data;
  const header = (
    <div>
      <h1 className="text-2xl font-semibold lg:text-[28px]">{id.audit.title}</h1>
      <p className="mt-1 text-sm text-muted">{id.audit.lead}</p>
    </div>
  );
  if (!d)
    return (
      <div className="flex flex-col gap-4">
        {header}
        <ErrorText>{q.error?.message}</ErrorText>
      </div>
    );

  const questions = d.questions.filter((x) => x.answerType !== 'text');
  const interview = d.interviews.find((i) => i.id === pick.interview) ?? d.interviews[0];
  const question = questions.find((x) => x.key === pick.question) ?? questions[0];
  const record = interview?.records.find((r) => r.key === question?.key);
  const qLabel = (key: string | null) => d.questions.find((x) => x.key === key)?.label ?? key ?? '';
  const recordLabel = (rid: string) => {
    for (const iv of d.interviews) {
      const r = iv.records.find((x) => x.id === rid);
      if (r) return `${iv.persona} · ${qLabel(r.key)}`;
    }
    return rid;
  };
  const locate = (iv: string | null, key: string | null) => {
    setPick({ interview: iv ?? undefined, question: key ?? undefined });
    document.getElementById('audit-timeline')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const sent = !!d.findingsSubmittedAt;
  const editable = d.canWork && !sent && !d.revealed;
  const isSup = me?.role === 'pm_supervisor';

  return (
    <div className="flex flex-col gap-6">
      {header}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <section className="flex min-w-0 flex-1 flex-col gap-4">
          <Card>
            <div id="audit-timeline" className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{id.audit.timeline}</h2>
              <Pill tone={d.revealed ? 'warn' : 'soft'}>
                {d.revealed ? id.audit.afterReveal : id.audit.beforeReveal}
              </Pill>
            </div>
            {!d.interviews.length ? (
              <p className="text-sm text-muted">{id.audit.noInterviews}</p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-sm font-medium text-muted">
                    {id.audit.respondent}
                    <select
                      className={`${fieldCls} h-11`}
                      value={interview?.id}
                      onChange={(e) => setPick({ ...pick, interview: e.target.value })}
                    >
                      {d.interviews.map((iv) => (
                        <option key={iv.id} value={iv.id}>
                          {iv.persona}
                          {iv.enumerator ? ` · ${iv.enumerator}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-muted">
                    {id.audit.question}
                    <select
                      className={`${fieldCls} h-11`}
                      value={question?.key}
                      onChange={(e) => setPick({ ...pick, question: e.target.value })}
                    >
                      {questions.map((x) => (
                        <option key={x.key} value={x.key}>
                          {x.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {question && <Timeline q={question} record={record} revealed={d.revealed} />}
              </>
            )}
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{id.audit.findings}</h2>
              <Pill tone={sent ? 'ok' : 'soft'}>
                {sent ? id.audit.findingsSent : id.audit.findingsCount(d.findings.length)}
              </Pill>
            </div>
            {!d.findings.length && <p className="text-sm text-muted">{id.audit.noFindings}</p>}
            <ul className="flex flex-col gap-2">
              {d.findings.map((f) => (
                <li key={f.id} className="flex flex-col gap-0.5 rounded-lg bg-[#f4f6fa] px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <b className="text-sm font-medium">{recordLabel(f.record_id)}</b>
                    {editable && (
                      <button
                        type="button"
                        className="min-h-11 px-2 text-sm text-primary underline"
                        onClick={() => remove.mutate(f.id)}
                      >
                        {id.audit.remove}
                      </button>
                    )}
                  </div>
                  <span className="text-xs text-muted">
                    {id.audit.findingLine(id.audit.stages[f.suspected_stage], id.audit.types[f.error_type])}
                  </span>
                  <span className="text-sm">
                    {id.audit.cause}: {f.cause}
                  </span>
                  {f.prevention && (
                    <span className="text-sm">
                      {id.audit.prevention}: {f.prevention}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {editable && (
              <>
                <FindingForm recordId={record?.id} onDone={refresh} />
                {isSup ? (
                  <Button
                    className="self-start"
                    disabled={!d.findings.length || submit.isPending}
                    onClick={() => submit.mutate()}
                  >
                    {id.audit.submit}
                  </Button>
                ) : null}
                <p className="text-xs text-muted">{id.audit.submitHint}</p>
              </>
            )}
            <ErrorText>{remove.error?.message || submit.error?.message}</ErrorText>
          </Card>

          {d.reveal ? (
            <Card>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{id.audit.revealResult}</h2>
                <Pill tone="warn">{id.audit.injectedCount(d.reveal.injections.length)}</Pill>
              </div>
              {!d.reveal.injections.length ? (
                <p className="text-sm text-muted">{id.audit.noInjections}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {d.reveal.injections.map((i) => {
                    const persona = d.interviews.find((iv) => iv.id === i.interviewId)?.persona;
                    return (
                      <li key={i.id} className="flex flex-col gap-1.5 rounded-lg border border-line px-3 py-2">
                        <span className="text-sm font-medium">{id.audit.mutations[i.type] ?? i.type}</span>
                        <span className="text-xs text-muted">
                          {persona ? `${persona} · ` : ''}
                          {qLabel(i.questionKey)} · {id.pipeline.triggers[i.trigger]}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span>{id.audit.colQC}:</span>
                          <Pill tone={i.caught ? 'ok' : i.caught === false ? 'warn' : 'wait'}>
                            {i.caught ? id.audit.caught : i.caught === false ? id.audit.missed : id.audit.notCatchable}
                          </Pill>
                          <span>{id.audit.colFound}:</span>
                          <Pill tone={i.found ? 'ok' : 'warn'}>{i.found ? id.audit.found : id.audit.notFound}</Pill>
                        </div>
                        <button
                          type="button"
                          className="min-h-11 self-start text-sm text-primary underline"
                          onClick={() => locate(i.interviewId, i.questionKey)}
                        >
                          {id.audit.showRecord}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="grid grid-cols-3 gap-2">
                <Kpi value={pctText(d.reveal.precision)} label={id.audit.precision} />
                <Kpi value={pctText(d.reveal.recall)} label={id.audit.recall} />
                <Kpi
                  value={pctText(d.reveal.catchable ? d.reveal.caught / d.reveal.catchable : null)}
                  label={id.audit.qcCatch}
                />
              </div>
              {d.reveal.modes?.some((m) => m.mode === 'paper' && m.interviews > 0) && (
                <>
                  <h3 className="mt-2 font-semibold">{id.paper.compareTitle}</h3>
                  <p className="text-sm text-muted">{id.paper.compareLead}</p>
                  <ModeComparison modes={d.reveal.modes} />
                </>
              )}
            </Card>
          ) : (
            <Card>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{id.audit.reveal}</h2>
                <Pill tone="wait">{id.audit.waitingReveal}</Pill>
              </div>
              <p className="text-sm text-muted">{sent ? id.audit.waitFacilitator : id.audit.waitSubmit}</p>
            </Card>
          )}
        </section>

        <aside className="flex flex-col gap-4 lg:w-96 lg:flex-none">
          <Card>
            <h2 className="font-semibold">{id.audit.commitments}</h2>
            <p className="text-sm text-muted">{id.audit.commitmentsHint}</p>
            {id.audit.commitmentRoles.map((role) => (
              <CommitmentRow
                key={role}
                role={role}
                c={d.commitments.find((c) => c.role === role)}
                editable={d.canWork && me?.role === role}
                isFacilitator={me?.role === 'facilitator'}
              />
            ))}
          </Card>
        </aside>
      </div>
    </div>
  );
}
