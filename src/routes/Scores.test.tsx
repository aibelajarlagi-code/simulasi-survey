// Dasbor skor fasilitator: per peserta dengan Sesi 1 vs Sesi 2, penghargaan individu, rekap lembaga dan survei.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const sc = (accuracy: number | null, probing: number | null) => ({ accuracy, probing });
const person = (name: string, partner: string, total: number, s1: number, s2: number) => ({
  id: name,
  name,
  partner,
  teamCode: 'A',
  team: 'Tim 1',
  survey: 'PIHPS Pasar Tradisional',
  scores: sc((s1 + s2) / 2, 0.8),
  sessions: { 1: sc(s1, 0.7), 2: sc(s2, 0.9) },
  total,
  detail: { answers: 40, correct: 30, observations: 2 },
});
const group = (name: string) => ({
  name,
  people: 2,
  scores: sc(0.7, 0.8),
  sessions: { 1: sc(0.6, 0.7), 2: sc(0.8, 0.9) },
  total: 0.75,
});

beforeEach(() => {
  setToken('tok');
  setViewTeam(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const path = url.split('?')[0].replace('/api', '');
      const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200 });
      if (path === '/me')
        return json({
          me: { id: 'f', eventId: 'e', teamId: null, role: 'facilitator', displayName: 'Fasil' },
          event: {},
        });
      if (path === '/facilitator/scores')
        return json({
          weights: { accuracy: 1, probing: 1 },
          individuals: [person('Bunga H.', 'BPS Riau', 0.6, 0.5, 0.7), person('Andi A.', 'Mitra X', 0.9, 0.8, 1)],
          partners: [group('BPS Riau'), group('Mitra X')],
          surveys: [group('PIHPS Pasar Tradisional')],
          awards: [
            {
              key: 'most_accurate',
              component: 'accuracy',
              value: 0.9,
              winners: [{ id: 'Andi A.', name: 'Andi A.', partner: 'Mitra X', team: 'Tim 1' }],
            },
            { key: 'best_probing', component: 'probing', value: null, winners: [] },
          ],
        });
      return json({});
    }),
  );
});

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/skor']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const names = () =>
  within(screen.getAllByRole('table')[0])
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].querySelector('b')?.textContent);

describe('dasbor skor', () => {
  it('peserta diurutkan menurut total, dengan Sesi 1 dan Sesi 2', async () => {
    show();
    expect(await screen.findByText(id.scores.individuals)).toBeInTheDocument();
    expect(names()).toEqual(['Andi A.', 'Bunga H.']);
    expect(screen.getByText(id.scores.perSession('80', '100'))).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(id.scores.sortBy), { target: { value: 'name' } });
    expect(names()).toEqual(['Andi A.', 'Bunga H.']);
    fireEvent.change(screen.getByLabelText(id.scores.sortBy), { target: { value: 'team' } });
    expect(names()).toEqual(['Bunga H.', 'Andi A.']);
  });

  it('penghargaan individu dan rekap lembaga dan survei, tanpa peringkat kelompok', async () => {
    show();
    expect(await screen.findByText('Andi A. (Mitra X)')).toBeInTheDocument();
    expect(screen.getByText(id.scores.noWinner)).toBeInTheDocument();
    expect(screen.getByText(id.scores.partners)).toBeInTheDocument();
    expect(screen.getByText(id.scores.surveys)).toBeInTheDocument();
    expect(screen.getAllByText(id.scores.groupsHint)).toHaveLength(2);
    expect(screen.getAllByRole('table')).toHaveLength(1);
    expect(screen.getByRole('button', { name: id.scores.csvSurveys })).toBeInTheDocument();
  });
});
