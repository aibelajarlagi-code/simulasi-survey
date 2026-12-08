// Masuk peserta tanpa kode: pilih nama dari daftar acara, isi instansi, lalu masuk.
// "Lainnya" untuk peserta pengganti: tulis nama sendiri dan pilih peserta yang digantikan (yang belum pernah masuk).
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Card, ErrorText, Logo, TextField } from '../components/ui';
import { id } from '../i18n/id';
import { api, ApiError, setToken, setViewTeam } from '../lib/api';
import type { PeopleResponse, Person } from '../lib/types';

const OTHER = '__lainnya';
const selectCls =
  'h-11 w-full rounded-lg border border-[#b9c4da] bg-white px-3 text-base text-ink outline-none focus:ring-2 focus:ring-primary';
const labelOf = (p: Person) => (p.survey ? `${p.displayName} · ${p.survey}` : p.displayName);

export default function Join() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const people = useQuery({ queryKey: ['join-people'], queryFn: () => api<PeopleResponse>('/join/people') });
  const [pick, setPick] = useState('');
  const [replaceId, setReplaceId] = useState('');
  const [name, setName] = useState('');
  const [partner, setPartner] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const list = people.data?.people ?? [];
  const other = pick === OTHER;
  const chosen = list.find((p) => p.id === pick);
  const free = list.filter((p) => !p.joined);

  function choose(value: string) {
    setPick(value);
    setReplaceId('');
    setError('');
    setPartner(list.find((p) => p.id === value)?.partnerName ?? '');
  }

  async function join(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = other
        ? { replaceId, displayName: name, partnerName: partner }
        : { participantId: pick, partnerName: partner };
      const res = await api<{ token: string }>('/join', { body });
      setToken(res.token);
      setViewTeam(null);
      client.clear();
      navigate('/beranda', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : id.errors.generic);
      setBusy(false);
    }
  }

  const ready = partner.trim() && (other ? name.trim() && replaceId : chosen);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <Logo size="lg" />
        <div className="flex flex-col items-center">
          <h1 className="text-2xl font-semibold">{id.app.name}</h1>
          <span className="text-sm font-medium text-primary">{id.app.madeBy}</span>
        </div>
        <p className="text-sm text-muted">
          {id.app.subtitle}
          <br />
          {id.app.organizer}
        </p>
      </div>

      <Card>
        <h2 className="text-base font-semibold">{id.join.title}</h2>
        {people.isPending ? (
          <p className="text-sm text-muted">{id.join.loading}</p>
        ) : !list.length ? (
          <ErrorText>{people.isError ? id.errors.network : id.join.noPeople}</ErrorText>
        ) : (
          <form onSubmit={join} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="name-pick" className="text-sm font-medium text-muted">
                {id.join.pickLabel}
              </label>
              <select id="name-pick" className={selectCls} value={pick} onChange={(e) => choose(e.target.value)}>
                <option value="">{id.join.pickPlaceholder}</option>
                {list.map((p) => (
                  <option key={p.id} value={p.id}>
                    {labelOf(p)}
                  </option>
                ))}
                <option value={OTHER}>{id.join.other}</option>
              </select>
            </div>

            {chosen && <p className="text-sm text-muted">{id.join.teamOf(chosen.team, chosen.survey)}</p>}

            {other && (
              <>
                <TextField
                  id="own-name"
                  label={id.join.ownName}
                  autoComplete="name"
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="replace" className="text-sm font-medium text-muted">
                    {id.join.replaceLabel}
                  </label>
                  <select
                    id="replace"
                    className={selectCls}
                    value={replaceId}
                    onChange={(e) => setReplaceId(e.target.value)}
                    required
                  >
                    <option value="">{id.join.pickPlaceholder}</option>
                    {free.map((p) => (
                      <option key={p.id} value={p.id}>
                        {labelOf(p)}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted">{id.join.replaceHint}</p>
                </div>
              </>
            )}

            {(chosen || other) && (
              <TextField
                id="partner"
                label={id.join.partnerLabel}
                placeholder={id.join.partnerPlaceholder}
                autoComplete="organization"
                maxLength={80}
                value={partner}
                onChange={(e) => setPartner(e.target.value)}
                required
              />
            )}

            {chosen?.joined && <p className="text-xs text-muted">{id.join.replaceNote}</p>}
            <Button type="submit" disabled={busy || !ready}>
              {id.join.submit}
            </Button>
            <ErrorText>{error}</ErrorText>
          </form>
        )}
      </Card>

      <Link to="/masuk/staf" className="self-center py-2 text-sm text-primary underline">
        {id.join.staffLink}
      </Link>
      <p className="text-xs text-muted">{id.app.dummyNote}</p>
    </main>
  );
}
