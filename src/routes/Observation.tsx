// Form observasi wawancara untuk observer dan fasilitator (SPEC 5.8). Keputusan 5 Nov: indikator lembar observer
// per bagian, dijawab Ya / Tidak / Tidak berlaku dengan catatan per indikator, ditambah hitungan dan catatan umum.
// 6 Nov: tersimpan otomatis, dengan cadangan di perangkat selama koneksi putus.
// Tahap 4: peserta yang jadi observer di ronde itu memakai form yang sama untuk enumerator di kelompoknya.
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api, ApiError, getViewTeam, retryTransient } from '../lib/api';
import { useMe } from '../lib/session';

type Mark = 'ya' | 'tidak' | 'na';
const MARKS: Mark[] = ['ya', 'tidak', 'na'];

interface ObservationData {
  scores: Record<string, Mark>;
  itemNotes: Record<string, string>;
  leading: number;
  neutral: number;
  notes: string;
}

interface ObservationsResponse {
  indicators: { id: string; text: string; group?: string }[];
  interviews: {
    id: string;
    status: string;
    persona: string;
    enumerator: string;
    observation: ObservationData | null;
  }[];
}

const EMPTY: ObservationData = { scores: {}, itemNotes: {}, leading: 0, neutral: 0, notes: '' };

/** Quiet time after the last edit before saving. */
const SAVE_DELAY_MS = 1500;
const RETRY_MS = 15_000;

type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'local';

// Per account: each staff login is its own observer, and a sheet must not be saved under someone else's name.
const backupKey = (observerId: string, interviewId: string) => `sf.obs.${observerId}.${interviewId}`;

function readBackup(key: string): ObservationData | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as ObservationData) : null;
  } catch {
    return null;
  }
}

function writeBackup(key: string, value: ObservationData | null) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // Storage full or blocked: the server copy is still saved when online.
  }
}

function SaveStatus({ state }: { state: SaveState }) {
  const text =
    state === 'saving'
      ? id.observation.saving
      : state === 'saved'
        ? id.observation.saved
        : state === 'local'
          ? id.observation.savedLocal
          : id.observation.autosave;
  return (
    <p role="status" className={`text-sm ${state === 'local' ? 'font-medium text-warn-fg' : 'text-muted'}`}>
      {text}
    </p>
  );
}

interface PeerSlot {
  session: 1 | 2;
  round: number;
  current: boolean;
  enumerator: string;
  respondent: string;
  persona: string | null;
  status: 'not_started' | 'in_progress' | 'submitted';
  observation: ObservationData | null;
}

interface PeerResponse {
  session: 1 | 2;
  round: number;
  /** Rounds per session in this group (its size). */
  rounds: number;
  indicators: ObservationsResponse['indicators'];
  slots: PeerSlot[];
}

const slotKey = (s: { session: number; round: number }) => `${s.session}-${s.round}`;

