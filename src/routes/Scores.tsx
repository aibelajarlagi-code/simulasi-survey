// Dasbor skor fasilitator (Tahap 6): skor per peserta dengan Sesi 1 vs Sesi 2, penghargaan individu, dan rekap per
// lembaga dan survei untuk analisis akhir. Tidak ada peringkat kelompok.
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { Button, Card, ErrorText } from '../components/ui';
import { id } from '../i18n/id';
import { api, downloadFile } from '../lib/api';
import { POLL_MS, useMe } from '../lib/session';

const COMPONENTS = ['accuracy', 'probing'] as const;
type Comp = (typeof COMPONENTS)[number];
type CompScores = Record<Comp, number | null>;
type BySession = Record<1 | 2, CompScores>;

interface Group {
  name: string;
  people: number;
  scores: CompScores;
  sessions: BySession;
  total: number | null;
}

interface ScoresResponse {
  weights: Partial<Record<Comp, number>>;
  individuals: {
    id: string;
    name: string;
    partner: string | null;
    teamCode: string;
    team: string;
    survey: string;
    scores: CompScores;
    sessions: BySession;
    total: number | null;
    detail: { answers: number; correct: number; observations: number };
  }[];
  partners: Group[];
  surveys: Group[];
  awards: {
    key: string;
    component: Comp;
    value: number | null;
    winners: { id: string; name: string; partner: string | null; team: string }[];
  }[];
}

const pct = (v: number | null | undefined) => (v == null ? '—' : `${Math.round(v * 100)}`);
const th = 'px-3 py-2 text-left text-xs font-medium text-muted';
const td = 'px-3 py-2 text-sm align-top';
type Sort = 'total' | 'team' | 'name';

/** One component: overall in bold, Sesi 1 and Sesi 2 below. */
function Cell({ all, s1, s2 }: { all: number | null; s1: number | null; s2: number | null }) {
  return (
    <>
      <b className="font-semibold">{pct(all)}</b>
      <span className="block text-xs whitespace-nowrap text-muted">{id.scores.perSession(pct(s1), pct(s2))}</span>
    </>
  );
}

