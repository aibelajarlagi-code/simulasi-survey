// Layar proyektor sederhana (SPEC 5.8): progres semua tim, atau pengumuman Data Quality Award.
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useSearchParams } from 'react-router';
import { Logo } from '../components/ui';
import { id } from '../i18n/id';
import { api } from '../lib/api';
import { POLL_MS, useMe } from '../lib/session';
import { STAGE_KEYS } from '../lib/stages';
import { currentStage, useMonitor } from './panel/data';

interface Awards {
  teams: { code: string; name: string }[];
  awards: { key: string; component: string; value: number | null; teams: string[] }[];
}

function AwardsView() {
  const q = useQuery({
    queryKey: ['scores'],
    queryFn: () => api<Awards>('/facilitator/scores'),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  const name = (code: string) => q.data?.teams.find((t) => t.code === code)?.name ?? code;
  return (
    <div className="grid flex-1 gap-6 md:grid-cols-2">
      {q.data?.awards.map((a) => (
        <section key={a.key} className="flex flex-col justify-center rounded-2xl bg-white p-8 text-ink">
          <span className="text-xl text-muted">{id.scores.awardNames[a.key]}</span>
          <b className="mt-2 text-5xl font-semibold">
            {a.teams.length ? a.teams.map(name).join(', ') : id.scores.noWinner}
          </b>
          {a.value != null && (
            <span className="mt-3 text-2xl">
              {id.scores.components[a.component]}: {Math.round(a.value * 100)}
            </span>
          )}
        </section>
      ))}
    </div>
  );
}

function MonitorView() {
  const q = useMonitor();
  return (
    <>
      <p className="text-2xl">{q.data ? id.phases[q.data.phase] : ''}</p>
      <div className="grid flex-1 grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-5">
        {q.data?.teams.map((t) => {
          const stage = currentStage(t);
          const done = t.stages.filter((s) => s.status === 'done').length;
          return (
            <section key={t.code} className="flex flex-col gap-2 rounded-xl bg-white p-4 text-ink">
              <b className="text-2xl font-semibold">{t.name}</b>
              <span className="text-lg">{stage ? id.stages[stage].short : '—'}</span>
              <div className="h-3 rounded-full bg-[#e8ecf4]" role="img" aria-label={`${done}/${STAGE_KEYS.length}`}>
                <div className="h-3 rounded-full bg-accent" style={{ width: `${(done / STAGE_KEYS.length) * 100}%` }} />
              </div>
              <span className="text-base text-muted">
                {id.panel.records(t.records)}
                {t.openQueries ? ` · ${id.panel.queriesOpen(t.openQueries)}` : ''}
              </span>
            </section>
          );
        })}
      </div>
    </>
  );
}

export default function Projector() {
  const me = useMe().data?.me;
  const [params, setParams] = useSearchParams();
  const awards = params.get('tampil') === 'penghargaan';
  if (me && me.role !== 'facilitator') return <Navigate to="/beranda" replace />;
  return (
    <div className="flex min-h-screen flex-col gap-6 bg-ink p-6 text-white lg:p-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo />
          <h1 className="text-3xl font-semibold">{awards ? id.scores.awards : id.projector.monitor}</h1>
        </div>
        <nav className="flex gap-2 text-sm">
          <button
            type="button"
            className="min-h-11 rounded-full border border-white/50 px-4"
            onClick={() => setParams(awards ? {} : { tampil: 'penghargaan' })}
          >
            {awards ? id.projector.monitor : id.projector.awards}
          </button>
          <Link to="/fasilitator" className="flex min-h-11 items-center rounded-full border border-white/50 px-4">
            {id.projector.exit}
          </Link>
        </nav>
      </header>
      {awards ? <AwardsView /> : <MonitorView />}
    </div>
  );
}
