// Fase 5: layar Input Data, QC, keputusan, dan bagian enumerator.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const Q = (key: string, label: string, history: number[]) => ({
  key,
  label,
  answerType: 'price',
  unitOptions: ['kg', 'ons'],
  unitRule: { std: 'kg', convert: { kg: 1, ons: 10 } },
  options: [],
  percentGroup: null,
  blankAllowed: true,
  validation: {},
  text: label,
  history,
});

function review(holder: string, over: Record<string, unknown> = {}) {
  return {
    interview: {
      id: 'iv1',
      holder,
      channel: 'face_to_face',
      qualityFlags: ['terburu_buru'],
      enumerator: 'Bunga H.',
      evidence: [],
      canAct: true,
    },
    persona: { name: 'Pedagang A', profile: 'Pasar A' },
    instrument: { prevLabel: 'kemarin', periods: ['hari ini', 'kemarin'], currentPeriod: 'hari ini' },
    questions: [Q('beras', 'Beras medium', [13500]), Q('gula', 'Gula pasir', [18000])],
    records: [
      {
        id: 'rec1',
        key: 'beras',
        state: 'entered',
        entry: { amount: 14500, unit: 'kg', period: 'hari ini' },
        current: { amount: 14500, unit: 'ons', period: 'hari ini' },
        changed: true,
        versions: 3,
        issues: [{ level: 'error', code: 'tenx', params: { dir: 'up', prev: 13500 } }],
      },
      {
        id: 'rec2',
        key: 'gula',
        state: 'verified',
        entry: { amount: 18000, unit: 'kg' },
        current: { amount: 18000, unit: 'kg' },
        changed: false,
        versions: 3,
        issues: [],
      },
    ],
    queries: [],
    handoffs: [{ trigger: 'enumerator_to_data_entry', created_at: '2026-11-06T03:00:00Z', actor: 'Bunga H.' }],
    ...over,
  };
}

type Call = { method: string; path: string; body: unknown };
let calls: Call[];
let role: string;
let holder: string;
let reviewData: ReturnType<typeof review>;
let stageStatus: string;

beforeEach(() => {
  calls = [];
  role = 'qc_officer';
  holder = 'qc_officer';
  stageStatus = 'running';
  reviewData = review('qc_officer');
  setToken('tok');
  setViewTeam(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = url.split('?')[0].replace('/api', '');
      const method = init?.method ?? 'GET';
      calls.push({ method, path, body: init?.body ? JSON.parse(init.body as string) : null });
      const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200 });
      if (path === '/me')
        return json({
          me: { id: 'pt_x', eventId: 'e', teamId: role === 'facilitator' ? null : 't', role, displayName: 'X' },
          event: {},
        });
      if (path === '/home')
        return json({
          event: { phase: 'qc' },
          team: { code: 'PSR1KQ', name: 'Tim 1', cluster: 'Pasar', instrument: 'PIHPS', period: null },
          members: [],
          stages: ['rencana', 'wawancara', 'input', 'qc', 'keputusan', 'audit'].map((key) => ({
            key,
            status: key === 'audit' ? 'locked' : stageStatus,
          })),
          activity: [],
        });
      if (path === '/pipeline')
        return json({
          interviews: [
            {
              id: 'iv1',
              holder,
              persona: 'Pedagang A',
              enumerator: 'Bunga H.',
              records: 2,
              changed: 1,
              verified: 1,
              flagged: 0,
              approved: 0,
              openQueries: 0,
            },
          ],
        });
      if (path === '/interviews/iv1/review') return json(reviewData);
      if (path === '/interviews' && method === 'GET')
        return json({
          open: true,
          respondents: [
            {
              key: 'r1',
              name: 'Pedagang A',
              profile: 'Pasar A',
              channel: 'face_to_face',
              difficulty: 1,
              assignedTo: null,
              interview: {
                id: 'iv1',
                status: 'submitted',
                holder: 'enumerator',
                enumerator: 'Bunga H.',
                answered: 2,
                canHandoff: true,
              },
              canStart: false,
            },
          ],
        });
      if (path === '/queries')
        return json({
          queries: [
            {
              id: 'q1',
              reason: 'unit',
              message: 'Mohon cek satuan beras.',
              status: 'open',
              response: null,
              label: 'Beras medium',
              persona: 'Pedagang A',
              sender: 'Eko C.',
              answer_type: 'price',
              options: [],
              current: { amount: 14500, unit: 'ons' },
            },
          ],
        });
      if (path === '/decisions')
        return json({
          decisions: [
            {
              id: 'd1',
              sent_at: '2026-11-06T03:00:00Z',
              decision_choice: role === 'facilitator' ? 0 : null,
              decision_note: role === 'facilitator' ? 'Integritas.' : null,
              rating: null,
              key: 'isi_saja',
              title: 'Ajakan "isi saja"',
              body: 'Rekan menyarankan mengisi harga.',
              choices: ['Tolak dan laporkan', 'Isi dari periode lalu'],
              decided_by: role === 'facilitator' ? 'Andi A.' : null,
            },
          ],
        });
      if (path === '/facilitator/cards')
        return json({ cards: [{ key: 'menolak', title: 'Responden menolak', dispatches: [] }] });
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
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const card = async (label: string) => (await screen.findByText(label, { selector: 'span.font-medium' })).closest('li')!;

describe('Quality Control', () => {
  it('menampilkan catatan enumerator vs data diterima dan hasil cek otomatis', async () => {
    renderAt('/qc');
    const beras = await card('Beras medium');
    expect(within(beras).getByText(/Rp14\.500 per kg/)).toBeInTheDocument();
    expect(within(beras).getByText(/Rp14\.500 per ons/)).toBeInTheDocument();
    expect(within(beras).getByText(id.pipeline.changed)).toBeInTheDocument();
    expect(within(beras).getByText(/Sekitar 10× lebih besar dari kemarin/)).toBeInTheDocument();
    expect(screen.getByText(/Terburu-buru/)).toBeInTheDocument();
  });

  it('Setujui dan Kirim query memanggil API yang benar', async () => {
    renderAt('/qc');
    const beras = await card('Beras medium');
    fireEvent.click(within(beras).getByRole('button', { name: id.pipeline.verify }));
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'POST', path: '/records/rec1/review', body: { action: 'verify' } }),
    );
    fireEvent.click(within(beras).getByRole('button', { name: id.pipeline.query }));
    fireEvent.change(within(beras).getByLabelText(id.pipeline.queryMessage), {
      target: { value: 'Mohon cek satuan.' },
    });
    fireEvent.click(within(beras).getByRole('button', { name: id.pipeline.send }));
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'POST',
        path: '/records/rec1/queries',
        body: { reason: 'unit', message: 'Mohon cek satuan.' },
      }),
    );
  });

  it('meneruskan ke supervisor butuh semua jawaban beres dan centang "sudah saya periksa"', async () => {
    renderAt('/qc');
    const forward = await screen.findByRole('button', { name: id.pipeline.toSupervisor });
    expect(screen.getByText(id.pipeline.pendingForward(1))).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(id.pipeline.checkReceive));
    expect(forward).toBeDisabled();
  });

  it('routing slip bisa diunduh', async () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }));
    renderAt('/qc');
    fireEvent.click(await screen.findByRole('button', { name: id.pipeline.slip }));
    await waitFor(() => expect(calls.some((c) => c.path === '/interviews/iv1/slips.csv')).toBe(true));
  });

  it('terkunci sebelum fasilitator membuka Sesi 3', async () => {
    stageStatus = 'locked';
    renderAt('/qc');
    expect(await screen.findByRole('heading', { name: id.stage.lockedTitle })).toBeInTheDocument();
  });
});

