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
let sent: Record<string, unknown> = {};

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
    'GET /api/join/people': () => [
      200,
      {
        event: { name: 'Event', date: '2026-12-10' },
        people: MEMBERS.map((m, i) => ({
          ...m,
          partnerName: i === 0 ? m.partnerName : null,
          joined: i === 0,
          team: 'Tim 1',
          survey: 'PIHPS Pasar Tradisional',
        })),
      },
    ],
    'POST /api/join': (b) => {
      sent = b;
      return [200, { token: 'tok-enum' }];
    },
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
  it('pilih nama, isi instansi, lalu Beranda Tim', async () => {
    renderAt('/');
    const pick = await screen.findByLabelText(id.join.pickLabel);
    expect(screen.queryByText(/kode/i)).toBeNull();
    fireEvent.change(pick, { target: { value: 'pt_2' } });
    expect(screen.getByText(id.join.teamOf('Tim 1', 'PIHPS Pasar Tradisional'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: id.join.submit })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(id.join.partnerLabel), { target: { value: 'PT Contoh' } });
    fireEvent.click(screen.getByRole('button', { name: id.join.submit }));

    expect(await screen.findByRole('heading', { name: id.home.title })).toBeInTheDocument();
    expect(getToken()).toBe('tok-enum');
    expect(sent).toEqual({ participantId: 'pt_2', partnerName: 'PT Contoh' });
  });

  it('instansi yang sudah tersimpan terisi otomatis', async () => {
    renderAt('/');
    fireEvent.change(await screen.findByLabelText(id.join.pickLabel), { target: { value: 'pt_1' } });
    expect(screen.getByLabelText(id.join.partnerLabel)).toHaveValue('Lembaga A');
    expect(screen.getByText(id.join.replaceNote)).toBeInTheDocument();
  });

  it('peserta pengganti menulis nama dan memilih yang digantikan (yang belum pernah masuk)', async () => {
    renderAt('/');
    fireEvent.change(await screen.findByLabelText(id.join.pickLabel), { target: { value: '__lainnya' } });
    const replace = screen.getByLabelText(id.join.replaceLabel);
    expect(
      within(replace)
        .getAllByRole('option')
        .map((o) => o.getAttribute('value')),
    ).toEqual(['', 'pt_2', 'pt_3']);
    fireEvent.change(screen.getByLabelText(id.join.ownName), { target: { value: 'Dewi P.' } });
    fireEvent.change(replace, { target: { value: 'pt_3' } });
    fireEvent.change(screen.getByLabelText(id.join.partnerLabel), { target: { value: 'Lembaga D' } });
    fireEvent.click(screen.getByRole('button', { name: id.join.submit }));
    expect(await screen.findByRole('heading', { name: id.home.title })).toBeInTheDocument();
    expect(sent).toEqual({ replaceId: 'pt_3', displayName: 'Dewi P.', partnerName: 'Lembaga D' });
  });

  it('menampilkan pesan dari server', async () => {
    routes['POST /api/join'] = () => [409, { error: 'Cahyo O. sudah pernah masuk.' }];
    renderAt('/masuk');
    fireEvent.change(await screen.findByLabelText(id.join.pickLabel), { target: { value: 'pt_1' } });
    fireEvent.click(screen.getByRole('button', { name: id.join.submit }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cahyo O. sudah pernah masuk.');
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
          session: 2,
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
    expect(screen.getByText('Bu Sari')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: id.home.startInterview }));
    await waitFor(() => expect(calls).toContain('POST /api/interviews'));
  });

  it('Sesi 1 (kertas): input ke aplikasi terkunci sampai semua ronde selesai', async () => {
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
          paperOpen: false,
        },
      },
    ];
    renderAt('/beranda');
    expect(await screen.findByText(`${id.home.yourRole}: ${id.roundRoles.enumerator}`)).toBeInTheDocument();
    expect(screen.getByText(id.home.roleHint.enumerator('Cahyo O.', 'Pedagang C'))).toBeInTheDocument();
    expect(screen.getByText(id.home.paperLocked)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: id.home.startInterview })).toBeNull();
  });

  it('ronde berganti: peserta otomatis kembali ke Beranda dengan peran barunya', async () => {
    let round = 1;
    routes['GET /api/home'] = () => [
      200,
      {
        ...home('session1'),
        myPersonas: { 1: 'Pedagang C', 2: 'Bu Sri' },
        round: {
          session: 1,
          round,
          rounds: 3,
          myRole: round === 1 ? 'observer' : 'enumerator',
          enumerator: { id: 'pt_1', name: 'Andi K.' },
          respondent: { id: 'pt_3', name: 'Cahyo O.', persona: 'Pedagang C' },
          observers: [],
          interview: null,
          paperOpen: false,
        },
      },
    ];
    renderAt('/panduan');
    await screen.findByRole('navigation', { name: id.nav.menu });
    await waitFor(() => expect(calls).toContain('GET /api/home'));
    round = 2;
    window.dispatchEvent(new Event('visibilitychange'));
    expect(await screen.findByText(`${id.home.yourRole}: ${id.roundRoles.enumerator}`)).toBeInTheDocument();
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
      {
        teams: [
          {
            code: 'PSR1KQ',
            name: 'Tim 1',
            cluster: 'Pasar dan Harga',
            instrument: 'PIHPS Pasar Tradisional',
            members: ['Andi A.', 'Bunga H.'],
          },
        ],
      },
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
