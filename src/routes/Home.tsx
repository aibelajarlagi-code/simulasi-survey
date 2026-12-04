// Beranda Tim (SPEC 5.1): tahap dengan status, anggota dan perannya, aktivitas terbaru.
import { Link } from 'react-router';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { useHome } from '../lib/session';
import { STATUS_TONE } from '../lib/stages';

function time(at: string) {
  const d = new Date(at);
  return isNaN(d.getTime()) ? '' : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export default function Home() {
  const home = useHome();

  if (home.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (home.isError)
    return (
      <div className="flex flex-col gap-3">
        <ErrorText>{home.error.message || id.home.loadError}</ErrorText>
        <Button variant="outline" className="self-start" onClick={() => home.refetch()}>
          {id.home.retry}
        </Button>
      </div>
    );

  const h = home.data;
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <section className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold lg:text-[28px]">{id.home.title}</h1>
          <p className="mt-1 text-sm text-muted">
            {h.team.name} · {h.team.cluster}
            {h.team.instrument ? ` · ${h.team.instrument}` : ''}
          </p>
        </div>
        <Card className="gap-1 border-active bg-active">
          <span className="text-xs text-muted">{id.home.phaseNow}</span>
          <span className="font-semibold">{id.phases[h.event.phase]}</span>
        </Card>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {h.stages.map((s) => {
            const st = id.stages[s.key];
            const locked = s.status === 'locked';
            return (
              <li key={s.key}>
                <Link
                  to={`/${s.key}`}
                  className={`flex h-full flex-col gap-2 rounded-xl p-4 ${locked ? 'border border-dashed border-[#9aa7c2] bg-[#f4f6fa]' : s.status === 'running' ? 'border-2 border-primary bg-white' : 'border border-line bg-white hover:border-primary'}`}
                >
                  <span className="text-xs text-muted">{st.session}</span>
                  <span className={`font-semibold ${locked ? 'text-muted' : ''}`}>{st.label}</span>
                  <span className="text-sm text-muted">{st.desc}</span>
                  <Pill tone={STATUS_TONE[s.status]}>{id.stageStatus[s.status]}</Pill>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="flex flex-col gap-4 lg:w-80 lg:flex-none">
        <Card>
          <h2 className="font-semibold">{id.home.members}</h2>
          <ul className="flex flex-col gap-2">
            {h.members.map((m) => (
              <li key={m.id} className="flex justify-between gap-3 text-sm">
                <span>
                  {m.displayName}
                  {m.isMe && <span className="font-medium"> ({id.home.you})</span>}
                  {m.partnerName && <span className="text-muted"> · {m.partnerName}</span>}
                </span>
                <span className="text-right text-muted">{id.roles[m.role]}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">{id.home.activity}</h2>
          {h.activity.length ? (
            <ul className="flex flex-col gap-2">
              {h.activity.map((a, i) => (
                <li key={i} className="text-sm text-muted">
                  <span className="font-medium text-ink">{a.actor ?? id.app.name}</span> {a.text}
                  <span className="text-xs"> · {time(a.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{id.home.noActivity}</p>
          )}
        </Card>
        <p className="text-xs text-muted">{id.app.dummyNote}</p>
      </aside>
    </div>
  );
}
