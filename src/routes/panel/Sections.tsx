// Bagian panel fasilitator: kontrol fase, pantauan, injeksi, kartu inject, mode latihan (SPEC 5.8).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Card, ErrorText, Pill } from '../../components/ui';
import { id } from '../../i18n/id';
import { api, downloadFile, setViewTeam } from '../../lib/api';
import { time } from '../../lib/format';
import { POLL_MS } from '../../lib/session';
import { EVENT_PHASES, phaseStep, STATUS_TONE } from '../../lib/stages';
import { currentStage, useMonitor, useSetup } from './data';

export function PhaseControl() {
  const client = useQueryClient();
  const setup = useSetup();
  const phase = setup.data?.event.phase;
  const set = useMutation({
    mutationFn: (p: string) => api('/facilitator/phase', { body: { phase: p } }),
    onSuccess: () => client.invalidateQueries(),
  });
  return (
    <Card>
      <h2 className="font-semibold">
        {id.panel.phaseNow}: {phase ? id.phases[phase] : '…'}
      </h2>
      <ol className="flex flex-col gap-2">
        {EVENT_PHASES.map((p, i) => {
          const current = !!phase && phaseStep(phase) === i;
          const past = phase ? phaseStep(phase) > i : false;
          return (
            <li
              key={p}
              className={`flex flex-col gap-2 rounded-lg border px-3 py-3 sm:flex-row sm:items-center sm:justify-between ${current ? 'border-2 border-primary bg-active' : 'border-line'}`}
              aria-current={current ? 'step' : undefined}
            >
              <div className="flex min-w-0 gap-3">
                <span
                  className={`flex size-7 flex-none items-center justify-center rounded-full text-sm font-semibold ${current ? 'bg-primary text-white' : past ? 'bg-[#dbe8f8]' : 'border border-[#9aa7c2] text-muted'}`}
                >
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-col">
                  <b className="font-medium">{id.phases[p]}</b>
                  <span className="text-sm text-muted">{id.panel.phaseInfo[p]}</span>
                </div>
              </div>
              {!current && (
                <Button
                  variant="outline"
                  className="flex-none self-start sm:self-center"
                  disabled={set.isPending}
                  onClick={() => window.confirm(id.panel.phaseConfirm(id.phases[p])) && set.mutate(p)}
                >
                  {id.panel.setPhase}
                </Button>
              )}
            </li>
          );
        })}
      </ol>
      <ErrorText>{set.error?.message}</ErrorText>
    </Card>
  );
}