/** The participant's own sheets: rounds of their group in which they are the observer. */
function PeerObservation({ observerId }: { observerId: string }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['observe'],
    queryFn: () => api<PeerResponse>('/observe'),
    retry: retryTransient,
  });
  const [selected, setSelected] = useState<string | null>(null);

  if (query.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (query.isError)
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">{id.observation.title}</h1>
        <ErrorText>{query.error.message}</ErrorText>
        <Link to="/beranda" className="text-primary underline">
          {id.guide.back}
        </Link>
      </div>
    );
  const { indicators, slots } = query.data;
  const current = slots.find((s) => slotKey(s) === selected) ?? slots.find((s) => s.current) ?? slots[slots.length - 1];

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{id.observation.title}</h1>
        <p className="mt-1 text-sm text-muted">{id.observation.peerLead}</p>
      </div>
      {!current ? (
        <Card>
          <p className="text-sm text-muted">{id.observation.peerNone}</p>
        </Card>
      ) : (
        <>
          <Card>
            {slots.length > 1 && (
              <>
                <label htmlFor="obs-slot" className="text-sm font-medium text-muted">
                  {id.observation.pick}
                </label>
                <select
                  id="obs-slot"
                  className="h-11 rounded-lg border border-[#b9c4da] px-3 text-base"
                  value={slotKey(current)}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {slots.map((s) => (
                    <option key={slotKey(s)} value={slotKey(s)}>
                      {id.session(s.session)} · {id.round(s.round)} · {s.enumerator}
                    </option>
                  ))}
                </select>
              </>
            )}
            <span className="text-xs text-muted">
              {id.session(current.session)} · {id.round(current.round)}
            </span>
            <p className="text-sm">
              {id.observation.peerWho(current.enumerator, current.respondent, current.persona ?? id.home.noPersona)}
            </p>
            <span>
              <Pill tone={current.status === 'submitted' ? 'ok' : 'wait'}>
                {id.observation.ivStatus[current.status]}
              </Pill>
            </span>
          </Card>
          <ObservationForm
            key={slotKey(current)}
            formId={`r${slotKey(current)}`}
            url={`/observe/${current.session}/${current.round}`}
            observerId={observerId}
            saved={current.observation}
            indicators={indicators}
            onEdit={() => setSelected(slotKey(current))}
            onSaved={async (sent) => {
              await client.cancelQueries({ queryKey: ['observe'] });
              client.setQueryData<PeerResponse>(['observe'], (old) =>
                old
                  ? {
                      ...old,
                      slots: old.slots.map((s) => (slotKey(s) === slotKey(current) ? { ...s, observation: sent } : s)),
                    }
                  : old,
              );
            }}
          />
          {current.current && (
            <NextRound
              round={current.round}
              session={current.session}
              last={current.round >= query.data.rounds}
              saved={!!current.observation}
            />
          )}
        </>
      )}
    </div>
  );
}

/** The observer moves their group to the next round once their sheet is saved. */
function NextRound({ round, session, last, saved }: { round: number; session: number; last: boolean; saved: boolean }) {
  const client = useQueryClient();
  const next = useMutation({
    mutationFn: () => api<{ round: number }>('/round/next', { body: { from: round } }),
    onSuccess: () => client.invalidateQueries(),
  });
  const finish = useMutation({
    mutationFn: () => api<{ ok: true }>('/round/finish', { body: {} }),
    onSuccess: () => client.invalidateQueries(),
  });
  return (
    <Card className="border-2 border-primary">
      <h2 className="font-semibold">{id.observation.nextTitle}</h2>
      {last && session === 1 ? (
        <>
          <p className="text-sm text-muted">
            {finish.isSuccess ? id.observation.finishPaperDone : id.observation.finishPaper}
          </p>
          <Button
            disabled={!saved || finish.isPending || finish.isSuccess}
            onClick={() => window.confirm(id.observation.finishPaperConfirm) && finish.mutate()}
          >
            {id.observation.finishPaperButton}
          </Button>
          <ErrorText>{finish.error?.message}</ErrorText>
        </>
      ) : last ? (
        <p className="text-sm text-muted">{id.observation.lastRound}</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            {saved ? id.observation.nextHint(round + 1) : id.observation.nextSaveFirst}
          </p>
          <Button
            disabled={!saved || next.isPending}
            onClick={() => window.confirm(id.observation.nextConfirm(round + 1)) && next.mutate()}
          >
            {id.observation.next(round + 1)}
          </Button>
        </>
      )}
      <ErrorText>{next.error?.message}</ErrorText>
    </Card>
  );
}

export default function Observation() {
  const me = useMe().data?.me;
  if (!me) return <p className="text-muted">{id.status.checking}</p>;
  return me.role === 'enumerator' ? <PeerObservation observerId={me.id} /> : <StaffObservation observerId={me.id} />;
}

