// SPEC 5.1: kode event -> kode tim -> pilih nama.
import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Card, ErrorText, Logo, Pill, TextField } from '../components/ui';
import { id } from '../i18n/id';
import { api, ApiError, setToken, setViewTeam } from '../lib/api';
import type { LookupResponse } from '../lib/types';

export default function Join() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [eventCode, setEventCode] = useState('');
  const [teamCode, setTeamCode] = useState('');
  const [found, setFound] = useState<LookupResponse | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function lookup(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      setFound(await api<LookupResponse>('/join/lookup', { body: { joinCode: eventCode, teamCode } }));
      setMemberId(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : id.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  async function join() {
    if (!found || !memberId) return;
    setError('');
    setBusy(true);
    try {
      const res = await api<{ token: string }>('/join', {
        body: { joinCode: eventCode, teamCode, participantId: memberId },
      });
      setToken(res.token);
      setViewTeam(null);
      client.clear();
      navigate('/beranda', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : id.errors.generic);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <Logo size="lg" />
        <div className="flex flex-col items-center">
          <h1 className="text-2xl font-semibold">{id.app.name}</h1>
          <span className="text-sm font-medium text-primary">{id.app.madeBy}</span>
        </div>
        <p className="text-sm text-muted">{id.app.subtitle}</p>
      </div>

      <Card>
        <h2 className="text-base font-semibold">{id.join.title}</h2>
        <form onSubmit={lookup} className="flex flex-col gap-3">
          <TextField
            id="event"
            label={id.join.eventCode}
            placeholder={id.join.eventPlaceholder}
            autoComplete="off"
            autoCapitalize="characters"
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value.toUpperCase())}
            required
          />
          <TextField
            id="team"
            label={id.join.teamCode}
            placeholder={id.join.teamPlaceholder}
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={6}
            value={teamCode}
            onChange={(e) => {
              setTeamCode(e.target.value.toUpperCase());
              setFound(null);
            }}
            required
          />
          {!found && (
            <Button type="submit" disabled={busy || !eventCode || teamCode.length < 6}>
              {id.join.find}
            </Button>
          )}
        </form>

        {found && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium text-muted">
              {id.join.pickName(
                `${found.team.name} · ${found.team.cluster}${found.team.instrument ? ', ' + found.team.instrument : ''}`,
              )}
            </legend>
            {found.members.map((m) => (
              <label
                key={m.id}
                className="flex min-h-13 cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2 has-checked:border-primary has-checked:bg-active"
              >
                <input
                  type="radio"
                  name="member"
                  value={m.id}
                  checked={memberId === m.id}
                  onChange={() => setMemberId(m.id)}
                  className="size-5 accent-primary"
                />
                <span className="flex-1">
                  <span className="font-medium">{m.displayName}</span>
                  {m.partnerName && <span className="text-sm text-muted"> · {m.partnerName}</span>}
                </span>
                <Pill tone="soft">{id.roles[m.role]}</Pill>
              </label>
            ))}
            <p className="text-xs text-muted">{id.join.replaceNote}</p>
            <Button onClick={join} disabled={busy || !memberId}>
              {id.join.submit}
            </Button>
          </fieldset>
        )}
        <ErrorText>{error}</ErrorText>
      </Card>

      <Link to="/masuk/staf" className="self-center py-2 text-sm text-primary underline">
        {id.join.staffLink}
      </Link>
      <p className="text-xs text-muted">{id.app.dummyNote}</p>
    </main>
  );
}
