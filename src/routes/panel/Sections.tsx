// Bagian panel fasilitator: kontrol fase, pantauan, mode latihan.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Card, ErrorText, Pill } from '../../components/ui';
import { id } from '../../i18n/id';
import { api, downloadCsvParts, downloadFile, setViewTeam } from '../../lib/api';
import { time } from '../../lib/format';
import { EVENT_PHASES, isSessionPhase, phaseStep } from '../../lib/stages';
import { useMonitor, useSetup } from './data';

export function PhaseControl() {
  const client = useQueryClient();
  const setup = useSetup();
  const phase = setup.data?.event.phase;
  const round = setup.data?.event.round ?? 1;
  const max = setup.data?.event.maxRound ?? 3;
  const set = useMutation({
    mutationFn: (to: { phase: string; round?: number }) => api('/facilitator/phase', { body: to }),
    onSuccess: () => client.invalidateQueries(),
  });
  return (
    <div className="flex flex-col gap-4">
      {phase && isSessionPhase(phase) && (
        <Card className="border-2 border-primary">
          <h2 className="font-semibold">
            {id.panel.roundControl}: {id.phases[phase]} · {id.roundOf(round, max)}
          </h2>
          <p className="text-sm text-muted">{id.panel.roundHint(max)}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={round <= 1 || set.isPending}
              onClick={() => set.mutate({ phase, round: round - 1 })}
            >
              {id.panel.prevRound}
            </Button>
            <Button disabled={round >= max || set.isPending} onClick={() => set.mutate({ phase, round: round + 1 })}>
              {id.panel.nextRound}
            </Button>
          </div>
        </Card>
      )}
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
                    onClick={() => window.confirm(id.panel.phaseConfirm(id.phases[p])) && set.mutate({ phase: p })}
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
    </div>
  );
}

/** Facilitator override for one group's round (the group's observer normally moves it on). */
function TeamRound({ code, round, max }: { code: string; round: number; max: number }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (to: number) => api(`/facilitator/teams/${code}/round`, { body: { round: to } }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['panelMonitor'] }),
  });
  const btn =
    'flex size-11 items-center justify-center rounded-full border border-[#b9c4da] text-lg disabled:opacity-40';
  return (
    <span className="flex gap-1">
      <button
        type="button"
        className={btn}
        aria-label={id.panel.teamPrev}
        disabled={round <= 1 || set.isPending}
        onClick={() => set.mutate(round - 1)}
      >
        ‹
      </button>
      <button
        type="button"
        className={btn}
        aria-label={id.panel.teamNext}
        disabled={round >= max || set.isPending}
        onClick={() => set.mutate(round + 1)}
      >
        ›
      </button>
    </span>
  );
}

