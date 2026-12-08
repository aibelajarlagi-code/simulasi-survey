// Layar wawancara, jadwal kelompok, dan observasi.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useNavigate, type NavigateFunction } from 'react-router';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const QUESTIONS = [
  {
    key: 'cabai_rawit',
    label: 'Cabai rawit merah',
    answerType: 'price',
    unitOptions: ['kg', 'ons'],
    unitRule: { std: 'kg', convert: { kg: 1, ons: 10 } },
    options: [],
    percentGroup: null,
    blankAllowed: true,
    validation: { na: 'Tidak tersedia', required: true },
    text: 'Berapa harga cabai rawit merah per kg hari ini?',
    referencePeriod: 'hari ini',
    probeHints: {
      neutral: ['Boleh disebutkan angkanya?'],
      avoid: ['Apakah cabai rawit merah masih sama dengan kemarin?'],
      note: 'Tanyakan kondisi pasokan.',
    },
    pitfalls: [],
    history: [37000, 37500, 37200, 37800, 38000],
  },
  {
    key: 'kondisi',
    label: 'Kondisi pasokan',
    answerType: 'choice',
    unitOptions: [],
    unitRule: {},
    options: ['Meningkat', 'Sama', 'Menurun'],
    percentGroup: null,
    blankAllowed: false,
    validation: { required: true, ordinal: true, score: [1, 0, -1] },
    text: 'Bagaimana pasokan dibanding kemarin?',
    referencePeriod: null,
    probeHints: {},
    pitfalls: [],
    history: [1, 1],
  },
];

function interview(over: Record<string, unknown> = {}) {
  return {
    interview: {
      id: 'iv1',
      status: 'in_progress',
      channel: 'face_to_face',
      startedAt: '2026-11-06T02:00:00Z',
      submittedAt: null,
      enumerator: { id: 'pt_2', name: 'Bunga H.' },
      respondent: 'Cahyo O.',
      session: 2,
      round: 2,
      canEdit: true,
    },
    persona: { key: 'r1', name: 'Pedagang A', profile: 'Pasar A', difficulty: 1 },
    instrument: {
      title: 'PIHPS',
      currentPeriod: 'hari ini',
      prevLabel: 'kemarin',
      periods: ['hari ini', 'kemarin'],
      reasons: ['Pasokan berkurang'],
      pitfalls: ['Harga transaksi, bukan harga tawar'],
      groups: [],
      panel: true,
      reasonAnyChange: false,
      priceThreshold: 0.2,
    },
    questions: QUESTIONS,
    peers: {},
    answers: {},
    draft: { flags: [], evidence: false, evidenceNote: '', index: 0 },
    qualityFlags: [],
    photos: [],
    ...over,
  };
}

type Call = { method: string; path: string; body: unknown };
let calls: Call[];
let iv: ReturnType<typeof interview>;
let role: string;