function StaffObservation({ observerId }: { observerId: string }) {
  const client = useQueryClient();
  const team = getViewTeam();
  const query = useQuery({
    queryKey: ['observations', team],
    queryFn: () => api<ObservationsResponse>(`/observations?code=${encodeURIComponent(team ?? '')}`),
  });
  const [selected, setSelected] = useState<string | null>(null);

  if (query.isPending) return <p className="text-muted">{id.status.checking}</p>;
  if (query.isError) return <ErrorText>{query.error.message}</ErrorText>;
  const { indicators, interviews } = query.data;
  const current = interviews.find((i) => i.id === selected) ?? interviews[0];

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold lg:text-[28px]">{id.observation.title}</h1>
        <p className="mt-1 text-sm text-muted">{id.observation.lead}</p>
      </div>
      {!current ? (
        <Card>
          <p className="text-sm text-muted">{id.observation.none}</p>
        </Card>
      ) : (
        <>
          <Card>
            <label htmlFor="obs-interview" className="text-sm font-medium text-muted">
              {id.observation.pick}
            </label>
            <select
              id="obs-interview"
              className="h-11 rounded-lg border border-[#b9c4da] px-3"
              value={current.id}
              onChange={(e) => setSelected(e.target.value)}
            >
              {interviews.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.persona} · {i.enumerator} · {id.interviews.status[i.status]}
                </option>
              ))}
            </select>
          </Card>
          {/* A new form per interview: leaving one saves it, and edits can never land on another interview. */}
          <ObservationForm
            key={current.id}
            formId={current.id}
            url={`/observations/${current.id}`}
            observerId={observerId}
            saved={current.observation}
            indicators={indicators}
            onEdit={() => setSelected(current.id)}
            onSaved={async (sent) => {
              // Stop any read that began before this save, or it would bring the older sheet back into the cache.
              await client.cancelQueries({ queryKey: ['observations', team] });
              client.setQueryData<ObservationsResponse>(['observations', team], (old) =>
                old
                  ? {
                      ...old,
                      interviews: old.interviews.map((i) => (i.id === current.id ? { ...i, observation: sent } : i)),
                    }
                  : old,
              );
            }}
          />
        </>
      )}
    </div>
  );
}