function GroupCard({ title, groups }: { title: string; groups: Group[] }) {
  return (
    <Card>
      <h2 className="font-semibold">{title}</h2>
      <p className="text-sm text-muted">{id.scores.groupsHint}</p>
      <ul className="flex flex-col gap-3">
        {groups.map((g) => (
          <li key={g.name} className="flex flex-col gap-0.5 text-sm">
            <span className="flex items-baseline justify-between gap-2">
              <span>
                {g.name} <span className="text-xs text-muted">({id.scores.people(g.people)})</span>
              </span>
              <b className="font-semibold">{pct(g.total)}</b>
            </span>
            {COMPONENTS.map((k) => (
              <span key={k} className="text-xs text-muted">
                {id.scores.components[k]} {pct(g.scores[k])} ·{' '}
                {id.scores.perSession(pct(g.sessions[1][k]), pct(g.sessions[2][k]))}
              </span>
            ))}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function Scores() {
  const me = useMe().data?.me;
  const [sort, setSort] = useState<Sort>('total');
  const q = useQuery({
    queryKey: ['scores'],
    queryFn: () => api<ScoresResponse>('/facilitator/scores'),
    enabled: me?.role === 'facilitator',
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  const exp = useMutation({
    mutationFn: ({ kind, file }: { kind: string; file: string }) =>
      downloadFile(`/facilitator/scores.csv?kind=${kind}`, file),
  });
  if (me && me.role !== 'facilitator') return <Navigate to="/beranda" replace />;
  const d = q.data;
  const people = d
    ? sort === 'team'
      ? d.individuals
      : [...d.individuals].sort((a, b) =>
          sort === 'name' ? a.name.localeCompare(b.name, 'id') : (b.total ?? -1) - (a.total ?? -1),
        )
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold lg:text-[28px]">{id.scores.title}</h1>
        <p className="mt-1 text-sm text-muted">{id.scores.lead}</p>
      </div>
      <ErrorText>{q.error?.message}</ErrorText>
      {d && (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <section className="flex min-w-0 flex-1 flex-col gap-4">
            <Card className="p-0">
              <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-4">
                <div>
                  <h2 className="font-semibold">{id.scores.individuals}</h2>
                  <p className="text-sm text-muted">{id.scores.individualsHint}</p>
                </div>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-xs font-medium text-muted">{id.scores.sortBy}</span>
                  <select
                    className="h-11 rounded-lg border border-[#b9c4da] bg-white px-3 text-base"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as Sort)}
                  >
                    {(['total', 'team', 'name'] as const).map((k) => (
                      <option key={k} value={k}>
                        {id.scores.sorts[k]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse">
                  <thead>
                    <tr className="border-b border-line">
                      <th className={th}>{id.scores.person}</th>
                      {COMPONENTS.map((k) => (
                        <th key={k} className={th}>
                          {id.scores.components[k]}
                        </th>
                      ))}
                      <th className={th}>{id.scores.total}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {people.map((p) => (
                      <tr key={p.id} className="border-b border-line last:border-b-0">
                        <td className={td}>
                          <b className="font-medium">{p.name}</b>
                          <span className="block text-xs text-muted">
                            {[p.partner, p.survey, p.team].filter(Boolean).join(' · ')}
                          </span>
                          <span className="block text-xs text-muted">
                            {id.scores.detail(p.detail.correct, p.detail.answers, p.detail.observations)}
                          </span>
                        </td>
                        {COMPONENTS.map((k) => (
                          <td key={k} className={td}>
                            <Cell all={p.scores[k]} s1={p.sessions[1][k]} s2={p.sessions[2][k]} />
                          </td>
                        ))}
                        <td className={`${td} font-semibold`}>{pct(p.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>

          <aside className="flex flex-col gap-4 lg:w-80 lg:flex-none">
            <Card>
              <h2 className="font-semibold">{id.scores.awards}</h2>
              <ul className="flex flex-col gap-2">
                {d.awards.map((a) => (
                  <li key={a.key} className="flex flex-col rounded-lg bg-accent-soft px-3 py-2">
                    <span className="text-xs text-muted">{id.scores.awardNames[a.key]}</span>
                    <b className="font-medium">
                      {a.winners.length
                        ? a.winners.map((w) => (w.partner ? `${w.name} (${w.partner})` : w.name)).join(', ')
                        : id.scores.noWinner}
                    </b>
                    {a.value != null && (
                      <span className="text-xs text-muted">
                        {id.scores.components[a.component]}: {pct(a.value)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
            <GroupCard title={id.scores.partners} groups={d.partners} />
            <GroupCard title={id.scores.surveys} groups={d.surveys} />
            <Card className="print:hidden">
              <h2 className="font-semibold">{id.scores.export}</h2>
              <div className="flex flex-col gap-2">
                {(
                  [
                    ['individuals', id.scores.csvPeople, 'skor-peserta.csv'],
                    ['partners', id.scores.csvPartners, 'skor-lembaga.csv'],
                    ['surveys', id.scores.csvSurveys, 'skor-survei.csv'],
                  ] as const
                ).map(([kind, label, file]) => (
                  <Button
                    key={kind}
                    variant="outline"
                    disabled={exp.isPending}
                    onClick={() => exp.mutate({ kind, file })}
                  >
                    {label}
                  </Button>
                ))}
                <Button variant="outline" onClick={() => window.print()}>
                  {id.scores.print}
                </Button>
                <Link
                  to="/proyektor?tampil=penghargaan"
                  className="flex min-h-11 items-center justify-center text-sm text-primary underline"
                >
                  {id.scores.announce}
                </Link>
              </div>
              <ErrorText>{exp.error?.message}</ErrorText>
            </Card>
            <Card>
              <h2 className="font-semibold">{id.scores.definitions}</h2>
              <p className="text-sm text-muted">{id.scores.definitionsText}</p>
              <p className="text-sm">
                {id.scores.weights}:{' '}
                {COMPONENTS.map((k) => `${id.scores.components[k]} ${d.weights[k] ?? 1}`).join(' · ')}
              </p>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