beforeEach(() => {
  calls = [];
  iv = interview();
  role = 'enumerator';
  setToken('tok');
  setViewTeam(role === 'observer' ? 'PSR1KQ' : null);
  try {
    localStorage.removeItem('sf.draft.iv1');
    localStorage.removeItem('sf.obs.pt_2.iv1');
  } catch {
    // ignore
  }
  vi.stubGlobal('confirm', () => true);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = url.split('?')[0].replace('/api', '');
      const method = init?.method ?? 'GET';
      calls.push({ method, path, body: init?.body ? JSON.parse(init.body as string) : null });
      const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
      if (path === '/me')
        return json({
          me: { id: 'pt_2', eventId: 'e', teamId: role === 'observer' ? null : 't', role, displayName: 'X' },
          event: {},
        });
      if (path === '/home')
        return json({
          event: { phase: 'interview' },
          team: { code: 'PSR1KQ', name: 'Tim 1', cluster: 'Pasar', instrument: 'PIHPS', period: null },
          members: [],
          interviews: { open: true, inProgress: 0, submitted: 0 },
          activity: [],
        });
      if (path === '/interviews/iv1' && method === 'GET') return json(iv);
      if (path === '/interviews' && method === 'GET')
        return json({
          open: true,
          phase: 'session2',
          session: 2,
          round: 2,
          slots: [
            {
              session: 1,
              round: 1,
              current: false,
              enumerator: { id: 'pt_1', name: 'Andi A.' },
              respondent: { id: 'pt_2', name: 'Bunga H.' },
              observers: [{ id: 'pt_3', name: 'Cahyo O.' }],
              persona: { key: 'r2', name: 'Pedagang B', profile: 'Pasar A', channel: 'phone', difficulty: 2 },
              interview: { id: 'iv9', status: 'submitted', answered: 10 },
              canStart: false,
            },
            {
              session: 2,
              round: 2,
              current: true,
              enumerator: { id: 'pt_2', name: 'Bunga H.' },
              respondent: { id: 'pt_3', name: 'Cahyo O.' },
              observers: [{ id: 'pt_1', name: 'Andi A.' }],
              persona: { key: 'r1', name: 'Pedagang A', profile: 'Pasar A', channel: 'face_to_face', difficulty: 1 },
              interview: null,
              canStart: true,
            },
          ],
        });
      if (path === '/interviews' && method === 'POST') return json({ id: 'iv1' }, 201);
      if (path === '/observations')
        return json({
          indicators: [
            { id: 'netral', group: 'Sikap dan Probing', text: 'Bersikap netral dan sopan' },
            { id: 'porsi_pasar', group: 'Ketepatan Angka', text: 'Pasokan: menanyakan porsi pasar utama' },
          ],
          interviews: [
            { id: 'iv1', status: 'in_progress', persona: 'Pedagang A', enumerator: 'Bunga H.', observation: null },
          ],
        });
      return json({ ok: true });
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <GrabNavigate />
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const nav: { go: NavigateFunction | null } = { go: null };
function GrabNavigate() {
  const go = useNavigate();
  useEffect(() => {
    nav.go = go;
  }, [go]);
  return null;
}

const typeAmount = async (value: string) =>
  fireEvent.change(await screen.findByLabelText(id.interview.answer), { target: { value } });

describe('wawancara satu pertanyaan per layar', () => {
  it('menampilkan pertanyaan apa adanya dan berpindah ke pertanyaan berikutnya', async () => {
    renderAt('/wawancara/iv1');
    expect(await screen.findByText(id.interview.readAsIs)).toBeInTheDocument();
    expect(screen.getByText(QUESTIONS[0].text)).toBeInTheDocument();
    expect(screen.queryByText(QUESTIONS[1].text)).toBeNull();
    expect(screen.getByText(id.interview.compareLater)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: id.interview.nextBtn }));
    expect(await screen.findByText(QUESTIONS[1].text)).toBeInTheDocument();
  });

  it('harga komoditas melonjak: peringatan, saran probing, dan alasan wajib, tanpa tiga konfirmasi', async () => {
    renderAt('/wawancara/iv1');
    await typeAmount('45.000');
    expect(await screen.findByText(/Naik 18,4% dari kemarin/)).toBeInTheDocument();
    expect(screen.getByText(/Apa yang membuat cabai rawit merah naik/)).toBeInTheDocument();
    expect(screen.getByLabelText(id.interview.reason)).toBeInTheDocument();
    expect(screen.queryByText(id.interview.confirmTitle)).not.toBeInTheDocument();
  });

  it('harga 0 ditolak dan diarahkan ke "Tidak tersedia"', async () => {
    renderAt('/wawancara/iv1');
    await typeAmount('0');
    expect(await screen.findByText(/Harga tidak boleh 0/)).toBeInTheDocument();
    expect(screen.getByText(id.interview.mustFix)).toBeInTheDocument();
  });

  it('menyimpan draf ke server secara otomatis', async () => {
    renderAt('/wawancara/iv1');
    await typeAmount('38.500');
    await waitFor(
      () => expect(calls.some((c) => c.method === 'PUT' && c.path === '/interviews/iv1/draft')).toBe(true),
      { timeout: 4000 },
    );
    const put = calls.find((c) => c.method === 'PUT')!;
    expect(put.body).toMatchObject({ answers: { cabai_rawit: { amount: 38500, unit: 'kg', period: 'hari ini' } } });
  });

  it('isian tetap ada setelah pindah ke tab lain lalu kembali (bug 6 Nov)', async () => {
    renderAt('/wawancara/iv1');
    await typeAmount('38.500');
    // Leave before the autosave timer fires: leaving the screen saves at once.
    act(() => nav.go!('/input'));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/interviews/iv1/draft')).toBe(true));
    act(() => nav.go!('/wawancara/iv1'));
    expect(await screen.findByLabelText(id.interview.answer)).toHaveValue('38500');
  });

  it('ringkasan menyebut yang kurang; setelah lengkap wawancara terkirim', async () => {
    renderAt('/wawancara/iv1');
    fireEvent.click(await screen.findByRole('button', { name: id.interview.summaryBtn }));
    // Pertanyaan kosong tidak menghalangi: hanya ada catatan.
    expect(screen.getByTestId('empty-note')).toBeInTheDocument();
    expect(screen.queryByText(id.interview.notReady)).toBeNull();
    // Kesalahan yang harus diperbaiki (harga 0) tetap menghalangi pengiriman.
    fireEvent.click(screen.getByRole('button', { name: `${id.interview.position(1, 2)}: Cabai rawit merah` }));
    await typeAmount('0');
    fireEvent.click(screen.getAllByRole('button', { name: id.interview.summaryBtn })[0]);
    fireEvent.click(screen.getByRole('button', { name: id.interview.submit }));
    expect(await screen.findByText(id.interview.notReady)).toBeInTheDocument();
    expect(calls.some((c) => c.path === '/interviews/iv1/submit')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: `${id.interview.position(1, 2)}: Cabai rawit merah` }));
    await typeAmount('45.000');
    fireEvent.change(screen.getByLabelText(id.interview.reason), { target: { value: 'Pasokan berkurang' } });
    fireEvent.click(screen.getByRole('button', { name: id.interview.nextBtn }));
    fireEvent.click(await screen.findByRole('radio', { name: 'Sama' }));
    fireEvent.click(screen.getAllByRole('button', { name: id.interview.summaryBtn })[0]);
    fireEvent.click(screen.getByRole('button', { name: id.interview.submit }));

    await waitFor(() =>
      expect(calls.some((c) => c.method === 'POST' && c.path === '/interviews/iv1/submit')).toBe(true),
    );
    const lastDraft = calls.filter((c) => c.path === '/interviews/iv1/draft').at(-1)!;
    expect(lastDraft.body).toMatchObject({
      answers: {
        cabai_rawit: {
          amount: 45000,
          reason: 'Pasokan berkurang',
        },
        kondisi: { choice: 1 },
      },
    });
    expect(await screen.findByRole('heading', { name: id.interviews.title })).toBeInTheDocument();
  });

  it('wawancara yang sudah dikirim hanya bisa dibaca', async () => {
    iv = interview({
      interview: { ...interview().interview, status: 'submitted', canEdit: false },
      answers: { cabai_rawit: { amount: 38000, unit: 'kg', period: 'hari ini' }, kondisi: { choice: 1 } },
    });
    renderAt('/wawancara/iv1');
    expect(await screen.findByLabelText(id.interview.answer)).toBeDisabled();
    expect(screen.getByText(id.interview.submitted)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: id.interview.summaryBtn }));
    expect(screen.queryByRole('button', { name: id.interview.submit })).toBeNull();
  });
});

