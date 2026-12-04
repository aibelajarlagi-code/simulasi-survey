// Rencana Lapangan (SPEC 5.2). Supervisor menyusun dan mengonfirmasi; anggota lain membaca dan
// menandai checklist perannya sendiri.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, getViewTeam } from '../lib/api';
import { POLL_MS, useMe } from '../lib/session';
import type { Role } from '../lib/types';
import StagePage from './StagePage';

interface PlanData {
  objective: string;
  area: string;
  assignments: Record<string, string>;
  modes: Record<string, 'paper'>;
  risks: string[];
  riskNotes: string;
}

interface PlanResponse {
  phase: string;
  open: boolean;
  team: { code: string; name: string; cluster: string };
  instrument: { title: string | null; freq: string | null; period: string | null; respondentType: string | null };
  riskOptions: string[];
  personas: { key: string; name: string; profile: string; channel: string; difficulty: number }[];
  enumerators: { id: string; displayName: string }[];
  plan: PlanData & { saved: boolean; updatedAt: string | null; confirmedAt: string | null; confirmedBy: string | null };
  checklist: { id: string; role: Role; text: string; checkedBy: string | null; checkedAt: string | null }[];
  canEdit: boolean;
}

const time = (at: string) => new Date(at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const inputCls =
  'w-full rounded-lg border border-[#b9c4da] bg-white px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-primary disabled:bg-[#f4f6fa]';

export default function Plan() {
  const team = getViewTeam();
  const client = useQueryClient();
  const me = useMe().data?.me;
  /** Local edits; null means "show what the server has". Polling pauses while editing. */
  const [form, setForm] = useState<PlanData | null>(null);
  const [notice, setNotice] = useState('');
  const query = useQuery({
    queryKey: ['plan', team],
    queryFn: () => api<PlanResponse>('/plan' + (team ? `?code=${encodeURIComponent(team)}` : '')),
    refetchInterval: form ? false : POLL_MS,
    refetchIntervalInBackground: false,
  });
  const refresh = () =>
    Promise.all([client.invalidateQueries({ queryKey: ['plan'] }), client.invalidateQueries({ queryKey: ['home'] })]);

  const save = useMutation({
    mutationFn: (data: PlanData) => api('/plan', { method: 'PUT', body: data }),
    onSuccess: async () => {
      setForm(null);
      setNotice(id.plan.saved);
      await refresh();
    },
  });
  const confirm = useMutation({
    mutationFn: async (data: PlanData | null) => {
      if (data) await api('/plan', { method: 'PUT', body: data });
      return api('/plan/confirm', { method: 'POST' });
    },
    onSuccess: async () => {
      setForm(null);
      await refresh();
    },
  });
  const check = useMutation({
    mutationFn: ({ item, checked }: { item: string; checked: boolean }) =>
      api(`/plan/checks/${encodeURIComponent(item)}`, { method: 'PUT', body: { checked } }),
    onSettled: () => client.invalidateQueries({ queryKey: ['plan'] }),
  });

  if (query.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (query.isError) return <ErrorText>{query.error.message}</ErrorText>;
  const p = query.data;
  if (!p.open) return <StagePage stage="rencana" />;

  const { objective, area, assignments, modes, risks, riskNotes } = p.plan;
  const draft: PlanData = form ?? { objective, area, assignments, modes: modes ?? {}, risks, riskNotes };
  const edit = (patch: Partial<PlanData>) => {
    setNotice('');
    setForm({ ...draft, ...patch });
  };
  const editable = p.canEdit;
  const nameOf = (pid: string | undefined) => p.enumerators.find((e) => e.id === pid)?.displayName;
  const error = save.error?.message || confirm.error?.message || check.error?.message;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <section className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold lg:text-[28px]">{id.plan.title}</h1>
          <p className="mt-1 text-sm text-muted">{id.plan.lead}</p>
        </div>

        {p.plan.confirmedAt ? (
          <Card className="gap-1 border-active bg-active">
            <span className="font-semibold">
              {id.plan.confirmedBy(p.plan.confirmedBy ?? '', time(p.plan.confirmedAt))}
            </span>
          </Card>
        ) : (
          !editable && <p className="text-sm text-muted">{p.plan.saved ? id.plan.draftNote : id.plan.readOnly}</p>
        )}

        <Card>
          <h2 className="font-semibold">{id.plan.mission}</h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">{id.plan.cluster}</dt>
              <dd>{p.team.cluster}</dd>
            </div>
            <div>
              <dt className="text-muted">{id.plan.instrument}</dt>
              <dd>
                {p.instrument.title}
                {p.instrument.freq ? ` · ${p.instrument.freq}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-muted">{id.plan.period}</dt>
              <dd>{p.instrument.period}</dd>
            </div>
            <div>
              <dt className="text-muted">{id.plan.respondentType}</dt>
              <dd>{p.instrument.respondentType}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="objective" className="text-sm font-medium text-muted">
              {id.plan.objective}
            </label>
            {editable ? (
              <textarea
                id="objective"
                rows={3}
                className={inputCls}
                value={draft.objective}
                onChange={(e) => edit({ objective: e.target.value })}
              />
            ) : (
              <p id="objective">{draft.objective || id.plan.empty}</p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="area" className="text-sm font-medium text-muted">
              {id.plan.area}
            </label>
            {editable ? (
              <input
                id="area"
                className={`${inputCls} h-11`}
                placeholder={id.plan.areaPlaceholder}
                value={draft.area}
                onChange={(e) => edit({ area: e.target.value })}
              />
            ) : (
              <p id="area">{draft.area || id.plan.empty}</p>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold">{id.plan.assignments}</h2>
          <p className="text-sm text-muted">{id.paper.planHint}</p>
          <ul className="flex flex-col">
            {p.personas.map((r) => (
              <li
                key={r.key}
                className="flex flex-col gap-2 border-t border-[#e6ebf4] py-3 first:border-t-0 sm:flex-row sm:items-center"
              >
                <div className="flex-1">
                  <span className="font-medium">{r.name}</span>
                  <span className="text-sm text-muted"> · {r.profile}</span>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Pill tone="ok">{id.plan.channels[r.channel] ?? r.channel}</Pill>
                    <Pill tone="wait">{id.plan.difficulty(r.difficulty)}</Pill>
                    {!editable && draft.modes[r.key] === 'paper' && <Pill tone="run">{id.paper.mode.paper}</Pill>}
                  </div>
                </div>
                {editable && (
                  <select
                    aria-label={id.paper.modeFor(r.name)}
                    className={`${inputCls} h-11 sm:w-32`}
                    value={draft.modes[r.key] ?? 'app'}
                    onChange={(e) => {
                      const next = { ...draft.modes };
                      if (e.target.value === 'paper') next[r.key] = 'paper';
                      else delete next[r.key];
                      edit({ modes: next });
                    }}
                  >
                    <option value="app">{id.paper.mode.app}</option>
                    <option value="paper">{id.paper.mode.paper}</option>
                  </select>
                )}
                {editable ? (
                  <select
                    aria-label={id.plan.assignTo(r.name)}
                    className={`${inputCls} h-11 sm:w-48`}
                    value={draft.assignments[r.key] ?? ''}
                    onChange={(e) => edit({ assignments: { ...draft.assignments, [r.key]: e.target.value } })}
                  >
                    <option value="">{id.plan.unassigned}</option>
                    {p.enumerators.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.displayName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-sm">{nameOf(draft.assignments[r.key]) ?? id.plan.notAssigned}</span>
                )}
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="font-semibold">{id.plan.risks}</h2>
          {editable ? (
            <>
              <p className="text-sm text-muted">{id.plan.risksHint}</p>
              <div className="flex flex-wrap gap-2">
                {p.riskOptions.map((r) => {
                  const on = draft.risks.includes(r);
                  return (
                    <label key={r} className="relative">
                      <input
                        type="checkbox"
                        className="peer absolute inset-0 opacity-0"
                        checked={on}
                        onChange={() => edit({ risks: on ? draft.risks.filter((x) => x !== r) : [...draft.risks, r] })}
                      />
                      <span className="flex min-h-10 cursor-pointer items-center rounded-full border border-[#e0a35c] bg-accent-soft px-3 text-sm peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink">
                        {r}
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="risk-notes" className="text-sm font-medium text-muted">
                  {id.plan.riskNotes}
                </label>
                <textarea
                  id="risk-notes"
                  rows={2}
                  className={inputCls}
                  placeholder={id.plan.riskNotesPlaceholder}
                  value={draft.riskNotes}
                  onChange={(e) => edit({ riskNotes: e.target.value })}
                />
              </div>
            </>
          ) : (
            <>
              {draft.risks.length ? (
                <div className="flex flex-wrap gap-2">
                  {draft.risks.map((r) => (
                    <Pill key={r} tone="soft">
                      {r}
                    </Pill>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">{id.plan.noRisks}</p>
              )}
              {draft.riskNotes && <p className="text-sm">{draft.riskNotes}</p>}
            </>
          )}
        </Card>
      </section>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-22 lg:w-90 lg:flex-none">
        <Card>
          <h2 className="font-semibold">{id.plan.checklist}</h2>
          <p className="text-sm text-muted">{id.plan.checklistHint}</p>
          {(['enumerator', 'data_entry', 'qc_officer', 'pm_supervisor'] as Role[]).map((role) => {
            const items = p.checklist.filter((it) => it.role === role);
            if (!items.length) return null;
            const mine = me?.role === role && p.phase !== 'closed';
            return (
              <fieldset key={role} className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-semibold text-primary">{id.roles[role]}</legend>
                {items.map((it) => (
                  <label key={it.id} className={`flex items-start gap-3 text-sm ${mine ? 'cursor-pointer' : ''}`}>
                    <input
                      type="checkbox"
                      className="mt-0.5 size-5 flex-none accent-primary"
                      checked={!!it.checkedBy}
                      disabled={!mine || check.isPending}
                      onChange={(e) => check.mutate({ item: it.id, checked: e.target.checked })}
                    />
                    <span>
                      {it.text}
                      {it.checkedBy && (
                        <span className="block text-xs text-muted">{id.plan.checkedBy(it.checkedBy)}</span>
                      )}
                    </span>
                  </label>
                ))}
              </fieldset>
            );
          })}
        </Card>

        {editable && (
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              disabled={!form || save.isPending}
              onClick={() => form && save.mutate(form)}
            >
              {id.plan.save}
            </Button>
            <Button
              className="flex-1"
              disabled={confirm.isPending}
              onClick={() => window.confirm(id.plan.confirmAsk) && confirm.mutate(form)}
            >
              {id.plan.confirm}
            </Button>
          </div>
        )}
        {notice && (
          <p role="status" className="text-sm text-muted">
            {notice}
          </p>
        )}
        <ErrorText>{error}</ErrorText>
        <p className="text-xs text-muted">{id.app.dummyNote}</p>
      </aside>
    </div>
  );
}
