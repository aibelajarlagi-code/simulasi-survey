// Setup event (SPEC 5.8): data event, bobot skor, impor peserta, survei per tim, cetak kode tim.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { assignTeams, isBlocking, readRoster } from '../../../shared/roster';
import { Button, Card, ErrorText, Pill, TextField } from '../../components/ui';
import { id } from '../../i18n/id';
import { api, getViewTeam, setViewTeam } from '../../lib/api';
import { issueText, useSetup, type SetupData } from './data';

const COMPONENTS = ['accuracy', 'qc_catch', 'probing', 'decisions', 'audit', 'commitment'];
const selectCls =
  'h-11 w-full rounded-lg border border-[#b9c4da] bg-white px-3 text-ink outline-none focus:ring-2 focus:ring-primary';

function EventForm({ data }: { data: SetupData['event'] }) {
  const client = useQueryClient();
  const [name, setName] = useState(data.name);
  const [date, setDate] = useState(data.eventDate);
  const [weights, setWeights] = useState<Record<string, string>>(
    Object.fromEntries(COMPONENTS.map((k) => [k, String(data.weights[k] ?? 1)])),
  );
  const save = useMutation({
    mutationFn: () =>
      api('/facilitator/event', {
        method: 'PUT',
        body: {
          name,
          eventDate: date,
          weights: Object.fromEntries(Object.entries(weights).map(([k, v]) => [k, Number(v.replace(',', '.'))])),
        },
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['panelSetup'] }),
  });
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">{id.panel.event}</h2>
        <Pill tone="soft">{id.panel.joinCode(data.joinCode)}</Pill>
      </div>
      <TextField id="ev-name" label={id.panel.eventName} value={name} onChange={(e) => setName(e.target.value)} />
      <TextField
        id="ev-date"
        label={id.panel.eventDate}
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-muted">{id.panel.weights}</legend>
        <p className="text-xs text-muted">{id.panel.weightsHint}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {COMPONENTS.map((k) => (
            <label key={k} className="flex flex-col gap-1 text-xs text-muted">
              {id.scores.components[k]}
              <input
                inputMode="decimal"
                className="h-11 rounded-lg border border-[#b9c4da] px-3 text-base text-ink"
                value={weights[k]}
                onChange={(e) => setWeights({ ...weights, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <Button disabled={save.isPending} onClick={() => save.mutate()}>
          {id.panel.save}
        </Button>
        {save.isSuccess && <span className="text-sm text-muted">{id.panel.saved}</span>}
      </div>
      <ErrorText>{save.error?.message}</ErrorText>
    </Card>
  );
}

function RosterImport({ phase }: { phase: string }) {
  const client = useQueryClient();
  const [csv, setCsv] = useState('');
  const read = csv ? readRoster(csv) : null;
  const plan = read ? assignTeams(read.rows) : null;
  const issues = [...(read?.issues ?? []), ...(plan?.issues ?? [])];
  const blocked = !read?.rows.length || issues.some(isBlocking);
  const go = useMutation({
    mutationFn: () => api<{ teams: number; participants: number }>('/facilitator/roster', { body: { csv } }),
    onSuccess: () => {
      setCsv('');
      if (getViewTeam()) setViewTeam(null);
      return client.invalidateQueries();
    },
  });
  const open = phase === 'setup';
  return (
    <Card>
      <h2 className="font-semibold">{id.panel.roster}</h2>
      <p className="text-sm text-muted">{id.panel.rosterHint}</p>
      {!open && <p className="text-sm text-warn-fg">{id.panel.rosterSetupOnly}</p>}
      <label className="flex flex-col gap-1 text-sm font-medium text-muted">
        {id.panel.chooseFile}
        <input
          type="file"
          accept=".csv,text/csv"
          disabled={!open}
          className="min-h-11 text-sm"
          onChange={async (e) => setCsv((await e.target.files?.[0]?.text()) ?? '')}
        />
      </label>
      {plan && read && read.rows.length > 0 && (
        <p className="text-sm font-medium">{id.panel.preview(read.rows.length, plan.teams.length)}</p>
      )}
      {issues.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-lg border border-[#e0a35c] bg-[#fdf6ec] px-3 py-2 text-sm text-warn-fg">
          {issues.slice(0, 12).map((i, k) => (
            <li key={k}>{issueText(i)}</li>
          ))}
          {issues.length > 12 && <li>…</li>}
        </ul>
      )}
      {plan && !blocked && (
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-2 text-primary">{id.panel.teams}</summary>
          <ol className="grid gap-2 sm:grid-cols-2">
            {plan.teams.map((t, i) => (
              <li key={i} className="rounded-lg bg-[#f4f6fa] px-3 py-2">
                <b className="font-medium">Tim {i + 1}</b>
                <span className="block text-xs text-muted">
                  {t.map((m) => `${m.name} (${id.roles[m.role]}${m.partner ? `, ${m.partner}` : ''})`).join(' · ')}
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
      <Button
        className="self-start"
        disabled={!open || blocked || go.isPending}
        onClick={() => window.confirm(id.panel.importConfirm) && go.mutate()}
      >
        {id.panel.import}
      </Button>
      {go.data && <p className="text-sm">{id.panel.imported(go.data.participants, go.data.teams)}</p>}
      <ErrorText>{go.error?.message}</ErrorText>
    </Card>
  );
}

function TeamSurveys({ data }: { data: SetupData }) {
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: ({ code, surveyKey }: { code: string; surveyKey: string }) =>
      api(`/facilitator/teams/${code}`, { method: 'PUT', body: { surveyKey } }),
    onSettled: () => client.invalidateQueries(),
  });
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">{id.panel.teams}</h2>
          <p className="text-sm text-muted">{id.panel.teamsHint}</p>
        </div>
        <Link to="/fasilitator/kartu" className="min-h-11 py-2 text-sm text-primary underline">
          {id.panel.printCodes}
        </Link>
      </div>
      <ul className="flex flex-col gap-3">
        {data.teams.map((t) => (
          <li key={t.code} className="flex flex-col gap-2 border-t border-line pt-3 first:border-t-0 first:pt-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <b className="font-medium">
                {t.name} · <span className="font-mono">{t.code}</span>
              </b>
              <span className="text-xs text-muted">
                {id.panel.joined(t.members.filter((m) => m.joined).length, t.members.length)}
              </span>
            </div>
            <label className="flex flex-col gap-1 text-xs text-muted">
              {id.panel.survey}
              <select
                className={selectCls}
                value={t.surveyKey}
                disabled={t.interviews > 0 || change.isPending}
                onChange={(e) => change.mutate({ code: t.code, surveyKey: e.target.value })}
              >
                {data.clusters.map((cl) => (
                  <optgroup key={cl.key} label={cl.name}>
                    {cl.instruments.map((i) => (
                      <option key={i.key} value={i.key}>
                        {i.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <span className="text-xs text-muted">
              {t.members.map((m) => `${m.name} (${id.roles[m.role]}${m.partner ? `, ${m.partner}` : ''})`).join(' · ')}
            </span>
          </li>
        ))}
      </ul>
      <ErrorText>{change.error?.message}</ErrorText>
    </Card>
  );
}

export default function Setup() {
  const q = useSetup();
  if (!q.data) return <ErrorText>{q.error?.message}</ErrorText>;
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <RosterImport phase={q.data.event.phase} />
        <TeamSurveys data={q.data} />
      </div>
      <div className="lg:w-96 lg:flex-none">
        <EventForm key={q.data.event.name + q.data.event.eventDate} data={q.data.event} />
      </div>
    </div>
  );
}
