// Layar umpan balik: perbandingan dengan kunci, jenis kesalahan, dan lembar observer.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const base = { unitOptions: ['kg'], options: [], percentGroup: null, blankAllowed: false, note: null };
const price = {
  ...base,
  answerType: 'price',
  unitRule: { std: 'kg', convert: { kg: 1 } },
  validation: { na: 'Tidak tersedia' },
};

function interview(session: 1 | 2, extra: object = {}) {
  return {
    id: `iv${session}`,
    session,
    round: 1,
    status: 'submitted',
    respondent: 'Bunga H.',
    persona: { name: session === 1 ? 'Bu Yusnita' : 'Pak Rahmat', profile: null },
    correct: session === 1 ? 1 : 2,
    scored: 2,
    questions: [
      {
        ...price,
        key: 'cabai',
        label: 'Cabai rawit',
        mine: { amount: 35500, unit: 'kg' },
        expected: { amount: 37000, unit: 'kg' },
        correct: session === 2,
        mistake: session === 2 ? null : 'stale',
        note: session === 2 ? null : 'Sebut harga naik karena hujan.',
      },
      {
        ...price,
        key: 'bawang',
        label: 'Bawang merah',
        mine: { amount: 43500, unit: 'kg' },
        expected: { amount: 43500, unit: 'kg' },
        correct: true,
        mistake: null,
        note: null,
      },
    ],
    observations:
      session === 1
        ? [
            {
              observer: 'Cahyo O.',
              staff: false,
              scores: { sapa: 'ya', netral: 'tidak' },
              itemNotes: { netral: 'Menyebut harga kemarin' },
              leading: 2,
              neutral: 1,
              notes: 'Ramah, tapi terburu-buru.',
            },
          ]
        : [],
    ...extra,
  };
}

let body: unknown;
let status: number;

beforeEach(() => {
  status = 200;
  body = {
    indicators: [
      { id: 'sapa', text: 'Menyapa, menyebut identitas dan tujuan wawancara' },
      { id: 'netral', text: 'Bersikap netral dan sopan' },
    ],
    score: {
      scores: { accuracy: 0.5, probing: 0.5 },
      sessions: { 1: { accuracy: 0.5, probing: 0.5 }, 2: { accuracy: null, probing: null } },
      total: 0.5,
    },
    interviews: [interview(1), interview(2, { status: 'in_progress' })],
  };
  setToken('tok');
  setViewTeam(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const path = url.split('?')[0].replace('/api', '');
      const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s });
      if (path === '/me')
        return json({
          me: { id: 'pt_1', eventId: 'e', teamId: 't', role: 'enumerator', displayName: 'Andi A.' },
          event: {},
        });
      if (path === '/feedback')
        return status === 200
          ? json(body)
          : json({ error: 'Umpan balik dibuka fasilitator setelah Sesi 2 selesai.' }, status);
      return json({}, 404);
    }),
  );
});

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/umpan-balik']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('umpan balik', () => {
  it('skor sendiri per sesi, kesalahan dengan penjelasan, dan catatan observer', async () => {
    show();
    expect(await screen.findByText(id.scores.mine)).toBeInTheDocument();
    expect(screen.getByTestId('fb-total')).toHaveTextContent('50');
    // Per interview: what was recorded (session 2 was not sent, so it is not in the score).
    expect(screen.getByText(id.feedback.accuracy(1, 2))).toBeInTheDocument();
    expect(screen.getByText(id.feedback.accuracy(2, 2))).toBeInTheDocument();

    // Only the answers to check are listed at first.
    expect(screen.getByText('Cabai rawit')).toBeInTheDocument();
    expect(screen.queryByText('Bawang merah')).not.toBeInTheDocument();
    expect(screen.getByText(id.feedback.mistakes.stale)).toBeInTheDocument();
    expect(screen.getByText('Rp35.500 per kg')).toBeInTheDocument();
    expect(screen.getByText('Rp37.000 per kg')).toBeInTheDocument();
    expect(screen.getByText('Sebut harga naik karena hujan.')).toBeInTheDocument();

    expect(screen.getByText('Cahyo O.')).toBeInTheDocument();
    expect(screen.getByText(id.feedback.counts(2, 1))).toBeInTheDocument();
    expect(screen.getByText('Bersikap netral dan sopan')).toBeInTheDocument();
    expect(screen.getByText('(Menyebut harga kemarin)')).toBeInTheDocument();
    expect(screen.getByText('Ramah, tapi terburu-buru.')).toBeInTheDocument();

    // Session 2: all right, not sent before closing, no observer.
    expect(screen.getByText(id.feedback.allRight)).toBeInTheDocument();
    expect(screen.getByText(id.feedback.notSent)).toBeInTheDocument();
    expect(screen.getByText(id.feedback.noObservers)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: id.feedback.all })[0]);
    expect(screen.getByText('Bawang merah')).toBeInTheDocument();
    expect(screen.getAllByText(id.feedback.right).length).toBeGreaterThan(0);
  });

  it('belum dibuka: pesan dari server', async () => {
    status = 409;
    show();
    expect(await screen.findByText('Umpan balik dibuka fasilitator setelah Sesi 2 selesai.')).toBeInTheDocument();
  });

  it('belum pernah jadi enumerator', async () => {
    body = { score: null, indicators: [], interviews: [] };
    show();
    expect(await screen.findByText(id.feedback.none)).toBeInTheDocument();
  });
});
