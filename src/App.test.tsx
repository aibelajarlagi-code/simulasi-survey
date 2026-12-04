// Masuk, sesi di perangkat, navigasi, Beranda Tim.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { id } from './i18n/id';
import { getToken, getViewTeam, setToken, setViewTeam } from './lib/api';

const MEMBERS = [
  { id: 'pt_1', displayName: 'Andi K.', partnerName: 'Lembaga A', role: 'enumerator' },
  { id: 'pt_2', displayName: 'Bunga H.', partnerName: 'Lembaga B', role: 'enumerator' },
  { id: 'pt_3', displayName: 'Cahyo O.', partnerName: 'Lembaga C', role: 'enumerator' },
];
const TEAM = {
  code: 'PSR1KQ',
  name: 'Tim 1',
  cluster: 'Pasar dan Harga',
  instrument: 'PIHPS Pasar Tradisional',
  period: 'Kamis, 6 November 2026',
};
function home(phase: string) {
  return {
    event: { name: 'Event', phase },
    team: TEAM,
    members: MEMBERS.map((m) => ({ ...m, isMe: m.id === 'pt_2' })),
    interviews: { open: phase === 'session1' || phase === 'session2', inProgress: 1, submitted: 2 },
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
    'GET /api/home': () => [200, home('session1')],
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
    expect(screen.getAllByRole('radio')).toHaveLength(3);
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

  it('menampilkan fase, kartu wawancara, anggota, dan aktivitas', async () => {
    renderAt('/beranda');
    expect(await screen.findByText(id.home.phaseNow)).toBeInTheDocument();
    const card = screen.getByRole('link', { name: new RegExp(id.stages.wawancara.desc) });
    expect(within(card).getByText(id.home.interviewsOpen)).toBeInTheDocument();
    expect(within(card).getByText(id.home.submitted(2))).toBeInTheDocument();
    expect(screen.getByText(`(${id.home.you})`)).toBeInTheDocument();
    expect(screen.getByText('bergabung ke tim', { exact: false })).toBeInTheDocument();
  });

  it('kartu ronde: peran, siapa diwawancarai, dan tombol mulai untuk enumerator', async () => {
    routes['GET /api/home'] = () => [
      200,
      {
        ...home('session1'),
        myPersonas: { 1: 'Pedagang C', 2: 'Bu Sari' },
        round: {
          session: 1,
          round: 2,
          rounds: 3,
          myRole: 'enumerator',
          enumerator: { id: 'pt_2', name: 'Bunga H.' },
          respondent: { id: 'pt_3', name: 'Cahyo O.', persona: 'Pedagang C' },
          observers: [{ id: 'pt_1', name: 'Andi K.' }],
          interview: null,
        },
      },
    ];
    routes['POST /api/interviews'] = () => [201, { id: 'iv1' }];
    renderAt('/beranda');
    expect(await screen.findByText(`${id.home.yourRole}: ${id.roundRoles.enumerator}`)).toBeInTheDocument();
    expect(screen.getByText(id.home.roleHint.enumerator('Cahyo O.', 'Pedagang C'))).toBeInTheDocument();
    expect(screen.getByText(id.home.paperNote)).toBeInTheDocument();
    expect(screen.getByText('Bu Sari')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: id.home.startInterview }));
    await waitFor(() => expect(calls).toContain('POST /api/interviews'));
  });

  it('tab bawah enumerator berisi Wawancara', async () => {
    renderAt('/beranda');
    const nav = await screen.findByRole('navigation', { name: id.nav.menu });
    expect(within(nav).getByRole('link', { name: id.stages.wawancara.short })).toBeInTheDocument();
  });

  it('wawancara yang belum dibuka menampilkan Terkunci beserta fasenya', async () => {
    routes['GET /api/home'] = () => [200, home('setup')];
    routes['GET /api/interviews'] = () => [200, { open: false, phase: 'setup', session: null, round: 1, slots: [] }];
    renderAt('/wawancara');
    expect(await screen.findByRole('heading', { name: id.stage.lockedTitle })).toBeInTheDocument();
    expect(screen.getByText(id.stage.locked.wawancara)).toBeInTheDocument();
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
