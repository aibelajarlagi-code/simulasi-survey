// Keputusan Lapangan (SPEC 5.6) dan persetujuan data akhir oleh supervisor (SPEC 3).
// Fasilitator yang melihat tim ini bisa mengirim kartu dan memberi nilai.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, getViewTeam } from '../lib/api';
import { POLL_MS, useHome, useMe } from '../lib/session';
import { Queue } from './Pipeline';
import StagePage from './StagePage';

interface Decision {
  id: string;
  sent_at: string;
  decision_choice: number | null;
  decision_note: string | null;
  rating: number | null;
  key: string;
  title: string;
  body: string;
  choices: string[];
  decided_by: string | null;
}

interface FacCard {
  key: string;
  title: string;
  dispatches: { id: string; code: string }[];
}

function DecisionCard({ d, canDecide, isFacilitator }: { d: Decision; canDecide: boolean; isFacilitator: boolean }) {
  const client = useQueryClient();
  const [choice, setChoice] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const decide = useMutation({
    mutationFn: () => api(`/decisions/${d.id}`, { method: 'PUT', body: { choice, note } }),
    onSuccess: () => Promise.all(['decisions', 'home'].map((k) => client.invalidateQueries({ queryKey: [k] }))),
  });
  const rate = useMutation({
    mutationFn: (rating: number) => api(`/facilitator/dispatches/${d.id}/rating`, { method: 'PUT', body: { rating } }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['decisions'] }),
  });
  const decided = d.decision_choice != null;
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">{d.title}</h2>
        <Pill tone={decided ? 'ok' : 'warn'}>
          {decided ? id.decisions.decidedBy(d.decided_by ?? '') : id.decisions.choose}
        </Pill>
      </div>
      <p className="text-sm">{d.body}</p>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-muted">{id.decisions.choose}</legend>
        {d.choices.map((c, i) => (
          <label key={c} className="relative">
            <input
              type="radio"
              name={`dc-${d.id}`}
              className="peer sr-only"
              checked={decided ? d.decision_choice === i : choice === i}
              disabled={decided || !canDecide}
              onChange={() => setChoice(i)}
            />
            <span className="flex min-h-12 cursor-pointer items-center rounded-lg border border-[#b9c4da] px-4 text-sm peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink peer-disabled:cursor-default">
              {c}
            </span>
          </label>
        ))}
      </fieldset>
      {decided ? (
        <>
          <p className="text-sm">
            <b className="font-medium">{id.decisions.note.replace(' (wajib)', '')}:</b> {d.decision_note}
          </p>
          <p className="text-sm text-muted">{d.rating ? id.decisions.rating(d.rating) : id.decisions.waitingRating}</p>
          {isFacilitator && (
            <div className="flex items-center gap-2">
              <span className="text-sm">{id.decisions.rate}:</span>
              {[1, 2, 3, 4].map((v) => (
                <Button
                  key={v}
                  variant={d.rating === v ? 'primary' : 'outline'}
                  className="min-w-11"
                  onClick={() => rate.mutate(v)}
                >
                  {v}
                </Button>
              ))}
            </div>
          )}
        </>
      ) : canDecide ? (
        <>
          <label className="flex flex-col gap-1 text-sm font-medium text-muted">
            {id.decisions.note}
            <textarea
              rows={2}
              className="rounded-lg border border-[#b9c4da] px-3 py-2 font-normal text-ink"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <Button
            className="self-start"
            disabled={choice == null || !note.trim() || decide.isPending}
            onClick={() => decide.mutate()}
          >
            {id.decisions.submit}
          </Button>
        </>
      ) : (
        <p className="text-sm text-muted">{id.decisions.readOnly}</p>
      )}
      <ErrorText>{decide.error?.message || rate.error?.message}</ErrorText>
    </Card>
  );
}

function CardSender() {
  const team = getViewTeam();
  const client = useQueryClient();
  const cards = useQuery({ queryKey: ['facCards'], queryFn: () => api<{ cards: FacCard[] }>('/facilitator/cards') });
  const send = useMutation({
    mutationFn: ({ key, teams }: { key: string; teams: string[] | 'all' }) =>
      api(`/facilitator/cards/${key}/send`, { body: { teams } }),
    onSuccess: () => Promise.all(['facCards', 'decisions'].map((k) => client.invalidateQueries({ queryKey: [k] }))),
  });
  return (
    <Card>
      <h2 className="font-semibold">{id.decisions.cardsTitle}</h2>
      <ul className="flex flex-col gap-3">
        {cards.data?.cards.map((k) => {
          const sentHere = k.dispatches.some((d) => d.code === team);
          return (
            <li key={k.key} className="flex flex-col gap-2 border-t border-[#e6ebf4] pt-3 first:border-t-0 first:pt-0">
              <span className="text-sm font-medium">{k.title}</span>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={sentHere || send.isPending}
                  onClick={() => team && send.mutate({ key: k.key, teams: [team] })}
                >
                  {sentHere ? id.decisions.sent : id.decisions.sendTeam}
                </Button>
                <Button
                  variant="outline"
                  disabled={send.isPending}
                  onClick={() => send.mutate({ key: k.key, teams: 'all' })}
                >
                  {id.decisions.sendAll} ({k.dispatches.length}/14)
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <ErrorText>{send.error?.message}</ErrorText>
    </Card>
  );
}

export default function Decisions() {
  const team = getViewTeam();
  const me = useMe().data?.me;
  const home = useHome();
  const list = useQuery({
    queryKey: ['decisions', team],
    queryFn: () => api<{ decisions: Decision[] }>('/decisions' + (team ? `?code=${encodeURIComponent(team)}` : '')),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  const status = home.data?.stages.find((s) => s.key === 'keputusan')?.status;
  if (status === 'locked') return <StagePage stage="keputusan" />;
  const isSup = me?.role === 'pm_supervisor';
  const isFac = me?.role === 'facilitator';

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold lg:text-[28px]">{id.decisions.title}</h1>
        <p className="mt-1 text-sm text-muted">{id.decisions.lead}</p>
      </div>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <section className="flex min-w-0 flex-1 flex-col gap-4">
          <ErrorText>{list.error?.message}</ErrorText>
          {list.data && !list.data.decisions.length && (
            <Card>
              <p className="text-sm text-muted">{id.decisions.none}</p>
            </Card>
          )}
          {list.data?.decisions.map((d) => (
            <DecisionCard key={d.id} d={d} canDecide={isSup} isFacilitator={isFac} />
          ))}
        </section>
        {isFac && (
          <aside className="lg:w-96 lg:flex-none">
            <CardSender />
          </aside>
        )}
      </div>
      {(isSup || isFac || me?.role === 'observer') && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-xl font-semibold">{id.pipeline.approveTitle}</h2>
            <p className="mt-1 text-sm text-muted">{id.pipeline.approveLead}</p>
          </div>
          <Queue holder="pm_supervisor" mode="approve" />
        </section>
      )}
    </div>
  );
}
