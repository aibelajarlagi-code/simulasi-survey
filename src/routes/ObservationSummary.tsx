// Rangkuman observasi per enumerator untuk debriefing akhir sesi (permintaan 6 Nov). Menggabungkan lembar dari
// semua observer dan fasilitator; bisa disaring per tim dan dicetak.
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { Button, Card, ErrorText, Pill } from '../components/ui';
import { id } from '../i18n/id';
import { api } from '../lib/api';
import { useMe } from '../lib/session';

interface Indicator {
  id: string;
  text: string;
  group?: string;
}

interface ItemNote {
  text: string;
  persona: string;
  observer: string;
  mark: string;
}

interface Person {
  name: string;
  partner: string | null;
  teams: string[];
  interviews: number;
  observers: string[];
  share: number | null;
  items: Record<string, { ya: number; tidak: number; na: number; notes: ItemNote[] }>;
  notes: { text: string; persona: string; observer: string }[];
}

interface Summary {
  indicators: Indicator[];
  people: Person[];
}

const t = id.obsSummary;

/** Below this share of "Ya" an indicator is flagged for the debrief (also marked in text, not by color alone). */
const WEAK = 0.75;

function Aggregate({ indicators, people }: { indicators: Indicator[]; people: Person[] }) {
  const rows = indicators
    .map((ind) => {
      let ya = 0;
      let tidak = 0;
      for (const p of people) {
        ya += p.items[ind.id]?.ya ?? 0;
        tidak += p.items[ind.id]?.tidak ?? 0;
      }
      return { ...ind, ya, tidak, share: ya + tidak ? ya / (ya + tidak) : null };
    })
    .filter((r) => r.share != null);
  if (!rows.length) return null;
  const groups = [...new Set(rows.map((r) => r.group ?? ''))];
  let ya = 0;
  let tidak = 0;
  for (const r of rows) {
    ya += r.ya;
    tidak += r.tidak;
  }
  const sheets = people.reduce((n, p) => n + p.interviews, 0);
  const weak = rows.filter((r) => r.share! < WEAK).length;
  return (
    <Card className="break-inside-avoid gap-4">
      <h2 className="text-lg font-semibold">{t.aggTitle}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [t.statPeople, String(people.length)],
          [t.statSheets, String(sheets)],
          [t.statShare, pct(ya / (ya + tidak || 1))],
          [t.statWeak, String(weak)],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-col rounded-lg bg-ground px-3 py-2">
            <span className="text-2xl font-semibold">{v}</span>
            <span className="text-xs text-muted">{k}</span>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted">{t.aggLead(pct(WEAK))}</p>
      {groups.map((g) => (
        <section key={g} className="flex flex-col gap-2">
          {g && <h3 className="font-semibold">{g}</h3>}
          <ul className="flex flex-col gap-2">
            {rows
              .filter((r) => (r.group ?? '') === g)
              .sort((a, b) => a.share! - b.share!)
              .map((r) => {
                const low = r.share! < WEAK;
                return (
                  <li
                    key={r.id}
                    className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center sm:gap-3"
                    title={t.barTip(r.text, r.ya, r.tidak)}
                  >
                    <span className="text-sm">
                      {r.text}
                      {low && (
                        <span className="ml-2 inline-block whitespace-nowrap rounded bg-warn-bg px-1.5 py-0.5 text-xs font-medium text-warn-fg">
                          {t.weakTag}
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="h-3 flex-1 rounded-full bg-line" aria-hidden="true">
                        <div
                          className="h-3 rounded-full bg-primary"
                          style={{ width: `${Math.max(2, r.share! * 100)}%` }}
                        />
                      </div>
                      <span className="w-36 shrink-0 text-right text-xs text-muted">
                        {t.barValue(pct(r.share!), r.tidak)}
                      </span>
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </Card>
  );
}
const pct = (x: number) => `${Math.round(x * 100)}%`;

export default function ObservationSummary() {
  const me = useMe().data?.me;
  const [team, setTeam] = useState('');
  const q = useQuery({
    queryKey: ['obs-summary'],
    queryFn: () => api<Summary>('/facilitator/observations/summary'),
  });
  if (me && me.role !== 'facilitator') return <Navigate to="/beranda" replace />;
  const d = q.data;
  const teams = [...new Set(d?.people.flatMap((p) => p.teams) ?? [])].sort(
    (a, b) => Number(a.replace(/\D/g, '')) - Number(b.replace(/\D/g, '')),
  );
  const people = (d?.people ?? []).filter((p) => !team || p.teams.includes(team));
  const label = (key: string) => d?.indicators.find((i) => i.id === key)?.text ?? key;
  const order = (key: string) => d?.indicators.findIndex((i) => i.id === key) ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="flex flex-col gap-1">
          <Link to="/fasilitator" className="text-sm text-primary underline">
            {t.back}
          </Link>
          <h1 className="text-2xl font-semibold">{t.title}</h1>
        </div>
        <Button onClick={() => window.print()}>{t.print}</Button>
      </div>
      <h1 className="hidden text-2xl font-semibold print:block">{t.title}</h1>
      <p className="text-sm text-muted">{t.lead}</p>
      <ErrorText>{q.error?.message}</ErrorText>
      {q.isPending && <p className="text-muted">{id.status.checking}</p>}

      {d && (
        <label className="flex flex-col gap-1 text-sm font-medium text-muted print:hidden sm:w-72">
          {t.filter}
          <select
            className="h-11 rounded-lg border border-[#b9c4da] bg-white px-3 font-normal text-ink"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
          >
            <option value="">{t.allTeams}</option>
            {teams.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      )}

      {d && !people.length && <p className="text-muted">{t.empty}</p>}

      {d && people.length > 0 && <Aggregate indicators={d.indicators} people={people} />}

      {d && people.length > 0 && <h2 className="text-lg font-semibold">{t.perPerson}</h2>}

      {people.map((p) => {
        const keys = Object.keys(p.items).sort((a, b) => order(a) - order(b));
        const weak = keys.filter((k) => p.items[k].tidak > 0);
        const good = keys.filter((k) => p.items[k].tidak === 0 && p.items[k].ya > 0);
        return (
          <Card key={`${p.name}|${p.partner}`} className="break-inside-avoid gap-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-lg font-semibold">{p.name}</span>
                <span className="text-sm text-muted">
                  {[p.partner, p.teams.join(', ')].filter(Boolean).join(' · ')}
                </span>
              </div>
              {p.share != null && <Pill tone={p.share >= 0.75 ? 'ok' : 'warn'}>{t.share(pct(p.share))}</Pill>}
            </div>
            <span className="text-sm text-muted">{t.meta(p.interviews, p.observers.join(', '))}</span>

            <section className="flex flex-col gap-1">
              <h2 className="font-semibold text-warn-fg">{t.weak(weak.length)}</h2>
              {weak.length ? (
                <ul className="flex flex-col gap-2">
                  {weak.map((k) => (
                    <li key={k} className="rounded-lg border border-[#e0a35c] bg-[#fdf6ec] px-3 py-2 text-sm">
                      <span className="font-medium">{label(k)}</span>{' '}
                      <span className="text-muted">{t.counts(p.items[k].ya, p.items[k].tidak)}</span>
                      {p.items[k].notes.length > 0 && (
                        <ul className="mt-1 list-disc pl-5">
                          {p.items[k].notes.map((n, i) => (
                            <li key={i}>
                              “{n.text}” <span className="text-muted">{t.noteBy(n.persona, n.observer)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">{t.noneWeak}</p>
              )}
            </section>

            <section className="flex flex-col gap-1">
              <h2 className="font-semibold text-primary">{t.good(good.length)}</h2>
              {good.length ? (
                <ul className="list-disc pl-5 text-sm">
                  {good.map((k) => (
                    <li key={k}>
                      {label(k)}
                      {p.items[k].notes.length > 0 && (
                        <span className="text-muted"> — {p.items[k].notes.map((n) => `“${n.text}”`).join('; ')}</span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">{t.noneGood}</p>
              )}
            </section>

            {p.notes.length > 0 && (
              <section className="flex flex-col gap-1">
                <h2 className="font-semibold">{t.general}</h2>
                <ul className="list-disc pl-5 text-sm">
                  {p.notes.map((n, i) => (
                    <li key={i}>
                      {n.text} <span className="text-muted">{t.noteBy(n.persona, n.observer)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </Card>
        );
      })}
    </div>
  );
}