function ObservationForm({
  formId,
  url,
  observerId,
  saved,
  indicators,
  onEdit,
  onSaved,
}: {
  /** Names the device backup of this sheet. */
  formId: string;
  /** Where the sheet is saved (PUT). */
  url: string;
  observerId: string;
  saved: ObservationData | null;
  indicators: ObservationsResponse['indicators'];
  onEdit: () => void;
  /** Puts the saved sheet into the cached list. */
  onSaved: (sent: ObservationData) => Promise<void>;
}) {
  const key = backupKey(observerId, formId);
  // Kept in a ref: a new callback each render must not recreate flush (its effect saves on cleanup).
  const saved$ = useRef(onSaved);
  useEffect(() => {
    saved$.current = onSaved;
  });
  // An unsynced copy on this device is newer than the server's by construction.
  const [form, setForm] = useState<ObservationData | null>(() => readBackup(key));
  const [saveState, setSaveState] = useState<SaveState>(() => (form ? 'local' : 'idle'));
  const [error, setError] = useState('');
  const latest = useRef(form);
  const dirty = useRef(!!form);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const data = { ...EMPTY, ...(form ?? saved ?? {}) };
  const groups = [...new Set(indicators.map((i) => i.group ?? ''))];

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    // One save at a time, so an older sheet can never arrive after a newer one; the loop sends what came in between.
    if (inFlight.current) return;
    inFlight.current = true;
    while (dirty.current && latest.current) {
      const sent = latest.current;
      setSaveState('saving');
      try {
        await api(url, { method: 'PUT', body: sent });
      } catch (e) {
        // Rejected by the server (not a lost connection): say why instead of retrying silently.
        setError(e instanceof ApiError && e.status > 0 ? e.message : '');
        setSaveState('local');
        break;
      }
      setError('');
      await saved$.current(sent);
      if (latest.current === sent) {
        dirty.current = false;
        writeBackup(key, null);
        setSaveState('saved');
      }
    }
    inFlight.current = false;
  }, [key, url]);

  const edit = (patch: Partial<ObservationData>) => {
    const next = { ...data, ...patch };
    latest.current = next;
    dirty.current = true;
    setForm(next);
    setSaveState('dirty');
    writeBackup(key, next);
    onEdit();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  // Resend what is kept on the device when the connection returns, and retry while offline.
  useEffect(() => {
    if (saveState !== 'local') return;
    const retry = () => flush();
    window.addEventListener('online', retry);
    const every = setInterval(retry, RETRY_MS);
    return () => {
      window.removeEventListener('online', retry);
      clearInterval(every);
    };
  }, [saveState, flush]);

  // Save when choosing another interview, leaving the screen, or hiding the app.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    if (dirty.current) setTimeout(flush, 0);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, [flush]);

  const counter = (field: 'leading' | 'neutral', label: string) => (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <span className="flex items-center gap-2">
        <Button
          variant="outline"
          aria-label={`${id.observation.minus}: ${label}`}
          onClick={() => edit({ [field]: Math.max(0, data[field] - 1) })}
        >
          −
        </Button>
        <b className="w-8 text-center text-lg" aria-live="polite">
          {data[field]}
        </b>
        <Button
          variant="outline"
          aria-label={`${id.observation.plus}: ${label}`}
          onClick={() => edit({ [field]: data[field] + 1 })}
        >
          +
        </Button>
      </span>
    </div>
  );

  return (
    <>
      <SaveStatus state={saveState} />
      <Card>
        <h2 className="font-semibold">{id.observation.counters}</h2>
        {counter('leading', id.observation.leading)}
        {counter('neutral', id.observation.neutral)}
      </Card>
      {groups.map((g) => (
        <Card key={g}>
          <h2 className="font-semibold">{g || id.observation.indicators}</h2>
          {g === groups[0] && <p className="text-sm text-muted">{id.observation.scale}</p>}
          {indicators
            .filter((ind) => (ind.group ?? '') === g)
            .map((ind) => (
              <fieldset key={ind.id} className="flex flex-col gap-2 border-t border-[#e6ebf4] pt-3">
                <legend className="sr-only">{ind.text}</legend>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span aria-hidden="true" className="text-sm">
                    {ind.text}
                  </span>
                  <span className="grid flex-none grid-cols-3 divide-x divide-primary overflow-hidden rounded-lg border border-primary sm:w-80">
                    {MARKS.map((v) => (
                      <label key={v} className="flex">
                        <input
                          type="radio"
                          name={`ind-${ind.id}`}
                          className="peer sr-only"
                          checked={data.scores[ind.id] === v}
                          onChange={() => edit({ scores: { ...data.scores, [ind.id]: v } })}
                        />
                        <span className="flex min-h-11 flex-1 cursor-pointer items-center justify-center px-2 text-center text-sm text-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink">
                          {id.observation.marks[v]}
                        </span>
                      </label>
                    ))}
                  </span>
                </div>
                <input
                  type="text"
                  aria-label={`${id.observation.itemNote}: ${ind.text}`}
                  placeholder={id.observation.itemNote}
                  className="h-11 rounded-lg border border-[#b9c4da] px-3"
                  value={data.itemNotes[ind.id] ?? ''}
                  onChange={(e) => edit({ itemNotes: { ...data.itemNotes, [ind.id]: e.target.value } })}
                />
              </fieldset>
            ))}
        </Card>
      ))}
      <Card>
        <label htmlFor="obs-notes" className="font-semibold">
          {id.observation.notes}
        </label>
        <textarea
          id="obs-notes"
          rows={3}
          className="rounded-lg border border-[#b9c4da] px-3 py-2"
          value={data.notes}
          onChange={(e) => edit({ notes: e.target.value })}
        />
      </Card>
      <Button className="self-start" disabled={saveState !== 'dirty' && saveState !== 'local'} onClick={() => flush()}>
        {id.observation.save}
      </Button>
      <SaveStatus state={saveState} />
      <ErrorText>{error}</ErrorText>
    </>
  );
}
