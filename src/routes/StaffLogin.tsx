// Fasilitator masuk dengan PIN acara (tanpa kode event).
import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Card, ErrorText, Logo, TextField } from '../components/ui';
import { id } from '../i18n/id';
import { api, ApiError, setToken, setViewTeam } from '../lib/api';

export default function StaffLogin() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [pin, setPin] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<{ token: string }>('/staff/login', {
        body: { pin, role: 'facilitator', displayName: name },
      });
      setToken(res.token);
      setViewTeam(null);
      client.clear();
      navigate('/fasilitator', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : id.errors.generic);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
      <div className="flex items-center justify-center gap-3">
        <Logo />
        <h1 className="text-2xl font-semibold">{id.staff.title}</h1>
      </div>
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-3">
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
          <TextField
            id="s-name"
            label={id.staff.name}
            placeholder={id.staff.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" disabled={busy || !pin}>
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
