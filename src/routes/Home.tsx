// Beranda tim: peran di ronde berjalan, kartu wawancara, anggota kelompok, aktivitas terbaru.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api } from '../lib/api';
import { useHome } from '../lib/session';
import type { RoundInfo } from '../lib/types';

function time(at: string) {
  const d = new Date(at);
  return isNaN(d.getTime()) ? '' : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

/** What this participant does in the current round, with a button for the enumerator. */
function RoundCard({ r }: { r: RoundInfo }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const start = useMutation({
    mutationFn: () => api<{ id: string }>('/interviews', { body: { session: r.session, round: r.round } }),
    onSuccess: async (res) => {
      await client.invalidateQueries();
      navigate(`/wawancara/${res.id}`);
    },
  });
  const role = r.myRole;
  const persona = r.respondent?.persona ?? id.home.noPersona;
  const hint =
    role === 'enumerator'
      ? id.home.roleHint.enumerator(r.respondent?.name ?? '', persona)
      : role === 'respondent'
        ? id.home.roleHint.respondent(r.enumerator?.name ?? '', persona)
        : role === 'observer'
          ? id.home.roleHint.observer(r.enumerator?.name ?? '', r.respondent?.name ?? '')
          : role === 'rest'
            ? id.home.roleHint.rest
            : r.enumerator && r.respondent
              ? id.interviews.interviews(r.enumerator.name, r.respondent.name)
              : id.home.roleHint.rest;
  return (
    <Card className="border-2 border-primary">
      <span className="text-xs text-muted">
        {id.home.roundNow} · {id.session(r.session)} · {id.roundOf(r.round, r.rounds)}
      </span>
      {role && (
        <span className="text-xl font-semibold">
          {id.home.yourRole}: {id.roundRoles[role]}
        </span>
      )}
      {(role === 'enumerator' || role === 'respondent' || role === 'observer') && (
        <div className="flex flex-col gap-1 rounded-lg border-2 border-accent bg-accent-soft p-3">
          <span className="text-sm font-medium text-muted">{id.home.partner[role]}</span>
          <span className="text-2xl font-bold">
            {role === 'enumerator'
              ? (r.respondent?.name ?? '-')
              : role === 'respondent'
                ? (r.enumerator?.name ?? '-')
                : `${r.enumerator?.name ?? '-'} → ${r.respondent?.name ?? '-'}`}
          </span>
          {(role === 'enumerator' || role === 'respondent') && r.respondent?.persona && (
            <span className="text-base font-medium">
              {role === 'respondent'
                ? id.home.playsPersonaMe(r.respondent.persona)
                : id.home.playsPersona(r.respondent.persona)}
            </span>
          )}
        </div>
      )}
      <p className="text-sm">{hint}</p>
      {r.observers.length > 0 && role !== 'observer' && (
        <p className="text-sm text-muted">
          {id.home.observers}: {r.observers.map((o) => o.name).join(', ')}
        </p>
      )}
      {role === 'enumerator' && r.session === 1 && (
        <p className="text-sm text-muted">{r.paperOpen ? id.home.paperNote : id.home.paperLocked}</p>
      )}
      {role === 'respondent' && (
        <Button className="self-start" onClick={() => navigate('/panduan')}>
          {id.guide.open}
        </Button>
      )}
      {role === 'observer' && (
        <Button className="self-start" onClick={() => navigate('/observasi')}>
          {id.observation.open}
        </Button>
      )}
      {role === 'enumerator' &&
        (r.session === 1 && !r.paperOpen ? (
          <Pill tone="wait">{id.home.paperLockedPill}</Pill>
        ) : r.interview?.status === 'submitted' ? (
          <Pill tone="ok">{id.home.interviewDone}</Pill>
        ) : (
          <Button
            className="self-start"
            disabled={start.isPending}
            onClick={() =>
              r.session === 1
                ? navigate('/wawancara')
                : r.interview
                  ? navigate(`/wawancara/${r.interview.id}`)
                  : start.mutate()
            }
          >
            {r.session === 1 ? id.home.openPaperInput : r.interview ? id.home.resumeInterview : id.home.startInterview}
          </Button>
        ))}
      <ErrorText>{start.error?.message}</ErrorText>
    </Card>
  );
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
        {h.round && <RoundCard r={h.round} />}
        {h.myPersonas && (h.event.phase === 'feedback' || h.event.phase === 'closed') && (
          <Card className="border-2 border-primary">
            <span className="text-xl font-semibold">{id.feedback.title}</span>
            <p className="text-sm">{id.feedback.homeHint}</p>
            <Link
              to="/umpan-balik"
              className="flex min-h-11 items-center self-start rounded-lg bg-primary px-4 font-medium text-white"
            >
              {id.feedback.open}
            </Link>
          </Card>
        )}
        <Link
          to="/wawancara"
          className={`flex flex-col gap-2 rounded-xl p-4 ${h.interviews.open ? 'border-2 border-primary bg-white' : 'border border-dashed border-[#9aa7c2] bg-[#f4f6fa]'}`}
        >
          <span className="text-xs text-muted">{id.stages.wawancara.session}</span>
          <span className={`font-semibold ${h.interviews.open ? '' : 'text-muted'}`}>{id.stages.wawancara.label}</span>
          <span className="text-sm text-muted">{id.stages.wawancara.desc}</span>
          <span className="flex flex-wrap gap-2">
            <Pill tone={h.interviews.open ? 'run' : 'wait'}>
              {h.interviews.open ? id.home.interviewsOpen : id.stage.lockedTitle}
            </Pill>
            <Pill tone="run">{id.home.inProgress(h.interviews.inProgress)}</Pill>
            <Pill tone="ok">{id.home.submitted(h.interviews.submitted)}</Pill>
          </span>
        </Link>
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
                {m.seat != null && <span className="text-right text-muted">{id.home.seat(m.seat)}</span>}
              </li>
            ))}
          </ul>
        </Card>
        {h.myPersonas && (
          <Card>
            <h2 className="font-semibold">{id.home.myPersonas}</h2>
            <ul className="flex flex-col gap-1 text-sm">
              {([1, 2] as const).map((n) => (
                <li key={n} className="flex justify-between gap-3">
                  <span className="text-muted">{id.session(n)}</span>
                  <span>{h.myPersonas![n] ?? id.home.noPersona}</span>
                </li>
              ))}
            </ul>
            {h.round && (
              <Link to="/panduan" className="flex min-h-11 items-center text-sm font-medium text-primary underline">
                {id.guide.open}
              </Link>
            )}
          </Card>
        )}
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
