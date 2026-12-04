// Halaman Input Data dan Quality Control: antrean wawancara yang dipegang peran ini, lalu panel tinjauan.
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ReviewPanel, type ReviewMode } from '../components/review';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, getViewTeam } from '../lib/api';
import { time } from '../lib/format';
import { POLL_MS, useHome, useMe } from '../lib/session';
import type { StageKey } from '../lib/types';
import StagePage from './StagePage';

export interface PipelineItem {
  id: string;
  holder: string;
  mode: 'app' | 'paper';
  persona: string;
  enumerator: string;
  records: number;
  changed: number;
  verified: number;
  flagged: number;
  approved: number;
  openQueries: number;
}

/** Paper sheets not typed in yet (keputusan 4 Nov). */
export interface PaperSheet {
  id: string;
  persona: string;
  enumerator: string;
  handedAt: string | null;
  withDataEntry: boolean;
  typed: number;
}

function usePipeline() {
  const team = getViewTeam();
  return useQuery({
    queryKey: ['pipeline', team],
    queryFn: () =>
      api<{ interviews: PipelineItem[]; sheets: PaperSheet[] }>(
        '/pipeline' + (team ? `?code=${encodeURIComponent(team)}` : ''),
      ),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function Queue({ holder, mode }: { holder: string; mode: ReviewMode }) {
  const list = usePipeline();
  const [selected, setSelected] = useState<string | null>(null);
  if (list.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (list.isError) return <ErrorText>{list.error.message}</ErrorText>;
  const mine = list.data.interviews.filter((i) => i.holder === holder);
  const others = list.data.interviews.filter((i) => i.holder !== holder);
  const current = mine.find((i) => i.id === selected)?.id ?? mine[0]?.id;

  const item = (i: PipelineItem, active: boolean) => (
    <li key={i.id}>
      <button
        type="button"
        onClick={() => setSelected(i.id)}
        aria-current={active ? 'true' : undefined}
        className={`flex w-full flex-col gap-1 rounded-xl border bg-white p-3 text-left ${active ? 'border-2 border-primary' : 'border-line'}`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="font-medium">{i.persona}</span>
          <span className="flex gap-1">
            {i.mode === 'paper' && <Pill tone="wait">{id.paper.mode.paper}</Pill>}
            <Pill tone={i.holder === holder ? 'run' : 'wait'}>{id.pipeline.holder[i.holder]}</Pill>
          </span>
        </span>
        <span className="text-xs text-muted">
          {i.enumerator} · {id.pipeline.stats(i.records, i.changed)}
        </span>
        {i.openQueries > 0 && <span className="text-xs text-warn-fg">{id.pipeline.openQueries(i.openQueries)}</span>}
      </button>
    </li>
  );

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <aside className="flex flex-col gap-3 lg:w-72 lg:flex-none">
        <h2 className="text-sm font-semibold text-muted">{id.pipeline.queue}</h2>
        {mine.length ? (
          <ul className="flex flex-col gap-2">{mine.map((i) => item(i, i.id === current))}</ul>
        ) : (
          <p className="text-sm text-muted">{id.pipeline.queueEmpty}</p>
        )}
        {others.length > 0 && (
          <>
            <h2 className="mt-2 text-sm font-semibold text-muted">{id.pipeline.others}</h2>
            <ul className="flex flex-col gap-2 opacity-80">{others.map((i) => item(i, false))}</ul>
          </>
        )}
      </aside>
      <section className="min-w-0 flex-1">
        {current && <ReviewPanel key={current} interviewId={current} mode={mode} />}
      </section>
    </div>
  );
}

/** Data entry types the sheets handed over by paper enumerators, from the interview stage on. */
function PaperSheets() {
  const list = usePipeline();
  const navigate = useNavigate();
  const me = useMe().data?.me;
  const sheets = list.data?.sheets ?? [];
  if (!sheets.length) return null;
  return (
    <Card>
      <h2 className="font-semibold">{id.paper.sheetsTitle}</h2>
      <p className="text-sm text-muted">{id.paper.sheetsLead}</p>
      <ul className="flex flex-col">
        {sheets.map((x) => (
          <li
            key={x.id}
            className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6ebf4] py-2 first:border-t-0"
          >
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{x.persona}</span>
              <span className="text-xs text-muted">
                {x.enumerator}
                {x.handedAt ? ` · ${time(x.handedAt)}` : ''}
                {x.typed > 0 ? ` · ${id.paper.typed(x.typed)}` : ''}
              </span>
            </span>
            {!x.withDataEntry ? (
              <Pill tone="wait">{id.paper.withEnumerator}</Pill>
            ) : me?.role === 'data_entry' ? (
              <Button onClick={() => navigate(`/wawancara/${x.id}`)}>
                {x.typed > 0 ? id.paper.continueBtn : id.paper.typeBtn}
              </Button>
            ) : (
              <Pill tone="run">{id.pipeline.holder.data_entry}</Pill>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function StageScreen({
  stage,
  title,
  lead,
  holder,
  mode,
  extra,
}: {
  stage: StageKey;
  title: string;
  lead: string;
  holder: string;
  mode: ReviewMode;
  extra?: ReactNode;
}) {
  const home = useHome();
  const status = home.data?.stages.find((s) => s.key === stage)?.status;
  if (status === 'locked')
    return (
      <div className="flex flex-col gap-4">
        {extra}
        <StagePage stage={stage} />
      </div>
    );
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold lg:text-[28px]">{title}</h1>
        <p className="mt-1 text-sm text-muted">{lead}</p>
      </div>
      {extra}
      {status ? <Queue holder={holder} mode={mode} /> : <Card>{id.status.checking}</Card>}
    </div>
  );
}

export function InputPage() {
  return (
    <StageScreen
      stage="input"
      title={id.pipeline.inputTitle}
      lead={id.pipeline.inputLead}
      holder="data_entry"
      mode="input"
      extra={<PaperSheets />}
    />
  );
}

export function QCPage() {
  return <StageScreen stage="qc" title={id.pipeline.qcTitle} lead={id.pipeline.qcLead} holder="qc_officer" mode="qc" />;
}
