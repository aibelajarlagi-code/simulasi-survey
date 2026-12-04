// Fase 8: panel fasilitator, layar proyektor, kartu kode tim.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const STAGES = ['rencana', 'wawancara', 'input', 'qc', 'keputusan', 'audit'];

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
              members: [{ name: 'Andi A.', partner: 'Mitra A', role: 'pm_supervisor', joined: true }],
            },
          ],
        });
      if (path === '/facilitator/monitor')
        return json({
          phase: 'audit',
          teams: [
            {
              code: 'PSR1KQ',
              name: 'Tim 1',
              cluster: 'Pasar dan Harga',
              instrument: 'SPH',
              members: 5,
              joined: 4,
              stages: STAGES.map((key) => ({ key, status: key === 'audit' ? 'running' : 'done' })),
              holders: { pm_supervisor: 2 },
              records: 20,
              openQueries: 1,
              dispatches: 2,
              decided: 1,
              findingsSubmitted: true,
              revealed: false,
              auditOpen: true,
              lastActivity: null,
            },
          ],
        });
      if (path === '/home')
        return json({
          event: { phase: 'setup' },
          team: { code: 'PSR1KQ', name: 'Tim 1', cluster: 'Pasar', instrument: 'SPH', period: null },
          members: [],
          stages: STAGES.map((key) => ({ key, status: 'locked' })),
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
  it('terbuka tanpa memilih tim; pantauan menampilkan tahap, query, dan tombol Ungkap', async () => {
    renderAt('/fasilitator');
    expect(await screen.findByRole('heading', { name: id.panel.title })).toBeTruthy();
    expect(await screen.findByText(id.panel.queriesOpen(1))).toBeTruthy();
    expect(screen.getByText(id.panel.findingsSent)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.panel.reveal }));
    await waitFor(() => expect(calls.some((c) => c.path === '/facilitator/teams/PSR1KQ/reveal')).toBe(true));
  });

  it('kontrol fase menampilkan konsekuensi dan memindahkan fase', async () => {
    renderAt('/fasilitator?bagian=fase');
    // Three event phases only (keputusan 5 Nov): stages open per team.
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
    const rows = [
      'nama,mitra,peran',
      'A,M1,Supervisor',
      'B,M2,Enumerator',
      'C,M3,Enumerator',
      'D,M4,Data entry',
      'E,M5,QC',
    ];
    const file = new File([rows.join('\n')], 'peserta.csv', { type: 'text/csv' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText(id.panel.preview(5, 1))).toBeTruthy();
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
    role = 'pm_supervisor';
    renderAt('/fasilitator');
    expect(await screen.findByText(id.home.title)).toBeTruthy();
  });
});
