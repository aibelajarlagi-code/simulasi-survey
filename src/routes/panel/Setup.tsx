// Setup event: data event, bobot skor, impor peserta, survei dan persona per tim, cetak kode tim.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { assignTeams, isBlocking, readRoster, type SurveyCatalog } from '../../../shared/roster';
import { Button, Card, ErrorText, Pill, TextField } from '../../components/ui';
import { id } from '../../i18n/id';
import { api, getViewTeam, setViewTeam } from '../../lib/api';
import { issueText, useSetup, type SetupData } from './data';

const COMPONENTS = ['accuracy', 'probing'];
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

/** Surveys and their personas, for checking the CSV the same way the server does. */
const catalogOf = (data: SetupData): SurveyCatalog[] =>
  data.clusters.flatMap((c) => c.instruments.map((i) => ({ key: i.key, title: i.title, personas: i.personas })));

/**
 * "Ani (Lembaga A) [SPH] · Bu Sari / Pak Joko" for one member. `survey` is the survey the member's personas belong
 * to (their enumerator's); `own` is the member's own survey, shown only in groups of mixed surveys.
 */
function memberText(
  m: { name: string; partner: string | null },
  personas: { persona1: string | null; persona2: string | null } | null,
  survey: SurveyCatalog | undefined,
  own?: string,
) {
  const name = (k: string | null) => (k ? (survey?.personas.find((p) => p.key === k)?.name ?? k) : '—');
  return `${m.name}${m.partner ? ` (${m.partner})` : ''}${own ? ` [${own}]` : ''}${personas ? ` · ${name(personas.persona1)} / ${name(personas.persona2)}` : ''}`;
}

