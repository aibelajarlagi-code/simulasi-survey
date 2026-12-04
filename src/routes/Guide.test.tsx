// Layar panduan responden: geser manual (Sesi 1) dan mengikuti enumerator (Sesi 2).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const base = {
  unitOptions: [],
  unitRule: {},
  options: [],
  percentGroup: null,
  blankAllowed: false,
  note: null,
  prior: null,
  challenge: null,
};
const QUESTIONS = [
  {
    ...base,
    key: 'nama_pasar',
    label: 'Nama pasar',
    answerType: 'text',
    validation: { required: true },
    text: 'Nama pasar?',
    answer: { text: 'Pasar Cik Puan' },
  },
  {
    ...base,
    key: 'cabai_rawit',
    label: 'Cabai rawit',
    answerType: 'price',
    unitOptions: ['kg'],
    unitRule: { std: 'kg', convert: { kg: 1 } },
    validation: { required: true, na: 'Tidak tersedia' },
    text: 'Harga cabai rawit per kg hari ini?',
    answer: { amount: 37000, unit: 'kg', period: null },
    prior: 35500,
    challenge: {
      kind: 'periode',
      first: 'Sebut angka kemarin: "Rp35.500 per kg".',
      probe: 'Enumerator menegaskan periodenya tanpa menyodorkan angka.',
      then: 'Koreksi: "Kalau hari ini Rp37.000 per kg."',
      trap: 'Bila enumerator bertanya "masih sama, ya?", jawab "iya" saja.',
    },
  },
  {
    ...base,
    key: 'jual_gula',
    label: 'Menjual gula?',
    answerType: 'choice',
    options: ['Ya', 'Tidak'],
    validation: { required: true },
    text: 'Apakah menjual gula?',
    answer: { choice: 1 },
  },
  {
    ...base,
    key: 'gula',
    label: 'Gula pasir',
    answerType: 'price',
    unitOptions: ['kg'],
    unitRule: { std: 'kg' },
    validation: { required: true },
    text: 'Harga gula?',
    answer: null,
    showIf: { any: [{ q: 'jual_gula', in: [0] }] },
  },
  {
    ...base,
    key: 'alasan',
    label: 'Alasan',
    answerType: 'multi_choice',
    options: ['Pasokan', 'Cuaca', 'Lainnya, sebutkan'],
    validation: { required: true },
    text: 'Apa alasannya?',
    answer: { choices: [0, 1] },
    note: 'Jawab ragu-ragu dulu.',
  },
];

let session: 1 | 2;
let follow: Record<string, unknown>;
let guideStatus: number;

function guide() {
  return {
    session,
    round: 3,
    myRole: 'respondent',
    myRound: { round: 3, enumerator: 'Cahyo O.' },
    persona: {
      key: 'r1',
      name: 'Bu Yusnita',
      profile: 'Pedagang cabai',
      channel: 'face_to_face',
      difficulty: 2,
      note: null,
    },
    instrument: { title: 'PIHPS Pasar Tradisional', period: 'hari ini', currentLabel: 'hari ini' },
    questions: QUESTIONS,
  };
}

beforeEach(() => {
  session = 1;
  guideStatus = 200;
  follow = { session: 2, round: 3, myRound: 3, playingNow: true, interview: null, currentKey: null, atSummary: false };
  setToken('tok');
  setViewTeam(null);
  vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const path = url.split('?')[0].replace('/api', '');
      const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
      if (path === '/me')
        return json({ me: { id: 'pt_1', eventId: 'e', teamId: 't', role: 'enumerator', displayName: 'X' }, event: {} });
      if (path === '/guide')
        return guideStatus === 200 ? json(guide()) : json({ error: 'Kirim dulu wawancara Anda.' }, guideStatus);
      if (path === '/guide/follow') return json(follow);
      return json({}, 404);
    }),
  );
});

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/panduan']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const answer = () => screen.getByTestId('guide-answer').textContent;

describe('panduan responden', () => {
  it('Sesi 1: jawaban persona per pertanyaan, digeser sendiri, mengikuti skip logic persona', async () => {
    show();
    expect(await screen.findByText('Bu Yusnita')).toBeInTheDocument();
    expect(screen.getByText(id.guide.myRound(3, 'Cahyo O.'))).toBeInTheDocument();
    expect(screen.getByText(id.guide.paper)).toBeInTheDocument();
    expect(answer()).toBe('Pasar Cik Puan');
    // Gula is skipped on this persona's path: 4 of 5 questions.
    expect(screen.getByText(id.guide.position(1, 4))).toBeInTheDocument();

    expect(screen.getByText(id.guide.challengeCount(1))).toBeInTheDocument();
    expect(screen.queryByTestId('guide-challenge')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: id.guide.next }));
    expect(answer()).toBe('Rp37.000 per kg');
    // The challenge: what to say first, which probing earns the right answer, then the right answer.
    const challenge = screen.getByTestId('guide-challenge');
    expect(challenge).toHaveTextContent('Sebut angka kemarin');
    expect(challenge).toHaveTextContent(id.guide.challengeProbe);
    expect(challenge).toHaveTextContent('masih sama, ya?');
    expect(screen.getByRole('option', { name: /⚑ Cabai rawit/ })).toBeInTheDocument();
    expect(screen.getByText('Rp35.500/kg')).toBeInTheDocument();

    // Swipe left: next question.
    const card = screen.getByText('Cabai rawit').parentElement!;
    fireEvent.touchStart(card, { touches: [{ clientX: 300 }] });
    fireEvent.touchEnd(card, { changedTouches: [{ clientX: 100 }] });
    expect(answer()).toBe('Tidak');
    fireEvent.click(screen.getByRole('button', { name: id.guide.next }));
    expect(screen.getByText('Alasan')).toBeInTheDocument();
    expect(answer()).toBe('Pasokan; Cuaca');
    expect(screen.getByText('Jawab ragu-ragu dulu.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: id.guide.next })).toBeDisabled();
  });

  it('Sesi 2: layar mengikuti pertanyaan enumerator, bisa pindah manual dan kembali mengikuti', async () => {
    session = 2;
    follow = { ...follow, interview: { id: 'iv1', status: 'in_progress' }, currentKey: 'cabai_rawit' };
    show();
    expect(await screen.findByText(id.guide.following)).toBeInTheDocument();
    expect(await screen.findByText('Rp37.000 per kg')).toBeInTheDocument();
    expect(screen.getByText(id.guide.position(2, 4))).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: id.guide.prev }));
    expect(screen.getAllByText(id.guide.manual).length).toBeGreaterThan(0);
    expect(answer()).toBe('Pasar Cik Puan');
    fireEvent.click(screen.getByRole('button', { name: id.guide.follow }));
    expect(await screen.findByText('Rp37.000 per kg')).toBeInTheDocument();
  });

  it('Sesi 2: pertanyaan yang seharusnya terlewati ditandai, menunggu enumerator memulai', async () => {
    session = 2;
    show();
    expect(await screen.findByText(id.guide.waiting)).toBeInTheDocument();
    follow = { ...follow, interview: { id: 'iv1', status: 'in_progress' }, currentKey: 'gula' };
    fireEvent.click(screen.getByRole('button', { name: id.guide.manual }));
    fireEvent.click(screen.getByRole('button', { name: id.guide.follow }));
    expect(await screen.findByText(id.guide.offPath)).toBeInTheDocument();
  });

  it('pesan server ditampilkan bila panduan belum boleh dibuka', async () => {
    guideStatus = 409;
    show();
    expect(await screen.findByText('Kirim dulu wawancara Anda.')).toBeInTheDocument();
  });
});
