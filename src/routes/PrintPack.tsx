// Cadangan kertas (SPEC 9): kartu persona, lembar catatan, dan checklist untuk dicetak bila aplikasi bermasalah.
import { useQuery } from '@tanstack/react-query';
import { Navigate, useSearchParams } from 'react-router';
import { Button, ErrorText } from '../components/ui';
import { id } from '../i18n/id';
import { api } from '../lib/api';
import { nf, unitLabel } from '../lib/format';
import { useMe } from '../lib/session';

interface PrintQuestion {
  key: string;
  label: string;
  text: string;
  answerType: string;
  unitOptions: string[];
  options: string[];
  referencePeriod: string | null;
  probeHints: string[];
  showIf: { any: { q: string; in: number[] }[] } | null;
}

interface KeyValue {
  amount?: number | null;
  unit?: string;
  period?: string | null;
  choice?: number | null;
  text?: string;
  na?: boolean;
}

interface PrintSurvey {
  key: string;
  title: string;
  cluster: string;
  period: string;
  prevLabel: string;
  teams: string[];
  questions: PrintQuestion[];
  personas: {
    key: string;
    name: string;
    profile: string | null;
    channel: string;
    difficulty: number;
    reserve: boolean;
    answerKey: Record<string, KeyValue>;
    clarifications: Record<string, string>;
    prior: Record<string, number | null>;
  }[];
}

interface PrintData {
  event: { name: string; joinCode: string };
  checklist: { id: string; role: string; text: string }[];
  witness: { id: string; text: string; group?: string }[];
  surveys: PrintSurvey[];
}

const KINDS = ['persona', 'lembar', 'checklist'] as const;
const CHOICE = ['choice', 'scale5', 'multi_choice'];
const box = '☐';

function answerText(q: PrintQuestion, v: KeyValue | undefined): string {
  if (!v) return '—';
  if (v.na) return id.printPack.notAvailable;
  if (v.text != null) return v.text;
  if (CHOICE.includes(q.answerType)) return v.choice != null ? (q.options[v.choice] ?? '—') : '—';
  if (v.amount == null) return '—';
  const n =
    q.answerType === 'price' ? `Rp${nf(v.amount, 0)}` : q.answerType === 'percent' ? `${nf(v.amount)}%` : nf(v.amount);
  return [n, v.unit ? unitLabel(v.unit) : '', v.period ?? ''].filter(Boolean).join(' ');
}

function priorText(q: PrintQuestion, n: number | null): string {
  if (n == null) return '—';
  if (CHOICE.includes(q.answerType)) return q.options[n] ?? '—';
  return q.answerType === 'price' ? `Rp${nf(n, 0)}` : nf(n);
}

