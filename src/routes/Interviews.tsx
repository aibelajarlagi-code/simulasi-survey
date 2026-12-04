// Daftar responden simulasi tim dan status wawancaranya.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { HandoffControl, QueriesInbox } from '../components/enumerator';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, getViewTeam } from '../lib/api';
import { POLL_MS, useHome, useMe } from '../lib/session';
import StagePage from './StagePage';

interface Respondent {
  key: string;
  name: string;
  profile: string;
  channel: string;
  difficulty: number;
  assignedTo: { id: string; name: string | null } | null;
  mode: 'app' | 'paper';
  interview: {
    id: string;
    status: string;
    holder: string;
    enumerator: string;
    answered: number;
    canHandoff: boolean;
  } | null;
  canStart: boolean;
}

export default function Interviews() {
  const team = getViewTeam();
  const navigate = useNavigate();
  const client = useQueryClient();
  const home = useHome();
  const me = useMe().data?.me;
  const list = useQuery({
    queryKey: ['interviews', team],
    queryFn: () =>
      api<{ open: boolean; respondents: Respondent[] }>(
        '/interviews' + (team ? `?code=${encodeURIComponent(team)}` : ''),
      ),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  const start = useMutation({
    mutationFn: (personaKey: string) => api<{ id: string }>('/interviews', { body: { personaKey } }),
    onSuccess: async (res) => {
      await client.invalidateQueries({ queryKey: ['interviews'] });
      navigate(`/wawancara/${res.id}`);
    },
  });

  if (list.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (list.isError) return <ErrorText>{list.error.message}</ErrorText>;
  if (!list.data.open) return <StagePage stage="wawancara" />;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <section className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold lg:text-[28px]">{id.interviews.title}</h1>
          <p className="mt-1 text-sm text-muted">{id.interviews.lead(home.data?.team.instrument ?? '')}</p>
        </div>
        {me?.role === 'enumerator' && <QueriesInbox />}
        <ErrorText>{start.error?.message}</ErrorText>
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.data.respondents.map((r) => {
            const status = r.interview?.status ?? 'none';
            const tone = status === 'submitted' ? 'ok' : status === 'in_progress' ? 'run' : 'wait';
            return (
              <li key={r.key}>
                <Card className="h-full">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold">{r.name}</span>
                    <Pill tone={tone}>
                      {r.interview && (status === 'submitted' || r.interview.holder !== 'enumerator')
                        ? id.pipeline.holder[r.interview.holder]
                        : id.interviews.status[status]}
                    </Pill>
                  </div>
                  <span className="text-sm text-muted">{r.profile}</span>
                  <div className="flex flex-wrap gap-2">
                    <Pill tone="ok">{id.plan.channels[r.channel] ?? r.channel}</Pill>
                    <Pill tone="wait">{id.plan.difficulty(r.difficulty)}</Pill>
                    {r.mode === 'paper' && <Pill tone="run">{id.paper.mode.paper}</Pill>}
                  </div>
                  <span className="text-sm text-muted">
                    {r.interview
                      ? `${id.interviews.answered(r.interview.answered)} · ${id.interviews.by(r.interview.enumerator)}`
                      : r.assignedTo
                        ? id.interviews.assignedTo(r.assignedTo.name ?? '')
                        : id.interviews.unassigned}
                  </span>
                  {r.canStart ? (
                    <Button
                      className="self-start"
                      disabled={start.isPending}
                      onClick={() => (r.interview ? navigate(`/wawancara/${r.interview.id}`) : start.mutate(r.key))}
                    >
                      {r.interview ? id.interviews.resume : id.interviews.start}
                    </Button>
                  ) : (
                    r.interview && (
                      <Button
                        variant="outline"
                        className="self-start"
                        onClick={() => navigate(`/wawancara/${r.interview!.id}`)}
                      >
                        {id.interviews.view}
                      </Button>
                    )
                  )}
                  {r.interview?.canHandoff && <HandoffControl interviewId={r.interview.id} />}
                </Card>
              </li>
            );
          })}
        </ul>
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
