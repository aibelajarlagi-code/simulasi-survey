// Panel fasilitator, mode latihan, kartu kode tim.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

let role: string;
let calls: { method: string; path: string; body: unknown }[];

beforeEach(() => {
  role = 'facilitator';
  calls = [];
  setToken('tok');
  setViewTeam(null);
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
          me: { id: 'pt_f', eventId: 'e', teamId: role === 'facilitator' ? null : 't', role, displayName: 'F' },
          event: {},
        });
      if (path === '/facilitator/setup')
        return json({
          event: { name: 'Gladi', eventDate: '2026-11-06', phase: 'setup', joinCode: 'SF0611', weights: {} },
          clusters: [{ key: 'pasar_harga', name: 'Pasar dan Harga', instruments: [{ key: 'sph', title: 'SPH' }] }],
          teams: [
            {
              code: 'PSR1KQ',
              name: 'Tim 1',
              clusterKey: 'pasar_harga',
              surveyKey: 'sph',
              interviews: 0,
              members: [{ name: 'Andi A.', partner: 'Lembaga A', role: 'enumerator', joined: true }],
            },
          ],
        });
      if (path === '/facilitator/monitor')
        return json({
          phase: 'interview',
          teams: [
            {
              code: 'PSR1KQ',
              name: 'Tim 1',
              cluster: 'Pasar dan Harga',
              instrument: 'SPH',
              members: 3,
              joined: 3,
              inProgress: 1,
              submitted: 2,
              records: 20,
              observations: 1,
              lastActivity: null,
            },
          ],
        });
      if (path === '/home')
        return json({
          event: { phase: 'setup' },
          team: { code: 'PSR1KQ', name: 'Tim 1', cluster: 'Pasar', instrument: 'SPH', period: null },
          members: [],
          interviews: { open: false, inProgress: 0, submitted: 0 },
          activity: [],
        });
      return json({});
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

describe('Panel fasilitator', () => {
  it('terbuka tanpa memilih tim; pantauan menampilkan wawancara dan observasi tiap tim', async () => {
    renderAt('/fasilitator');
    expect(await screen.findByRole('heading', { name: id.panel.title })).toBeTruthy();
    expect(await screen.findByText(id.panel.observations(1))).toBeTruthy();
    expect(screen.getByText(id.home.inProgress(1))).toBeTruthy();
    expect(screen.getByText(id.panel.joined(3, 3))).toBeTruthy();
  });

  it('kontrol fase menampilkan konsekuensi dan memindahkan fase', async () => {
    renderAt('/fasilitator?bagian=fase');
    expect(await screen.findByText(id.panel.phaseInfo.interview)).toBeTruthy();
    // Once the current phase (setup) is known, it has no button of its own.
    await waitFor(() => expect(screen.getAllByRole('button', { name: id.panel.setPhase })).toHaveLength(2));
    const buttons = screen.getAllByRole('button', { name: id.panel.setPhase });
    fireEvent.click(buttons[0]);
    await waitFor(() =>
      expect(calls.find((c) => c.path === '/facilitator/phase')?.body).toEqual({ phase: 'interview' }),
    );
  });

  it('pratinjau impor CSV membagi tim sebelum dikirim', async () => {
    renderAt('/fasilitator?bagian=setup');
    const input = (await screen.findByLabelText(id.panel.chooseFile)) as HTMLInputElement;
    const rows = ['nama,lembaga', 'A,L1', 'B,L2', 'C,L3'];
    const file = new File([rows.join('\n')], 'peserta.csv', { type: 'text/csv' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText(id.panel.preview(3, 1))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.panel.import }));
    await waitFor(() => expect(calls.some((c) => c.path === '/facilitator/roster')).toBe(true));
  });

  it('mode latihan butuh kode event', async () => {
    renderAt('/fasilitator?bagian=latihan');
    const button = await screen.findByRole('button', { name: id.panel.practiceButton });
    await waitFor(() => expect(screen.getByLabelText(id.panel.practiceConfirm('SF0611'))).toBeTruthy());
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(id.panel.practiceConfirm('SF0611')), { target: { value: 'sf0611' } });
    expect((button as HTMLButtonElement).disabled).toBe(false);
  });

  it('kartu kode tim menampilkan kode untuk dicetak', async () => {
    renderAt('/fasilitator/kartu');
    expect(await screen.findByText('PSR1KQ')).toBeTruthy();
    expect(screen.getByText(id.printCards.howTo('SF0611'))).toBeTruthy();
  });

  it('peserta tidak bisa membuka panel', async () => {
    role = 'enumerator';
    renderAt('/fasilitator');
    expect(await screen.findByText(id.home.title)).toBeTruthy();
  });
});
