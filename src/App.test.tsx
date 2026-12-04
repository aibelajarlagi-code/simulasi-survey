// Fase 2: masuk, sesi di perangkat, navigasi per peran, Beranda Tim.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { id } from './i18n/id';
import { getToken, getViewTeam, setToken, setViewTeam } from './lib/api';

const MEMBERS = [
  { id: 'pt_1', displayName: 'Andi K.', partnerName: 'Mitra A', role: 'pm_supervisor' },
  { id: 'pt_2', displayName: 'Bunga H.', partnerName: 'Mitra B', role: 'enumerator' },
  { id: 'pt_3', displayName: 'Cahyo O.', partnerName: 'Mitra C', role: 'enumerator' },
  { id: 'pt_4', displayName: 'Dewi V.', partnerName: 'Mitra D', role: 'data_entry' },
  { id: 'pt_5', displayName: 'Eko C.', partnerName: 'Mitra E', role: 'qc_officer' },
];
const TEAM = {
  code: 'PSR1KQ',
  name: 'Tim 1',
  cluster: 'Pasar dan Harga',
  instrument: 'PIHPS Pasar Tradisional',
  period: 'Kamis, 6 November 2026',
};
const STAGES = ['rencana', 'wawancara', 'input', 'qc', 'keputusan', 'audit'];

function home(phase: string, open: string[]) {
  return {
    event: { name: 'Event', phase },
    team: TEAM,
    members: MEMBERS.map((m) => ({ ...m, isMe: m.id === 'pt_2' })),
    stages: STAGES.map((key) => ({ key, status: open.includes(key) ? 'running' : 'locked' })),
    activity: [{ at: '2026-11-06T02:00:00Z', actor: 'Bunga H.', text: 'bergabung ke tim' }],
  };
}

type Handler = (body: Record<string, unknown>, url: string) => [number, unknown];
let routes: Record<string, Handler>;
const calls: string[] = [];

function me(role: string) {
  return {
    me: {
      id: 'pt_2',
      eventId: 'evt',
      teamId: role === 'facilitator' ? null : 'tm',
      role,
      displayName: role === 'facilitator' ? 'Fasilitator 1' : 'Bunga H.',
    },
    event: { name: 'Event', event_date: '2026-11-06', phase: 'interview' },
  };
}