export function Monitor() {
  const q = useMonitor();
  const client = useQueryClient();
  const navigate = useNavigate();
  const reveal = useMutation({
    mutationFn: (code: string) => api(`/facilitator/teams/${code}/reveal`, { method: 'POST' }),
    onSuccess: () => client.invalidateQueries(),
  });
  const openAudit = useMutation({
    mutationFn: (code: string) => api(`/facilitator/teams/${code}/audit`, { method: 'POST' }),
    onSuccess: () => client.invalidateQueries(),
  });
  const open = (code: string) => {
    setViewTeam(code);
    client.removeQueries({ queryKey: ['home'] });
    navigate('/beranda');
  };
  const running = !!q.data && phaseStep(q.data.phase) === 1;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          {id.panel.phaseNow}: <b className="text-ink">{q.data ? id.phases[q.data.phase] : '…'}</b>
        </p>
        <Link to="/proyektor" className="min-h-11 py-2 text-sm text-primary underline">
          {id.panel.projector}
        </Link>
      </div>
      <ErrorText>{q.error?.message || reveal.error?.message || openAudit.error?.message}</ErrorText>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {q.data?.teams.map((t) => {
          const stage = currentStage(t);
          const status = t.stages.find((s) => s.key === stage)?.status;
          return (
            <Card key={t.code}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                  <b className="font-semibold">{t.name}</b>
                  <span className="text-xs text-muted">
                    {t.cluster}
                    {t.instrument ? ` · ${t.instrument}` : ''}
                  </span>
                </div>
                {stage && status && <Pill tone={STATUS_TONE[status]}>{id.stages[stage].short}</Pill>}
              </div>
              <ul className="flex flex-col gap-0.5 text-sm">
                <li>{id.panel.joined(t.joined, t.members)}</li>
                <li>
                  {id.panel.records(t.records)} ·{' '}
                  <span className={t.openQueries ? 'font-medium text-warn-fg' : ''}>
                    {id.panel.queriesOpen(t.openQueries)}
                  </span>
                </li>
                <li className="text-xs text-muted">
                  {Object.entries(t.holders)
                    .map(([h, n]) => `${id.pipeline.holder[h] ?? h}: ${n}`)
                    .join(' · ') || '—'}
                </li>
                {t.dispatches > 0 && <li>{id.panel.decided(t.decided, t.dispatches)}</li>}
                {t.lastActivity && (
                  <li className="text-xs text-muted">{id.panel.lastActivity(time(t.lastActivity))}</li>
                )}
              </ul>
              <div className="flex flex-wrap items-center gap-2">
                {t.findingsSubmitted && <Pill tone="ok">{id.panel.findingsSent}</Pill>}
                {t.revealed ? (
                  <Pill tone="warn">{id.panel.revealed}</Pill>
                ) : t.auditOpen ? (
                  <Button
                    variant="outline"
                    disabled={reveal.isPending}
                    onClick={() => window.confirm(id.panel.revealConfirm(t.name)) && reveal.mutate(t.code)}
                  >
                    {id.panel.reveal}
                  </Button>
                ) : (
                  running && (
                    <Button
                      variant="outline"
                      disabled={openAudit.isPending}
                      onClick={() => window.confirm(id.panel.openAuditConfirm(t.name)) && openAudit.mutate(t.code)}
                    >
                      {id.panel.openAudit}
                    </Button>
                  )
                )}
                <Button variant="outline" onClick={() => open(t.code)}>
                  {id.panel.openTeam}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

interface InjectionTeam {
  code: string;
  name: string;
  cluster: string;
  instrument: string | null;
  rules: {
    id: string;
    trigger: string;
    type: string;
    question: string;
    n: number;
    status: string;
    firedAt: string | null;
  }[];
}

export function Injections() {
  const client = useQueryClient();
  const q = useQuery({
    queryKey: ['panelInjections'],
    queryFn: () => api<{ teams: InjectionTeam[]; balanced: boolean }>('/facilitator/injections'),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['panelInjections'] });
  const prepare = useMutation({
    mutationFn: () => api('/facilitator/injections/prepare', { method: 'POST' }),
    onSuccess: refresh,
  });
  const fire = useMutation({
    mutationFn: (ruleId: string) => api(`/facilitator/rules/${ruleId}/fire`, { method: 'POST' }),
    onSettled: refresh,
  });
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="max-w-xl text-sm text-muted">{id.panel.prepareHint}</p>
          {q.data && (
            <Pill tone={q.data.balanced ? 'ok' : 'warn'}>
              {q.data.balanced ? id.panel.balanced : id.panel.unbalanced}
            </Pill>
          )}
        </div>
        <Button className="self-start" disabled={prepare.isPending} onClick={() => prepare.mutate()}>
          {id.panel.prepare}
        </Button>
        <ErrorText>{q.error?.message || prepare.error?.message || fire.error?.message}</ErrorText>
      </Card>
      <div className="grid gap-3 lg:grid-cols-2">
        {q.data?.teams.map((t) => (
          <Card key={t.code}>
            <div className="flex flex-col">
              <b className="font-semibold">{t.name}</b>
              <span className="text-xs text-muted">
                {t.cluster}
                {t.instrument ? ` · ${t.instrument}` : ''}
              </span>
            </div>
            {!t.rules.length ? (
              <p className="text-sm text-muted">{id.panel.noRules}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {t.rules.map((r) => (
                  <li key={r.id} className="flex flex-col gap-1 border-t border-line pt-2 first:border-t-0 first:pt-0">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium">{id.audit.mutations[r.type] ?? r.type}</span>
                      <Pill tone={r.status === 'scheduled' ? 'wait' : 'warn'}>{id.panel.ruleStatus[r.status]}</Pill>
                    </div>
                    <span className="text-xs text-muted">
                      {r.question} · {id.pipeline.triggers[r.trigger]} · {id.panel.nth(r.n)}
                      {r.firedAt ? ` · ${time(r.firedAt)}` : ''}
                    </span>
                    {r.status === 'scheduled' && (
                      <Button
                        variant="outline"
                        className="self-start"
                        disabled={fire.isPending}
                        onClick={() => window.confirm(id.panel.fireConfirm) && fire.mutate(r.id)}
                      >
                        {id.panel.fire}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

interface CardDispatch {
  id: string;
  decision_choice: number | null;
  decision_note: string | null;
  rating: number | null;
  code: string;
  name: string;
}

export function Cards() {
  const client = useQueryClient();
  const q = useQuery({
    queryKey: ['facCards'],
    queryFn: () =>
      api<{ cards: { id: string; key: string; title: string; choices: string[]; dispatches: CardDispatch[] }[] }>(
        '/facilitator/cards',
      ),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['facCards'] });
  const send = useMutation({
    mutationFn: (key: string) => api(`/facilitator/cards/${key}/send`, { body: { teams: 'all' } }),
    onSuccess: refresh,
  });
  const rate = useMutation({
    mutationFn: ({ dispatch, rating }: { dispatch: string; rating: number }) =>
      api(`/facilitator/dispatches/${dispatch}/rating`, { method: 'PUT', body: { rating } }),
    onSuccess: refresh,
  });
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{id.panel.cardsLead}</p>
      <ErrorText>{q.error?.message || send.error?.message || rate.error?.message}</ErrorText>
      {q.data?.cards.map((k) => (
        <Card key={k.key}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="font-semibold">{k.title}</h2>
            <Button variant="outline" disabled={send.isPending} onClick={() => send.mutate(k.key)}>
              {id.decisions.sendAll} ({k.dispatches.length})
            </Button>
          </div>
          {k.dispatches.length > 0 && (
            <ul className="flex flex-col gap-2">
              {k.dispatches.map((d) => (
                <li key={d.id} className="flex flex-col gap-1 border-t border-line pt-2 first:border-t-0 first:pt-0">
                  <b className="text-sm font-medium">{d.name}</b>
                  {d.decision_choice == null ? (
                    <span className="text-sm text-muted">{id.panel.notDecided}</span>
                  ) : (
                    <>
                      <span className="text-sm">
                        {k.choices[d.decision_choice]}
                        {d.decision_note ? ` · ${d.decision_note}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{id.decisions.rate}:</span>
                        {[1, 2, 3, 4].map((v) => (
                          <Button
                            key={v}
                            variant={d.rating === v ? 'primary' : 'outline'}
                            className="min-w-11"
                            onClick={() => rate.mutate({ dispatch: d.id, rating: v })}
                          >
                            {v}
                          </Button>
                        ))}
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      ))}
    </div>
  );
}

export function Practice() {
  const client = useQueryClient();
  const setup = useSetup();
  const code = setup.data?.event.joinCode ?? '';
  const [confirm, setConfirm] = useState('');
  const reset = useMutation({
    mutationFn: () => api('/facilitator/reset', { body: { confirm } }),
    onSuccess: () => {
      setConfirm('');
      return client.invalidateQueries();
    },
  });
  const exp = useMutation({ mutationFn: () => downloadFile('/facilitator/export.csv', 'data-event.csv') });
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <Card className="lg:flex-1">
        <h2 className="font-semibold">{id.panel.tabs.latihan}</h2>
        <p className="text-sm text-muted">{id.panel.practiceLead}</p>
        <label className="flex flex-col gap-1 text-sm font-medium text-muted">
          {id.panel.practiceConfirm(code)}
          <input
            className="h-11 rounded-lg border border-[#b9c4da] px-3 text-base text-ink uppercase"
            value={confirm}
            autoComplete="off"
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>
        <Button
          className="self-start"
          disabled={!code || confirm.trim().toUpperCase() !== code || reset.isPending}
          onClick={() => reset.mutate()}
        >
          {id.panel.practiceButton}
        </Button>
        {reset.isSuccess && <p className="text-sm">{id.panel.practiceDone}</p>}
        <ErrorText>{reset.error?.message}</ErrorText>
      </Card>
      <Card className="lg:w-96">
        <h2 className="font-semibold">{id.panel.exportTitle}</h2>
        <Button variant="outline" className="self-start" disabled={exp.isPending} onClick={() => exp.mutate()}>
          {id.panel.exportAll}
        </Button>
        <Link to="/skor" className="min-h-11 py-2 text-sm text-primary underline">
          {id.scores.title}
        </Link>
        <Link to="/fasilitator/cetak" className="min-h-11 py-2 text-sm text-primary underline">
          {id.printPack.nav}
        </Link>
        <Link to="/fasilitator/observasi" className="min-h-11 py-2 text-sm text-primary underline">
          {id.obsSummary.nav}
        </Link>
        <ErrorText>{exp.error?.message}</ErrorText>
      </Card>
    </div>
  );
}
