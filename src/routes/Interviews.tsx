// Jadwal wawancara kelompok: satu wawancara per ronde di setiap sesi, siapa mewawancarai siapa.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, getViewTeam } from '../lib/api';
import { POLL_MS, useHome } from '../lib/session';
import StagePage from './StagePage';

interface Slot {
  session: 1 | 2;
  round: number;
  current: boolean;
  enumerator: { id: string; name: string };
  respondent: { id: string; name: string };
  observers: { id: string; name: string }[];
  persona: { key: string; name: string; profile: string | null; channel: string; difficulty: number } | null;
  interview: { id: string; status: string; answered: number } | null;
  canStart: boolean;
}

interface ScheduleResponse {
  open: boolean;
  phase: string;
  session: 1 | 2 | null;
  round: number;
  slots: Slot[];
  paperOpen?: boolean;
}

export default function Interviews() {
  const team = getViewTeam();
  const navigate = useNavigate();
  const client = useQueryClient();
  const home = useHome();
  const list = useQuery({
    queryKey: ['interviews', team],
    queryFn: () => api<ScheduleResponse>('/interviews' + (team ? `?code=${encodeURIComponent(team)}` : '')),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  const start = useMutation({
    mutationFn: (slot: { session: number; round: number }) => api<{ id: string }>('/interviews', { body: slot }),
    onSuccess: async (res) => {
      await client.invalidateQueries();
      navigate(`/wawancara/${res.id}`);
    },
  });

  if (list.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (list.isError) return <ErrorText>{list.error.message}</ErrorText>;
  if (list.data.phase === 'setup') return <StagePage stage="wawancara" />;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <section className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold lg:text-[28px]">{id.interviews.title}</h1>
          <p className="mt-1 text-sm text-muted">{id.interviews.lead(home.data?.team.instrument ?? '')}</p>
        </div>
        {list.data.paperOpen === false && (
          <Card className="border-active bg-active">
            <p className="text-sm">{id.interviews.paperLocked}</p>
          </Card>
        )}
        <ErrorText>{start.error?.message}</ErrorText>
        {([1, 2] as const).map((session) => (
          <div key={session} className="flex flex-col gap-2">
            <h2 className="font-semibold">
              {id.session(session)} ·{' '}
              <span className="font-normal text-muted">{session === 1 ? id.interviews.paper : id.interviews.app}</span>
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {list.data.slots
                .filter((x) => x.session === session)
                .map((x) => {
                  const status = x.interview?.status ?? 'none';
                  const tone = status === 'submitted' ? 'ok' : status === 'in_progress' ? 'run' : 'wait';
                  return (
                    <li key={x.round}>
                      <Card className={`h-full ${x.current ? 'border-2 border-primary' : ''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs text-muted">
                            {id.round(x.round)}
                            {x.current ? ` · ${id.interviews.now}` : ''}
                          </span>
                          <Pill tone={tone}>{id.interviews.status[status]}</Pill>
                        </div>
                        <span className="font-semibold">
                          {id.interviews.interviews(x.enumerator.name, x.respondent.name)}
                        </span>
                        {x.persona && (
                          <span className="text-sm text-muted">
                            {id.interviews.plays(x.persona.name)}
                            {x.persona.profile ? ` · ${x.persona.profile}` : ''}
                          </span>
                        )}
                        {x.persona && (
                          <div className="flex flex-wrap gap-2">
                            <Pill tone="ok">{id.interviews.channels[x.persona.channel] ?? x.persona.channel}</Pill>
                            <Pill tone="wait">{id.interviews.difficulty(x.persona.difficulty)}</Pill>
                          </div>
                        )}
                        {x.observers.length > 0 && (
                          <span className="text-sm text-muted">
                            {id.home.observers}: {x.observers.map((o) => o.name).join(', ')}
                          </span>
                        )}
                        {x.interview && (
                          <span className="text-sm text-muted">{id.interviews.answered(x.interview.answered)}</span>
                        )}
                        {x.canStart ? (
                          <Button
                            className="self-start"
                            disabled={start.isPending}
                            onClick={() =>
                              x.interview
                                ? navigate(`/wawancara/${x.interview.id}`)
                                : start.mutate({ session: x.session, round: x.round })
                            }
                          >
                            {x.interview ? id.interviews.resume : id.interviews.start}
                          </Button>
                        ) : (
                          x.interview && (
                            <Button
                              variant="outline"
                              className="self-start"
                              onClick={() => navigate(`/wawancara/${x.interview!.id}`)}
                            >
                              {id.interviews.view}
                            </Button>
                          )
                        )}
                      </Card>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </section>
      <aside className="flex flex-col gap-4 lg:w-80 lg:flex-none">
        <Card>
          <h2 className="font-semibold">{id.interviews.goodProbes}</h2>
          <p className="text-sm">“Boleh disebutkan angkanya?”</p>
          <p className="text-sm">“Sama dengan periode kapan?”</p>
        </Card>
        <Card className="border-[#e0a35c]">
          <h2 className="font-semibold">{id.interviews.avoid}</h2>
          <p className="text-sm">{id.interviews.avoidLeading('periode lalu')}</p>
          <p className="text-sm">{id.interviews.avoidFill}</p>
        </Card>
        <p className="text-xs text-muted">{id.app.dummyNote}</p>
      </aside>
    </div>
  );
}
