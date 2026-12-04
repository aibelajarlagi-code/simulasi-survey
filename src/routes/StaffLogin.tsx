// Fasilitator dan observer masuk dengan PIN event (SPEC 3).
import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Card, ErrorText, Logo, TextField } from '../components/ui';
import { id } from '../i18n/id';
import { api, ApiError, setToken, setViewTeam } from '../lib/api';

export default function StaffLogin() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [eventCode, setEventCode] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState<'facilitator' | 'observer'>('facilitator');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<{ token: string }>('/staff/login', {
        body: { joinCode: eventCode, pin, role, displayName: name },
      });
      setToken(res.token);
      setViewTeam(null);
      client.clear();
      navigate(role === 'facilitator' ? '/fasilitator' : '/staf/tim', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : id.errors.generic);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-8">
      <div className="flex items-center gap-3">
        <Logo />
        <h1 className="text-2xl font-semibold">{id.staff.title}</h1>
      </div>
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <TextField
            id="s-event"
            label={id.staff.eventCode}
            autoComplete="off"
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value.toUpperCase())}
            required
          />
          <TextField
            id="s-pin"
            label={id.staff.pin}
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            required
          />
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium text-muted">{id.staff.role}</legend>
            <div className="flex overflow-hidden rounded-lg border border-primary">
              {(['facilitator', 'observer'] as const).map((r) => (
                <label key={r} className="flex-1">
                  <input
                    type="radio"
                    name="role"
                    value={r}
                    checked={role === r}
                    onChange={() => setRole(r)}
                    className="peer sr-only"
                  />
                  <span className="flex min-h-11 cursor-pointer items-center justify-center text-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink">
                    {id.roles[r]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <TextField
            id="s-name"
            label={id.staff.name}
            placeholder={id.staff.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" disabled={busy || !eventCode || !pin}>
            {id.staff.submit}
          </Button>
          <ErrorText>{error}</ErrorText>
        </form>
      </Card>
      <Link to="/masuk" className="self-center py-2 text-sm text-primary underline">
        {id.staff.back}
      </Link>
    </main>
  );
}