function RosterImport({ data }: { data: SetupData }) {
  const client = useQueryClient();
  const [csv, setCsv] = useState('');
  const catalog = catalogOf(data);
  const phase = data.event.phase;
  const read = csv ? readRoster(csv, catalog) : null;
  const plan = read ? assignTeams(read.rows, catalog) : null;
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
            {plan.teams.map((t) => {
              const survey = catalog.find((x) => x.key === t.survey);
              return (
                <li key={t.number} className="rounded-lg bg-[#f4f6fa] px-3 py-2">
                  <b className="font-medium">
                    Tim {t.number}
                    {t.mixed ? ' · Survei campuran' : survey ? ` · ${survey.title}` : ''}
                  </b>
                  <ol className="text-xs text-muted">
                    {t.members.map((m, k) => {
                      const n = t.members.length;
                      // A respondent's personas belong to the survey of the enumerator before them.
                      const owner = t.mixed ? catalog.find((x) => x.key === t.memberSurveys[(k - 1 + n) % n]) : survey;
                      const own = t.mixed ? catalog.find((x) => x.key === t.memberSurveys[k])?.title : undefined;
                      return <li key={m.line}>{memberText(m, t.personas?.[k] ?? null, owner, own)}</li>;
                    })}
                  </ol>
                </li>
              );
            })}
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

/** Survei dipilih dua tahap: nama survei (mis. SKDU), lalu jenisnya (mis. Perdagangan) bila survei itu punya beberapa. */
function SurveyPicker({
  data,
  name,
  value,
  disabled,
  onChange,
}: {
  data: SetupData;
  name: string;
  value: string;
  disabled: boolean;
  onChange: (surveyKey: string) => void;
}) {
  const all = data.clusters.flatMap((cl) => cl.instruments);
  // Keluarga survei = bagian kunci sebelum "-" (skdu-bank, skdu-jasa → skdu).
  const family = (key: string) => key.split('-')[0];
  const families = [...new Set(all.map((i) => family(i.key)))].map((f) => {
    const variants = all.filter((i) => family(i.key) === f);
    const common = variants.length > 1 ? variants[0].title.split(' ')[0] : variants[0].title;
    return { key: f, label: common, variants };
  });
  const current = families.find((f) => f.key === family(value)) ?? families[0];
  const strip = (title: string) => title.replace(new RegExp('^' + current.label + '\\s*'), '') || title;
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row">
      <select
        aria-label={id.panel.memberSurvey(name)}
        className={selectCls}
        value={current.key}
        disabled={disabled}
        onChange={(e) => onChange(families.find((f) => f.key === e.target.value)!.variants[0].key)}
      >
        {families.map((f) => (
          <option key={f.key} value={f.key}>
            {f.label}
          </option>
        ))}
      </select>
      {current.variants.length > 1 && (
        <select
          aria-label={id.panel.memberSurveyType(name)}
          className={selectCls}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        >
          {current.variants.map((v) => (
            <option key={v.key} value={v.key}>
              {strip(v.title)}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

interface DraftMember {
  /** Kunci nama di daftar peserta ("nama|lembaga"), kosong bila belum dipilih. */
  who: string;
  surveyKey: string;
}

const whoKey = (p: { name: string; partner: string | null }) => `${p.name}|${p.partner ?? ''}`;

/** Susunan kelompok: tiap kelompok berisi baris (nama, survei); fasilitator menentukan jumlah peserta dan kelompok. */
function GroupEditor({ data }: { data: SetupData }) {
  const client = useQueryClient();
  const pool = data.pool ?? [];
  const firstSurvey = data.clusters[0]?.instruments[0]?.key ?? '';
  const [groups, setGroups] = useState<DraftMember[][]>(() =>
    data.teams.map((t) => t.members.map((m) => ({ who: whoKey(m), surveyKey: m.survey ?? t.surveyKey }))),
  );
  const open = data.event.phase === 'setup';
  const used = new Set(groups.flat().map((m) => m.who));
  const joined = data.teams.reduce((n, t) => n + t.members.filter((m) => m.joined).length, 0);
  const valid = groups.length > 0 && groups.every((g) => g.length >= 2 && g.length <= 4 && g.every((m) => m.who));
  const save = useMutation({
    mutationFn: () =>
      api('/facilitator/groups', {
        method: 'PUT',
        body: {
          groups: groups.map((g) => ({
            members: g.map((m) => {
              const p = pool.find((x) => whoKey(x) === m.who)!;
              return { name: p.name, partner: p.partner, surveyKey: m.surveyKey };
            }),
          })),
        },
      }),
    onSuccess: () => {
      if (getViewTeam()) setViewTeam(null);
      return client.invalidateQueries();
    },
  });
  const edit = (gi: number, mi: number, patch: Partial<DraftMember>) =>
    setGroups((gs) => gs.map((g, i) => (i === gi ? g.map((m, k) => (k === mi ? { ...m, ...patch } : m)) : g)));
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
      {!open && <p className="text-sm text-muted">{id.panel.groupsLocked}</p>}
      <ul className="flex flex-col gap-4">
        {groups.map((g, gi) => (
          <li key={gi} className="flex flex-col gap-2 border-t border-line pt-3 first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between gap-2">
              <b className="font-medium">{id.panel.group(gi + 1)}</b>
              <Button
                variant="outline"
                className="min-h-11"
                disabled={!open}
                onClick={() => setGroups((gs) => gs.filter((_, i) => i !== gi))}
              >
                {id.panel.removeGroup}
              </Button>
            </div>
            {g.map((m, mi) => (
              <div key={mi} className="flex flex-col gap-1.5 rounded-lg bg-[#f4f7fc] p-2">
                <select
                  aria-label={id.panel.pickName(gi + 1, mi + 1)}
                  className={selectCls}
                  value={m.who}
                  disabled={!open}
                  onChange={(e) => edit(gi, mi, { who: e.target.value })}
                >
                  <option value="">{id.panel.pickNameEmpty}</option>
                  {pool
                    .filter((p) => p.name)
                    .map((p) => (
                      // Semua nama tampil; yang sudah dipakai di kelompok lain tidak bisa dipilih ganda.
                      <option key={whoKey(p)} value={whoKey(p)} disabled={used.has(whoKey(p)) && whoKey(p) !== m.who}>
                        {p.name}
                        {p.partner ? ` (${p.partner})` : ''}
                      </option>
                    ))}
                </select>
                <SurveyPicker
                  data={data}
                  name={m.who.split('|')[0] || id.panel.pickNameEmpty}
                  value={m.surveyKey}
                  disabled={!open}
                  onChange={(surveyKey) => edit(gi, mi, { surveyKey })}
                />
                <Button
                  variant="outline"
                  className="min-h-11 self-start"
                  disabled={!open}
                  onClick={() => setGroups((gs) => gs.map((x, i) => (i === gi ? x.filter((_, k) => k !== mi) : x)))}
                >
                  {id.panel.removeMember}
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              className="self-start"
              disabled={!open || g.length >= 4}
              onClick={() =>
                setGroups((gs) =>
                  gs.map((x, i) => (i === gi ? [...x, { who: '', surveyKey: x.at(-1)?.surveyKey ?? firstSurvey }] : x)),
                )
              }
            >
              {id.panel.addMember}
            </Button>
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        className="self-start"
        disabled={!open || groups.length >= 40}
        onClick={() =>
          setGroups((gs) => [
            ...gs,
            [
              { who: '', surveyKey: firstSurvey },
              { who: '', surveyKey: firstSurvey },
            ],
          ])
        }
      >
        {id.panel.addGroup}
      </Button>
      <p className="text-sm text-muted">{id.panel.groupsRules(used.size, pool.length)}</p>
      {joined > 0 && <p className="text-sm text-muted">{id.panel.groupsJoinedWarning(joined)}</p>}
      <Button className="self-start" disabled={!open || !valid || save.isPending} onClick={() => save.mutate()}>
        {id.panel.saveGroups}
      </Button>
      {save.isSuccess && <p className="text-sm">{id.panel.groupsSaved}</p>}
      <ErrorText>{save.error?.message}</ErrorText>
    </Card>
  );
}

export default function Setup() {
  const q = useSetup();
  if (!q.data) return <ErrorText>{q.error?.message}</ErrorText>;
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <RosterImport data={q.data} />
        <GroupEditor
          key={JSON.stringify(q.data.teams.map((t) => [t.code, t.members.map((m) => [m.name, m.survey])]))}
          data={q.data}
        />
      </div>
      <div className="lg:w-96 lg:flex-none">
        <EventForm key={q.data.event.name + q.data.event.eventDate} data={q.data.event} />
      </div>
    </div>
  );
}
