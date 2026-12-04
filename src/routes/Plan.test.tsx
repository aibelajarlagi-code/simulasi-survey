// Fase 3: layar Rencana Lapangan.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const ENUMS = [
  { id: 'pt_2', displayName: 'Bunga H.' },
  { id: 'pt_3', displayName: 'Cahyo O.' },
];

function planResponse(over: Record<string, unknown> = {}) {
  return {
    phase: 'preparation',
    open: true,
    team: { code: 'PSR1KQ', name: 'Tim 1', cluster: 'Pasar dan Harga' },
    instrument: {
      title: 'PIHPS Pasar Tradisional',
      freq: 'Harian',
      period: 'Kamis, 6 November 2026',
      respondentType: 'Pedagang eceran',
    },
    riskOptions: ['Responden menolak', 'Satuan harga berbeda'],
    personas: [
      { key: 'r1', name: 'Pedagang A', profile: 'Pasar A', channel: 'face_to_face', difficulty: 1 },
      { key: 'r2', name: 'Pedagang B', profile: 'Pasar A', channel: 'phone', difficulty: 2 },
    ],
    enumerators: ENUMS,
    plan: {
      objective: 'Tujuan bawaan',
      area: '',
      assignments: {},
      risks: [],
      riskNotes: '',
      saved: false,
      updatedAt: null,
      confirmedAt: null,
      confirmedBy: null,
    },
    checklist: [
      { id: 'dasar-1', role: 'enumerator', text: 'Membaca pertanyaan apa adanya', checkedBy: null, checkedAt: null },
      {
        id: 'dasar-4',
        role: 'qc_officer',
        text: 'Cek kelengkapan',
        checkedBy: 'Eko C.',
        checkedAt: '2026-11-06T02:00:00Z',
      },
    ],
    canEdit: true,
    ...over,
  };
}

type Call = { method: string; path: string; body: unknown };
let calls: Call[];
let role: string;
let plan: ReturnType<typeof planResponse>;

beforeEach(() => {
  calls = [];
  role = 'pm_supervisor';
  plan = planResponse();
  setToken('tok');
  setViewTeam(null);
  vi.stubGlobal('confirm', () => true);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = url.split('?')[0].replace('/api', '');
      const method = init?.method ?? 'GET';
      calls.push({ method, path, body: init?.body ? JSON.parse(init.body as string) : null });
      const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200 });
      if (path === '/me')
        return json({ me: { id: 'pt_x', eventId: 'e', teamId: 't', role, displayName: 'X' }, event: {} });
      if (path === '/home')
        return json({
          event: { name: 'E', phase: plan.phase },
          team: { code: 'PSR1KQ', name: 'Tim 1', cluster: 'Pasar dan Harga', instrument: null, period: null },
          members: [],
          stages: [{ key: 'rencana', status: plan.open ? 'running' : 'locked' }],
          activity: [],
        });
      if (path === '/plan' && method === 'GET') return json(plan);
      return json({ ok: true });
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