beforeEach(() => {
  setToken(null);
  setViewTeam(null);
  calls.length = 0;
  routes = {
    'POST /api/join/lookup': (b) =>
      b.teamCode === 'PSR1KQ'
        ? [200, { team: TEAM, members: MEMBERS }]
        : [404, { error: 'Kode event atau kode tim tidak dikenal.' }],
    'POST /api/join': () => [200, { token: 'tok-enum' }],
    'GET /api/me': () => [200, me('enumerator')],
    'GET /api/home': () => [200, home('interview', ['rencana', 'wawancara'])],
    'POST /api/logout': () => [200, { ok: true }],
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = url.split('?')[0];
      const key = `${init?.method ?? 'GET'} ${path}`;
      calls.push(key + (url.includes('?') ? '?' + url.split('?')[1] : ''));
      const handler = routes[key];
      const [status, body] = handler ? handler(JSON.parse((init?.body as string) || '{}'), url) : [404, { error: 'x' }];
      return new Response(JSON.stringify(body), { status });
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

describe('masuk peserta', () => {
  it('kode event, kode tim, pilih nama, lalu Beranda Tim', async () => {
    renderAt('/');
    fireEvent.change(screen.getByLabelText(id.join.eventCode), { target: { value: 'sf0611' } });
    fireEvent.change(screen.getByLabelText(id.join.teamCode), { target: { value: 'psr1kq' } });
    fireEvent.click(screen.getByRole('button', { name: id.join.find }));

    const bunga = await screen.findByRole('radio', { name: /Bunga H\./ });
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByRole('button', { name: id.join.submit })).toBeDisabled();
    fireEvent.click(bunga);
    fireEvent.click(screen.getByRole('button', { name: id.join.submit }));

    expect(await screen.findByRole('heading', { name: id.home.title })).toBeInTheDocument();
    expect(getToken()).toBe('tok-enum');
    expect(calls).toContain('POST /api/join');
  });

  it('menampilkan pesan bila kode tim salah', async () => {
    renderAt('/masuk');
    fireEvent.change(screen.getByLabelText(id.join.eventCode), { target: { value: 'SF0611' } });
    fireEvent.change(screen.getByLabelText(id.join.teamCode), { target: { value: 'XXXXXX' } });
    fireEvent.click(screen.getByRole('button', { name: id.join.find }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Kode event atau kode tim tidak dikenal.');
  });

  it('tanpa sesi diarahkan ke layar masuk', () => {
    renderAt('/beranda');
    expect(screen.getByRole('heading', { name: id.join.title })).toBeInTheDocument();
  });

  it('sesi kedaluwarsa menghapus token dan kembali ke layar masuk', async () => {
    setToken('lama');
    routes['GET /api/me'] = () => [401, { error: 'Sesi sudah dipakai di perangkat lain.' }];
    renderAt('/beranda');
    expect(await screen.findByRole('heading', { name: id.join.title })).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });
});

describe('Beranda Tim dan navigasi', () => {
  beforeEach(() => setToken('tok-enum'));

  it('menampilkan fase, enam tahap dengan status, anggota, dan aktivitas', async () => {
    renderAt('/beranda');
    expect(await screen.findByText(id.home.phaseNow)).toBeInTheDocument();
    const stages = screen.getAllByRole('listitem').filter((li) => li.querySelector('a'));
    expect(stages).toHaveLength(6);
    expect(within(stages[1]).getByText(id.stageStatus.running)).toBeInTheDocument();
    expect(within(stages[5]).getByText(id.stageStatus.locked)).toBeInTheDocument();
    expect(screen.getByText(`(${id.home.you})`)).toBeInTheDocument();
    expect(screen.getByText('bergabung ke tim', { exact: false })).toBeInTheDocument();
  });

  it('tab bawah enumerator berisi Wawancara, bukan Input atau QC', async () => {
    renderAt('/beranda');
    const nav = await screen.findByRole('navigation', { name: id.nav.menu });
    expect(within(nav).getByRole('link', { name: id.stages.wawancara.short })).toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: id.stages.input.short })).toBeNull();
    expect(within(nav).queryByRole('link', { name: id.stages.qc.short })).toBeNull();
  });

  it('tahap yang belum dibuka menampilkan Terkunci beserta fasenya', async () => {
    renderAt('/qc');
    expect(await screen.findByRole('heading', { name: id.stage.lockedTitle })).toBeInTheDocument();
    expect(screen.getByText(id.stage.locked.input)).toBeInTheDocument();
  });

  it('Keluar menghapus sesi di perangkat', async () => {
    renderAt('/beranda');
    fireEvent.click(await screen.findByRole('button', { name: id.nav.menu }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: id.nav.logout }));
    await waitFor(() => expect(getToken()).toBeNull());
    expect(calls).toContain('POST /api/logout');
    expect(await screen.findByRole('heading', { name: id.join.title })).toBeInTheDocument();
  });
});

describe('staf', () => {
  beforeEach(() => {
    setToken('tok-fac');
    routes['GET /api/me'] = () => [200, me('facilitator')];
    routes['GET /api/teams'] = () => [
      200,
      { teams: [{ code: 'PSR1KQ', name: 'Tim 1', cluster: 'Pasar dan Harga', instrument: 'PIHPS Pasar Tradisional' }] },
    ];
  });

  it('memilih tim dulu, lalu melihat Beranda tim itu', async () => {
    renderAt('/beranda');
    fireEvent.click(await screen.findByRole('button', { name: /Tim 1/ }));
    expect(await screen.findByRole('heading', { name: id.home.title })).toBeInTheDocument();
    expect(getViewTeam()).toBe('PSR1KQ');
    expect(calls).toContain('GET /api/home?code=PSR1KQ');
    expect(calls.filter((c) => c === 'GET /api/home')).toHaveLength(0);
  });
});