function PersonaCards({ s }: { s: PrintSurvey }) {
  return (
    <>
      {s.personas.map((p) => (
        <section
          key={p.key}
          className="flex break-inside-avoid flex-col gap-2 rounded-xl border-2 border-ink bg-white p-4 print:mb-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <b className="text-lg font-semibold">{p.name}</b>
            <span className="text-xs">
              {id.printPack.forActor}
              {p.reserve ? ` · ${id.printPack.reserve}` : ''}
            </span>
          </div>
          <span className="text-sm">
            {s.title} · {id.plan.channels[p.channel] ?? p.channel} · {id.printPack.difficulty(p.difficulty)}
          </span>
          {p.profile && <span className="text-sm text-muted">{p.profile}</span>}
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="py-1 pr-2 font-medium">{id.audit.question}</th>
                <th className="py-1 pr-2 font-medium">{id.printPack.answers}</th>
                <th className="py-1 font-medium">{id.printPack.prev(s.prevLabel)}</th>
              </tr>
            </thead>
            <tbody>
              {s.questions.map((q) => (
                <tr key={q.key} className="border-b border-line align-top">
                  <td className="py-1 pr-2">{q.label}</td>
                  <td className="py-1 pr-2 font-medium">{answerText(q, p.answerKey[q.key])}</td>
                  <td className="py-1">{priorText(q, p.prior[q.key])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {Object.keys(p.clarifications).length > 0 && (
            <div className="text-sm">
              <b className="font-medium">{id.printPack.clarifications}</b>
              <ul className="list-disc pl-5">
                {Object.entries(p.clarifications).map(([k, v]) => (
                  <li key={k}>{v}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ))}
    </>
  );
}

function NoteSheet({ s, eventName }: { s: PrintSurvey; eventName: string }) {
  return (
    <section className="flex break-after-page flex-col gap-3 bg-white p-4 print:p-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-lg font-semibold">{s.title}</b>
        <span className="text-xs text-muted">
          {eventName} · {s.period}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
        {id.printPack.sheetFields.map((f) => (
          <span key={f} className="border-b border-ink pb-1">
            {f}:
          </span>
        ))}
      </div>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-ink text-left">
            <th className="w-8 py-1 font-medium">{id.printPack.no}</th>
            <th className="py-1 pr-2 font-medium">{id.printPack.question}</th>
            <th className="w-32 py-1 pr-2 font-medium">{id.printPack.unitPeriod}</th>
            <th className="w-40 py-1 pr-2 font-medium">{id.printPack.answer}</th>
            <th className="w-36 py-1 font-medium">{id.printPack.note}</th>
          </tr>
        </thead>
        <tbody>
          {s.questions.map((q, i) => (
            <tr key={q.key} className="break-inside-avoid border-b border-ink align-top">
              <td className="py-2">{i + 1}</td>
              <td className="py-2 pr-2">
                {q.showIf && (
                  <span className="block text-xs font-medium">
                    {id.printPack.askIf(
                      q.showIf.any
                        .map((c) => {
                          const src = s.questions.find((x) => x.key === c.q);
                          return `${s.questions.indexOf(src!) + 1} = ${c.in.map((i) => src?.options[i]).join(' / ')}`;
                        })
                        .join(' atau '),
                    )}
                  </span>
                )}
                {q.text}
                {CHOICE.includes(q.answerType) && (
                  <span className="mt-1 block">
                    {q.options.map((o) => (
                      <span key={o} className="mr-3 inline-block">
                        {box} {o}
                      </span>
                    ))}
                  </span>
                )}
              </td>
              <td className="py-2 pr-2 text-xs">
                {q.unitOptions.map(unitLabel).join(' / ')}
                {q.referencePeriod ? ` · ${q.referencePeriod}` : ''}
              </td>
              <td className="py-2 pr-2" />
              <td className="py-2" />
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <b className="font-medium">{id.printPack.flags}:</b>
        {Object.values(id.interview.flags).map((f) => (
          <span key={f}>
            {box} {f}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-4 pt-4 text-xs">
        {['enumerator', 'data_entry', 'qc_officer'].map((r) => (
          <span key={r} className="border-t border-ink pt-1">
            {id.roles[r]} · {id.printPack.checked}
          </span>
        ))}
      </div>
    </section>
  );
}

function ChecklistSheet({ d }: { d: PrintData }) {
  const roles = ['pm_supervisor', 'enumerator', 'data_entry', 'qc_officer'];
  return (
    <section className="flex flex-col gap-4 bg-white p-4 print:p-0">
      <b className="text-lg font-semibold">{id.printPack.checklistTitle}</b>
      {roles.map((r) => (
        <div key={r} className="break-inside-avoid text-sm">
          <b className="font-medium">{id.roles[r]}</b>
          <ul>
            {d.checklist
              .filter((c) => c.role === r)
              .map((c) => (
                <li key={c.id}>
                  {box} {c.text}
                </li>
              ))}
          </ul>
        </div>
      ))}
      <b className="break-before-page pt-2 text-lg font-semibold">{id.printPack.witnessTitle}</b>
      <span className="border-b border-ink pb-1 text-sm">{id.printPack.interview}:</span>
      {[...new Set(d.witness.map((w) => w.group ?? ''))].map((g) => (
        <div key={g} className="flex flex-col gap-1">
          {g && <b className="text-sm font-semibold">{g}</b>}
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="py-1 pr-2 font-semibold">{id.printPack.witnessCols.indicator}</th>
                <th className="w-12 py-1 text-center font-semibold">{id.printPack.witnessCols.ya}</th>
                <th className="w-12 py-1 text-center font-semibold">{id.printPack.witnessCols.tidak}</th>
                <th className="w-16 py-1 text-center font-semibold">{id.printPack.witnessCols.na}</th>
                <th className="w-1/4 py-1 pl-2 font-semibold">{id.printPack.witnessCols.note}</th>
              </tr>
            </thead>
            <tbody>
              {d.witness
                .filter((w) => (w.group ?? '') === g)
                .map((w) => (
                  <tr key={w.id} className="border-b border-ink">
                    <td className="py-2 pr-2">{w.text}</td>
                    <td className="py-2 text-center">{box}</td>
                    <td className="py-2 text-center">{box}</td>
                    <td className="py-2 text-center">{box}</td>
                    <td className="py-2 pl-2" />
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ))}
      <span className="text-sm">{id.printPack.leading}: ________</span>
      <span className="text-sm">{id.printPack.neutral}: ________</span>
    </section>
  );
}

export default function PrintPack() {
  const me = useMe().data?.me;
  const [params, setParams] = useSearchParams();
  const kind = (KINDS as readonly string[]).includes(params.get('jenis') ?? '') ? params.get('jenis')! : 'persona';
  const survey = params.get('survei') ?? '';
  const q = useQuery({ queryKey: ['printPack'], queryFn: () => api<PrintData>('/facilitator/print') });
  if (me && me.role !== 'facilitator') return <Navigate to="/beranda" replace />;
  const d = q.data;
  const surveys = d?.surveys.filter((s) => !survey || s.key === survey) ?? [];
  const selectCls = 'h-11 rounded-lg border border-[#b9c4da] bg-white px-3 text-ink';
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold">{id.printPack.title}</h1>
          <p className="mt-1 text-sm text-muted">{id.printPack.lead}</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-muted">
            {id.printPack.kind}
            <select
              className={selectCls}
              value={kind}
              onChange={(e) => setParams({ jenis: e.target.value, ...(survey ? { survei: survey } : {}) })}
            >
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {id.printPack.kinds[k]}
                </option>
              ))}
            </select>
          </label>
          {kind !== 'checklist' && (
            <label className="flex flex-col gap-1 text-sm font-medium text-muted">
              {id.printPack.survey}
              <select
                className={selectCls}
                value={survey}
                onChange={(e) => setParams({ jenis: kind, ...(e.target.value ? { survei: e.target.value } : {}) })}
              >
                <option value="">{id.printPack.all}</option>
                {d?.surveys.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Button onClick={() => window.print()}>{id.printPack.print}</Button>
        </div>
      </div>
      <ErrorText>{q.error?.message}</ErrorText>
      {d && kind === 'persona' && (
        <div className="grid gap-4 lg:grid-cols-2 print:block">
          {surveys.map((s) => (
            <PersonaCards key={s.key} s={s} />
          ))}
        </div>
      )}
      {d && kind === 'lembar' && surveys.map((s) => <NoteSheet key={s.key} s={s} eventName={d.event.name} />)}
      {d && kind === 'checklist' && <ChecklistSheet d={d} />}
    </div>
  );
}