describe('jadwal kelompok', () => {
  it('jadwal per sesi; Mulai membuat wawancara ronde ini lalu membuka pertanyaan pertama', async () => {
    renderAt('/wawancara');
    expect(await screen.findByText(id.interviews.interviews('Andi A.', 'Bunga H.'))).toBeInTheDocument();
    expect(screen.getByText(id.interviews.answered(10))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(id.interviews.plays('Pedagang A')))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: id.interviews.start }));
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'POST',
        path: '/interviews',
        body: expect.objectContaining({ session: expect.any(Number) }),
      }),
    );
    expect(await screen.findByText(QUESTIONS[0].text)).toBeInTheDocument();
  });
});

describe('observasi', () => {
  it('observasi tersimpan otomatis saat pindah menu, dan tampil lagi saat kembali', async () => {
    role = 'observer';
    setViewTeam('PSR1KQ');
    renderAt('/observasi');
    const group = await screen.findByRole('group', { name: 'Bersikap netral dan sopan' });
    fireEvent.click(within(group).getByLabelText(id.observation.marks.tidak));
    act(() => nav.go!('/beranda'));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/observations/iv1')).toBe(true));
    await waitFor(() => expect(localStorage.getItem('sf.obs.pt_2.iv1')).toBeNull());
    act(() => nav.go!('/observasi'));
    const back = await screen.findByRole('group', { name: 'Bersikap netral dan sopan' });
    expect(within(back).getByLabelText(id.observation.marks.tidak)).toBeChecked();
  });

  it('observasi: saat koneksi putus tersimpan di perangkat, lalu terkirim saat dibuka lagi', async () => {
    role = 'observer';
    setViewTeam('PSR1KQ');
    const online = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(async (url, init) => {
      if (String(url).includes('/observations/iv1')) throw new TypeError('offline');
      return online(url as string, init);
    });
    const first = renderAt('/observasi');
    const group = await screen.findByRole('group', { name: 'Bersikap netral dan sopan' });
    fireEvent.click(within(group).getByLabelText(id.observation.marks.ya));
    expect((await screen.findAllByText(id.observation.savedLocal, {}, { timeout: 4000 })).length).toBeGreaterThan(0);
    first.unmount();
    expect(JSON.parse(localStorage.getItem('sf.obs.pt_2.iv1')!).scores).toEqual({ netral: 'ya' });

    vi.mocked(fetch).mockImplementation(online);
    renderAt('/observasi');
    const again = await screen.findByRole('group', { name: 'Bersikap netral dan sopan' });
    expect(within(again).getByLabelText(id.observation.marks.ya)).toBeChecked();
    await waitFor(() => expect(localStorage.getItem('sf.obs.pt_2.iv1')).toBeNull());
    expect(calls.some((c) => c.method === 'PUT' && c.path === '/observations/iv1')).toBe(true);
  });

  it('observer menandai Ya, Tidak berlaku, dan catatan per indikator, lalu menyimpan', async () => {
    role = 'observer';
    setViewTeam('PSR1KQ');
    renderAt('/observasi');
    expect(await screen.findByRole('heading', { name: 'Ketepatan Angka' })).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Bersikap netral dan sopan' });
    fireEvent.click(within(group).getByLabelText(id.observation.marks.ya));
    fireEvent.change(within(group).getByRole('textbox'), { target: { value: 'Ramah' } });
    const pasokan = screen.getByRole('group', { name: 'Pasokan: menanyakan porsi pasar utama' });
    fireEvent.click(within(pasokan).getByLabelText(id.observation.marks.na));
    fireEvent.click(screen.getByRole('button', { name: `${id.observation.plus}: ${id.observation.leading}` }));
    fireEvent.click(screen.getByRole('button', { name: id.observation.save }));
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'PUT',
        path: '/observations/iv1',
        body: {
          scores: { netral: 'ya', porsi_pasar: 'na' },
          itemNotes: { netral: 'Ramah' },
          leading: 1,
          neutral: 0,
          notes: '',
        },
      }),
    );
    expect((await screen.findAllByText(id.observation.saved)).length).toBeGreaterThan(0);
  });
});