export function Monitor() {
  const q = useMonitor();
  const client = useQueryClient();
  const navigate = useNavigate();
  const open = (code: string) => {
    setViewTeam(code);
    client.removeQueries({ queryKey: ['home'] });
    navigate('/beranda');
  };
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
      <ErrorText>{q.error?.message}</ErrorText>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {q.data?.teams.map((t) => (
          <Card key={t.code}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col">
                <b className="font-semibold">{t.name}</b>
                <span className="text-xs text-muted">
                  {t.cluster}
                  {t.instrument ? ` · ${t.instrument}` : ''}
                </span>
              </div>
              {t.inProgress > 0 && <Pill tone="run">{id.home.inProgress(t.inProgress)}</Pill>}
            </div>
            <ul className="flex flex-col gap-0.5 text-sm">
              {q.data && isSessionPhase(q.data.phase) && (
                <li className="flex flex-wrap items-center gap-2">
                  <b>{id.panel.teamRound(t.round, t.members)}</b>
                  <TeamRound code={t.code} round={t.round} max={Math.max(3, t.members)} />
                </li>
              )}
              <li>{id.panel.joined(t.joined, t.members)}</li>
              <li>
                {id.home.submitted(t.submitted)} · {id.panel.records(t.records)}
              </li>
              <li>{id.panel.observations(t.observations)}</li>
              {t.lastActivity && <li className="text-xs text-muted">{id.panel.lastActivity(time(t.lastActivity))}</li>}
            </ul>
            <Button variant="outline" className="self-start" onClick={() => open(t.code)}>
              {id.panel.openTeam}
            </Button>
          </Card>
        ))}
      </div>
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

  const teams = setup.data?.teams ?? [];
  const people = teams.flatMap((t) =>
    t.members.map((m) => ({ id: m.id, label: m.partner ? `${m.name} (${m.partner})` : m.name })),
  );
  const [fillProgress, setFillProgress] = useState('');
  const fill = useMutation({
    // Satu kelompok per permintaan agar tiap permintaan tetap ringan.
    mutationFn: async () => {
      let total = 0;
      for (const [i, t] of teams.entries()) {
        setFillProgress(id.panel.demoFilling(i + 1, teams.length));
        total += (await api<{ interviews: number }>('/facilitator/demo/fill', { body: { team: t.code } })).interviews;
      }
      return total;
    },
    onSettled: () => {
      setFillProgress('');
      return client.invalidateQueries();
    },
  });
  const clear = useMutation({
    mutationFn: () => api<{ interviews: number }>('/facilitator/demo/clear', { body: {} }),
    onSuccess: () => client.invalidateQueries(),
  });
  const [who, setWho] = useState('');
  const resetOne = useMutation({
    mutationFn: () => api<{ name: string }>(`/facilitator/participants/${who}/reset`, { body: {} }),
    onSuccess: () => {
      setWho('');
      return client.invalidateQueries();
    },
  });
  // Per team, joined in the browser: keeps each request within the free plan's CPU limit.
  const exp = useMutation({
    mutationFn: async () => {
      const { teams } = await api<{ teams: { code: string }[] }>('/facilitator/monitor');
      await downloadCsvParts(
        teams.map((t) => `/facilitator/export.csv?team=${encodeURIComponent(t.code)}`),
        'data-event.csv',
      );
    },
  });
  const exportPeople = useMutation({
    mutationFn: () => downloadFile('/facilitator/participants.csv', 'data-peserta.csv'),
  });
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <div className="flex flex-col gap-4 lg:flex-1">
        <Card>
          <h2 className="font-semibold">{id.panel.demoTitle}</h2>
          <p className="text-sm text-muted">{id.panel.demoLead}</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!teams.length || fill.isPending || clear.isPending} onClick={() => fill.mutate()}>
              {id.panel.demoFill}
            </Button>
            <Button variant="outline" disabled={fill.isPending || clear.isPending} onClick={() => clear.mutate()}>
              {id.panel.demoClear}
            </Button>
          </div>
          {fill.isPending && <p className="text-sm">{fillProgress}</p>}
          {fill.isSuccess && <p className="text-sm">{id.panel.demoFilled(fill.data)}</p>}
          {clear.isSuccess && <p className="text-sm">{id.panel.demoCleared(clear.data.interviews)}</p>}
          <ErrorText>{fill.error?.message ?? clear.error?.message}</ErrorText>
        </Card>
        <Card>
          <h2 className="font-semibold">{id.panel.resetOneTitle}</h2>
          <p className="text-sm text-muted">{id.panel.resetOneLead}</p>
          <label className="flex flex-col gap-1 text-sm font-medium text-muted">
            {id.panel.resetOnePick}
            <select
              className="h-11 rounded-lg border border-[#b9c4da] bg-white px-3 text-base text-ink"
              value={who}
              onChange={(e) => setWho(e.target.value)}
            >
              <option value="">{id.panel.resetOneEmpty}</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant="outline"
            className="self-start"
            disabled={!who || resetOne.isPending}
            onClick={() => resetOne.mutate()}
          >
            {id.panel.resetOneButton}
          </Button>
          {resetOne.isSuccess && <p className="text-sm">{id.panel.resetOneDone(resetOne.data.name)}</p>}
          <ErrorText>{resetOne.error?.message}</ErrorText>
        </Card>
        <Card>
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
      </div>
      <Card className="lg:w-96">
        <h2 className="font-semibold">{id.panel.exportTitle}</h2>
        <Button variant="outline" className="self-start" disabled={exp.isPending} onClick={() => exp.mutate()}>
          {id.panel.exportAll}
        </Button>
        <Button
          variant="outline"
          className="self-start"
          disabled={exportPeople.isPending}
          onClick={() => exportPeople.mutate()}
        >
          {id.panel.exportPeople}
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
        <ErrorText>{exp.error?.message ?? exportPeople.error?.message}</ErrorText>
      </Card>
    </div>
  );
}
