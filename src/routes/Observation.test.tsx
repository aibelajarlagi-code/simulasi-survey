// Form observasi: peserta yang jadi observer di ronde itu (Tahap 4) dan staf observer.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const INDICATORS = [
  { id: 'sapa', group: 'Sikap dan Probing', text: 'Menyapa, menyebut identitas dan tujuan wawancara' },
  { id: 'netral', group: 'Sikap dan Probing', text: 'Bersikap netral dan sopan' },
];

let role: string;
let slots: unknown[];
let puts: { path: string; body: Record<string, unknown> }[];

beforeEach(() => {
  role = 'enumerator';
  puts = [];
  localStorage.clear();
  slots = [
    {
      session: 1,
      round: 1,
      current: false,
      enumerator: 'Andi A.',
      respondent: 'Bunga H.',
      persona: 'Bu Yusnita',
      status: 'submitted',
      observation: { scores: { sapa: 'ya' }, itemNotes: {}, leading: 1, neutral: 0, notes: 'Ronde satu' },
    },
    {
      session: 1,
      round: 3,
      current: true,
      enumerator: 'Cahyo O.',
      respondent: 'Andi A.',
      persona: 'Pak Rahmat',
      status: 'not_started',
      observation: null,
    },
  ];
  setToken('tok');
  setViewTeam(role === 'enumerator' ? null : 'PSR1KQ');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = url.split('?')[0].replace('/api', '');
      const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
      if (path === '/me')
        return json({ me: { id: 'pt_2', eventId: 'e', teamId: 't', role, displayName: 'Bunga H.' }, event: {} });
      if (init?.method === 'PUT') {
        puts.push({ path, body: JSON.parse(String(init.body)) });
        return json({ saved: true });
      }
      if (path === '/observe') return json({ session: 1, round: 3, indicators: INDICATORS, slots });
      if (path === '/observations')
        return json({
          indicators: INDICATORS,
          interviews: [
            { id: 'iv9', status: 'in_progress', persona: 'Bu Yusnita', enumerator: 'Andi A.', observation: null },
          ],
        });
      return json({}, 404);
    }),
  );
});

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/observasi']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('form observasi peserta', () => {
  it('membuka ronde berjalan dan menyimpan ke ronde itu', async () => {
    show();
    expect(await screen.findByText(id.observation.peerWho('Cahyo O.', 'Andi A.', 'Pak Rahmat'))).toBeInTheDocument();
    expect(screen.getByText(id.observation.ivStatus.not_started)).toBeInTheDocument();
    expect(screen.getByLabelText(id.observation.pick)).toHaveValue('1-3');

    const yes = screen.getAllByRole('radio', { name: id.observation.marks.ya });
    fireEvent.click(yes[1]);
    fireEvent.click(screen.getByRole('button', { name: id.observation.save }));
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(puts[0]).toMatchObject({ path: '/observe/1/3', body: { scores: { netral: 'ya' } } });
    expect(await screen.findAllByText(id.observation.saved)).not.toHaveLength(0);
  });

  it('lembar ronde sebelumnya bisa dibuka dan dilengkapi', async () => {
    show();
    const pick = await screen.findByLabelText(id.observation.pick);
    fireEvent.change(pick, { target: { value: '1-1' } });
    expect(screen.getByText(id.observation.ivStatus.submitted)).toBeInTheDocument();
    expect(screen.getByLabelText(id.observation.notes)).toHaveValue('Ronde satu');
    fireEvent.change(screen.getByLabelText(id.observation.notes), { target: { value: 'Ronde satu, lengkap' } });
    fireEvent.click(screen.getByRole('button', { name: id.observation.save }));
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(puts[0]).toMatchObject({
      path: '/observe/1/1',
      body: { scores: { sapa: 'ya' }, leading: 1, notes: 'Ronde satu, lengkap' },
    });
  });

  it('belum jadi observer: pesan arahan', async () => {
    slots = [];
    show();
    expect(await screen.findByText(id.observation.peerNone)).toBeInTheDocument();
  });

  it('staf observer tetap menyimpan per wawancara', async () => {
    role = 'observer';
    setViewTeam('PSR1KQ');
    show();
    const yes = await screen.findAllByRole('radio', { name: id.observation.marks.ya });
    fireEvent.click(yes[0]);
    fireEvent.click(screen.getByRole('button', { name: id.observation.save }));
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(puts[0]).toMatchObject({ path: '/observations/iv9', body: { scores: { sapa: 'ya' } } });
  });
});
