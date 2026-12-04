// Dasbor skor fasilitator (SPEC 7): per tim, per individu menurut peran, per mitra, dan Data Quality Award.
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, Navigate } from 'react-router';
import { ModeComparison, type ModeStats } from '../components/ModeComparison';
import { Button, Card, ErrorText } from '../components/ui';
import { id } from '../i18n/id';
import { api, downloadFile } from '../lib/api';
import { POLL_MS, useMe } from '../lib/session';

const COMPONENTS = ['accuracy', 'qc_catch', 'probing', 'decisions', 'audit', 'commitment'] as const;
type Comp = (typeof COMPONENTS)[number];

interface ScoresResponse {
  weights: Partial<Record<Comp, number>>;
  teams: {
    code: string;
    name: string;
    cluster: string;
    scores: Record<Comp, number | null>;
    total: number | null;
    detail: { answers: number; correct: number; caught: number; catchable: number };
  }[];
  individuals: {
    id: string;
    name: string;
    partner: string | null;
    role: string;
    teamCode: string;
    scores: Partial<Record<Comp, number | null>>;
    total: number | null;
  }[];
  partners: { name: string; people: number; total: number | null }[];
  awards: { key: string; component: Comp; value: number | null; teams: string[] }[];
  modes: { all: ModeStats[]; teams: { code: string; modes: ModeStats[] }[] };
}

const pct = (v: number | null | undefined) => (v == null ? '—' : `${Math.round(v * 100)}`);
const th = 'px-3 py-2 text-left text-xs font-medium text-muted';
const td = 'px-3 py-2 text-sm';

export default function Scores() {
  const me = useMe().data?.me;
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
  const ranked = d ? [...d.teams].sort((a, b) => (b.total ?? -1) - (a.total ?? -1)) : [];
  const teamName = (code: string) => d?.teams.find((t) => t.code === code)?.name ?? code;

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
              <h2 className="px-4 pt-4 font-semibold">{id.scores.ranking}</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse">
                  <thead>
                    <tr className="border-b border-line">
                      <th className={th}>#</th>
                      <th className={th}>{id.scores.team}</th>
                      {COMPONENTS.map((k) => (
                        <th key={k} className={th}>
                          {id.scores.components[k]}
                        </th>
                      ))}
                      <th className={th}>{id.scores.total}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranked.map((t, i) => (
                      <tr key={t.code} className="border-b border-line last:border-b-0">
                        <td className={td}>{i + 1}</td>
                        <td className={td}>
                          <b className="font-medium">{t.name}</b>
                          <span className="block text-xs text-muted">
                            {t.cluster} ·{' '}
                            {id.scores.detail(t.detail.correct, t.detail.answers, t.detail.caught, t.detail.catchable)}
                          </span>
                        </td>
                        {COMPONENTS.map((k) => (
                          <td key={k} className={td}>
                            {pct(t.scores[k])}
                          </td>
                        ))}
                        <td className={`${td} font-semibold`}>{pct(t.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="p-0">
              <div className="px-4 pt-4">
                <h2 className="font-semibold">{id.paper.compareTitle}</h2>
                <p className="text-sm text-muted">{id.paper.compareLead}</p>
              </div>
              <ModeComparison modes={d.modes.all} />
              <div className="px-4 pb-4">
                <h3 className="mt-2 text-sm font-semibold text-muted">{id.paper.perTeam}</h3>
                <ul className="mt-1 grid gap-x-6 text-sm sm:grid-cols-2">
                  {d.modes.teams
                    .filter((t) => t.modes.some((m) => m.interviews > 0))
                    .map((t) => (
                      <li key={t.code} className="flex justify-between gap-2 border-b border-line py-1.5">
                        <span>{teamName(t.code)}</span>
                        <span className="text-muted">
                          {t.modes
                            .map((m) => `${id.paper.mode[m.mode]} ${m.interviews ? pct(m.accuracyFinal) : '—'}`)
                            .join(' · ')}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            </Card>

            <Card className="p-0">
              <div className="px-4 pt-4">
                <h2 className="font-semibold">{id.scores.individuals}</h2>
                <p className="text-sm text-muted">{id.scores.individualsHint}</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse">
                  <thead>
                    <tr className="border-b border-line">
                      <th className={th}>{id.scores.team}</th>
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
                    {d.individuals.map((p) => (
                      <tr key={p.id} className="border-b border-line last:border-b-0">
                        <td className={td}>{teamName(p.teamCode)}</td>
                        <td className={td}>
                          {p.name}
                          <span className="block text-xs text-muted">
                            {id.roles[p.role]}
                            {p.partner ? ` · ${p.partner}` : ''}
                          </span>
                        </td>
                        {COMPONENTS.map((k) => (
                          <td key={k} className={td}>
                            {k in p.scores ? pct(p.scores[k]) : ''}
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
                      {a.teams.length ? a.teams.map(teamName).join(', ') : id.scores.noWinner}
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
            <Card>
              <h2 className="font-semibold">{id.scores.partners}</h2>
              <p className="text-sm text-muted">{id.scores.partnersHint}</p>
              <ul className="flex flex-col gap-1">
                {d.partners.map((p) => (
                  <li key={p.name} className="flex items-baseline justify-between gap-2 text-sm">
                    <span>
                      {p.name} <span className="text-xs text-muted">({id.scores.people(p.people)})</span>
                    </span>
                    <b className="font-semibold">{pct(p.total)}</b>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="print:hidden">
              <h2 className="font-semibold">{id.scores.export}</h2>
              <div className="flex flex-col gap-2">
                {(
                  [
                    ['teams', id.scores.csvTeams, 'skor-tim.csv'],
                    ['individuals', id.scores.csvPeople, 'skor-individu.csv'],
                    ['partners', id.scores.csvPartners, 'skor-mitra.csv'],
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