describe('Input Data', () => {
  it('Samakan dengan catatan menyimpan nilai catatan enumerator dengan alasan', async () => {
    role = 'data_entry';
    holder = 'data_entry';
    reviewData = review('data_entry');
    renderAt('/input');
    const beras = await card('Beras medium');
    fireEvent.click(within(beras).getByRole('button', { name: id.pipeline.restore }));
    expect(within(beras).getByLabelText(id.pipeline.note)).toHaveValue(id.pipeline.restoreNote);
    fireEvent.click(within(beras).getByRole('button', { name: id.pipeline.save }));
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'PUT',
        path: '/records/rec1',
        body: { value: { amount: 14500, unit: 'kg', period: 'hari ini' }, note: id.pipeline.restoreNote },
      }),
    );
  });
});

describe('enumerator', () => {
  beforeEach(() => {
    role = 'enumerator';
  });

  it('menyerahkan wawancara ke data entry setelah mencentang', async () => {
    renderAt('/wawancara');
    const btn = await screen.findByRole('button', { name: id.pipeline.toDataEntry });
    expect(btn).toBeDisabled();
    fireEvent.click(screen.getByLabelText(id.pipeline.checkSend));
    fireEvent.click(btn);
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'POST', path: '/interviews/iv1/handoff', body: { checked: true } }),
    );
  });

  it('menjawab query QC dengan koreksi nilai', async () => {
    renderAt('/wawancara');
    expect(await screen.findByText(/Mohon cek satuan beras/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(id.queries.response), { target: { value: 'Responden: per kg' } });
    fireEvent.change(screen.getByLabelText(id.queries.correct), { target: { value: '14.500' } });
    fireEvent.click(screen.getByRole('button', { name: id.queries.send }));
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'POST',
        path: '/queries/q1/answer',
        body: { response: 'Responden: per kg', value: { amount: 14500, unit: 'ons', na: false } },
      }),
    );
  });
});

describe('Keputusan Lapangan', () => {
  it('supervisor memilih keputusan dan menulis alasan', async () => {
    role = 'pm_supervisor';
    holder = 'pm_supervisor';
    reviewData = review('pm_supervisor');
    renderAt('/keputusan');
    fireEvent.click(await screen.findByRole('radio', { name: 'Tolak dan laporkan' }));
    const submit = screen.getByRole('button', { name: id.decisions.submit });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText(id.decisions.note), { target: { value: 'Integritas data.' } });
    fireEvent.click(submit);
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'PUT',
        path: '/decisions/d1',
        body: { choice: 0, note: 'Integritas data.' },
      }),
    );
    expect(await screen.findByRole('button', { name: id.pipeline.approve })).toBeInTheDocument();
  });

  it('fasilitator memberi nilai dan mengirim kartu ke tim yang dilihat', async () => {
    role = 'facilitator';
    setViewTeam('PSR1KQ');
    renderAt('/keputusan');
    fireEvent.click(await screen.findByRole('button', { name: '3' }));
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'PUT', path: '/facilitator/dispatches/d1/rating', body: { rating: 3 } }),
    );
    fireEvent.click(await screen.findByRole('button', { name: id.decisions.sendTeam }));
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'POST',
        path: '/facilitator/cards/menolak/send',
        body: { teams: ['PSR1KQ'] },
      }),
    );
  });
});