function renderPlan() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/rencana']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Rencana Lapangan: supervisor', () => {
  it('mengisi wilayah, penugasan, risiko, lalu menyimpan draf', async () => {
    renderPlan();
    fireEvent.change(await screen.findByLabelText(id.plan.area), { target: { value: 'Jakarta Timur' } });
    fireEvent.change(screen.getByLabelText(id.plan.assignTo('Pedagang A')), { target: { value: 'pt_2' } });
    fireEvent.change(screen.getByLabelText(id.paper.modeFor('Pedagang A')), { target: { value: 'paper' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Responden menolak' }));
    fireEvent.change(screen.getByLabelText(id.plan.riskNotes), { target: { value: 'Hujan' } });
    fireEvent.click(screen.getByRole('button', { name: id.plan.save }));

    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/plan')).toBe(true));
    expect(calls.find((c) => c.method === 'PUT')!.body).toEqual({
      objective: 'Tujuan bawaan',
      area: 'Jakarta Timur',
      assignments: { r1: 'pt_2' },
      modes: { r1: 'paper' },
      risks: ['Responden menolak'],
      riskNotes: 'Hujan',
    });
    expect(await screen.findByText(id.plan.saved)).toBeInTheDocument();
  });

  it('Simpan draf nonaktif sebelum ada perubahan', async () => {
    renderPlan();
    expect(await screen.findByRole('button', { name: id.plan.save })).toBeDisabled();
  });

  it('konfirmasi menyimpan perubahan yang belum disimpan, lalu mengonfirmasi', async () => {
    renderPlan();
    fireEvent.change(await screen.findByLabelText(id.plan.area), { target: { value: 'Jakarta Pusat' } });
    fireEvent.click(screen.getByRole('button', { name: id.plan.confirm }));
    await waitFor(() => expect(calls.some((c) => c.path === '/plan/confirm')).toBe(true));
    const order = calls.filter((c) => c.method !== 'GET').map((c) => `${c.method} ${c.path}`);
    expect(order).toEqual(['PUT /plan', 'POST /plan/confirm']);
  });

  it('menampilkan pesan dari server bila konfirmasi ditolak', async () => {
    const realFetch = globalThis.fetch;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) =>
        url.endsWith('/plan/confirm')
          ? new Response(JSON.stringify({ error: 'Lengkapi dulu: enumerator untuk setiap responden.' }), {
              status: 400,
            })
          : realFetch(url, init),
      ),
    );
    renderPlan();
    fireEvent.click(await screen.findByRole('button', { name: id.plan.confirm }));
    expect(await screen.findByRole('alert')).toHaveTextContent('enumerator untuk setiap responden');
  });
});

describe('Rencana Lapangan: anggota lain', () => {
  beforeEach(() => {
    role = 'enumerator';
    plan = planResponse({
      canEdit: false,
      plan: {
        ...planResponse().plan,
        saved: true,
        area: 'Jakarta Timur',
        assignments: { r1: 'pt_3' },
        risks: ['Satuan harga berbeda'],
      },
    });
  });

  it('melihat rencana tanpa bisa mengubah', async () => {
    renderPlan();
    expect(await screen.findByText('Jakarta Timur')).toBeInTheDocument();
    expect(screen.getByText('Cahyo O.')).toBeInTheDocument();
    expect(screen.getByText('Satuan harga berbeda')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: id.plan.save })).toBeNull();
  });

  it('hanya bisa menandai checklist perannya sendiri', async () => {
    renderPlan();
    const mine = await screen.findByRole('checkbox', { name: /Membaca pertanyaan/ });
    const other = screen.getByRole('checkbox', { name: /Cek kelengkapan/ });
    expect(mine).toBeEnabled();
    expect(other).toBeDisabled();
    expect(other).toBeChecked();
    expect(within(other.closest('label')!).getByText(id.plan.checkedBy('Eko C.'))).toBeInTheDocument();
    fireEvent.click(mine);
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'PUT', path: '/plan/checks/dasar-1', body: { checked: true } }),
    );
  });

  it('rencana terkonfirmasi menampilkan siapa dan kapan', async () => {
    plan = planResponse({
      canEdit: false,
      plan: { ...planResponse().plan, saved: true, confirmedAt: '2026-11-06T02:30:00Z', confirmedBy: 'Andi A.' },
    });
    renderPlan();
    expect(await screen.findByText(/Dikonfirmasi Andi A\. pukul/)).toBeInTheDocument();
  });
});

describe('Rencana Lapangan: sebelum dibuka', () => {
  it('menampilkan Terkunci', async () => {
    plan = planResponse({ open: false, phase: 'setup' });
    renderPlan();
    expect(await screen.findByRole('heading', { name: id.stage.lockedTitle })).toBeInTheDocument();
  });
});
