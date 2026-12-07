// Staf memilih tim yang dipantau.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { Card, ErrorText } from '../components/ui';
import { id } from '../i18n/id';
import { api, getViewTeam, setViewTeam } from '../lib/api';
import type { TeamListItem } from '../lib/types';

export default function TeamPicker() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const teams = useQuery({ queryKey: ['teams'], queryFn: () => api<{ teams: TeamListItem[] }>('/teams') });
  const current = getViewTeam();

  function pick(code: string) {
    setViewTeam(code);
    client.removeQueries({ queryKey: ['home'] });
    navigate('/beranda');
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{id.staff.pickTeam}</h1>
        <p className="mt-1 text-sm text-muted">{id.staff.pickTeamLead}</p>
      </div>
      <ErrorText>{teams.error?.message}</ErrorText>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {teams.data?.teams.map((t) => (
          <button
            key={t.code}
            type="button"
            onClick={() => pick(t.code)}
            className="text-left"
            aria-current={t.code === current ? 'true' : undefined}
          >
            <Card className={`h-full hover:border-primary ${t.code === current ? 'border-2 border-primary' : ''}`}>
              <span className="font-semibold">{t.name}</span>
              {t.members.length > 0 && (
                <ul className="list-disc pl-5 text-sm text-muted">
                  {t.members.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              )}
            </Card>
          </button>
        ))}
      </div>
    </div>
  );
}
