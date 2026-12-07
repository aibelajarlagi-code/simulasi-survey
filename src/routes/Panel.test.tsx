// Panel fasilitator, mode latihan, kartu kode tim.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

let role: string;
let phase: string;
let calls: { method: string; path: string; body: unknown }[];

beforeEach(() => {
  role = 'facilitator';
  phase = 'setup';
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
          event: {
            name: 'Gladi',
            eventDate: '2026-11-06',
            phase,
            round: 2,
            maxRound: 4,
            joinCode: 'SF0611',
            weights: {},
          },
          pool: [
            { name: 'Andi A.', partner: 'Lembaga A' },
            { name: 'Budi B.', partner: 'Lembaga B' },
            { name: 'Citra C.', partner: 'Lembaga C' },
          ],
          clusters: [
            {
              key: 'pasar_harga',
              name: 'Pasar dan Harga',
              instruments: [
                {
                  key: 'sph',
                  title: 'SPH',
                  personas: [
                    { key: 'r1', name: 'Bu Ratna' },
                    { key: 'r2', name: 'Pak Andi' },
                    { key: 'r3', name: 'Pedagang C' },
                    { key: 'r4', name: 'Pedagang D' },
                  ],
                },
              ],
            },
          ],
          teams: [
            {
              code: 'PSR1KQ',
              name: 'Tim 1',
              clusterKey: 'pasar_harga',
              surveyKey: 'sph',
              interviews: 0,
              members: [{ id: 'pt1', name: 'Andi A.', partner: 'Lembaga A', role: 'enumerator', joined: true }],
            },
          ],
        });
      if (path === '/facilitator/monitor')
        return json({
          phase: 'session1',
          round: 2,
          maxRound: 3,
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
    expect(await screen.findByText(id.panel.phaseInfo.session1)).toBeTruthy();
    // Once the current phase (setup) is known, it has no button of its own.
    await waitFor(() => expect(screen.getAllByRole('button', { name: id.panel.setPhase })).toHaveLength(4));
    const buttons = screen.getAllByRole('button', { name: id.panel.setPhase });
    fireEvent.click(buttons[0]);
    await waitFor(() =>
      expect(calls.find((c) => c.path === '/facilitator/phase')?.body).toEqual({ phase: 'session1' }),
    );
  });

  it('selama sesi berjalan, fasilitator memindahkan ronde', async () => {
    phase = 'session2';
    renderAt('/fasilitator?bagian=fase');
    expect(await screen.findByText(id.panel.roundHint(4))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.panel.nextRound }));
    await waitFor(() =>
      expect(calls.find((c) => c.path === '/facilitator/phase')?.body).toEqual({ phase: 'session2', round: 3 }),
    );
  });

  it('pratinjau impor CSV membagi tim sebelum dikirim', async () => {
    renderAt('/fasilitator?bagian=setup');
    const input = (await screen.findByLabelText(id.panel.chooseFile)) as HTMLInputElement;
    const rows = ['nama,lembaga,survei,persona 1', 'A,L1,sph,Pak Andi', 'B,L2,SPH,', 'C,L3,sph,'];
    const file = new File([rows.join('\n')], 'peserta.csv', { type: 'text/csv' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText(id.panel.preview(3, 1))).toBeTruthy();
    expect(screen.getByText('Tim 1 · SPH')).toBeTruthy();
    // A's session-1 persona comes from the CSV; the rest are filled in.
    expect(screen.getByText('A (L1) · Pak Andi / Pedagang D')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.panel.import }));
    await waitFor(() => expect(calls.some((c) => c.path === '/facilitator/roster')).toBe(true));
  });

  it('editor kelompok: tambah peserta dari daftar nama lalu simpan', async () => {
    phase = 'setup';
    renderAt('/fasilitator?bagian=setup');
    fireEvent.click(await screen.findByRole('button', { name: id.panel.addMember }));
    const pick = (await screen.findByLabelText(id.panel.pickName(1, 2))) as HTMLSelectElement;
    // Semua nama tampil; yang sudah dipakai tidak bisa dipilih ganda.
    const andi = Array.from(pick.options).find((o) => o.textContent?.startsWith('Andi A.'));
    expect(andi?.disabled).toBe(true);
    expect(andi?.textContent).not.toContain(id.panel.group(1));
    expect(pick.options.length).toBe(4);
    const save = screen.getByRole('button', { name: id.panel.saveGroups }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(pick, { target: { value: 'Budi B.|Lembaga B' } });
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    await waitFor(() => expect(calls.some((c) => c.path === '/facilitator/groups')).toBe(true));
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
