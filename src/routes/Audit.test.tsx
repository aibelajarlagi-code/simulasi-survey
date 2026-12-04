// Fase 7: layar Audit Data dan Dasbor Skor.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { id } from '../i18n/id';
import { setToken, setViewTeam } from '../lib/api';

const question = {
  key: 'beras',
  label: 'Beras medium',
  answerType: 'price',
  unitOptions: ['kg', 'ons'],
  unitRule: { std: 'kg', convert: { kg: 1, ons: 10 } },
  options: [],
  percentGroup: null,
  blankAllowed: true,
  validation: {},
};

const v = (n: number, value: unknown, changeType: string, actorName: string | null, actorRole: string, extra = {}) => ({
  id: `v${n}`,
  versionNo: n,
  value,
  actorId: actorName,
  actorName,
  actorRole,
  changeType,
  note: null,
  createdAt: '2026-11-06T03:00:00Z',
  ...extra,
});

function auditData(revealed: boolean) {
  return {
    phase: 'audit',
    revealed,
    findingsSubmittedAt: revealed ? '2026-11-06T05:00:00Z' : null,
    canWork: true,
    questions: [question],
    interviews: [
      {
        id: 'iv1',
        persona: 'Pedagang A',
        enumerator: 'Bunga H.',
        records: [
          {
            id: 'rec1',
            key: 'beras',
            versions: revealed
              ? [
                  v(1, { amount: 14500, unit: 'kg' }, 'entry', 'Bunga H.', 'enumerator'),
                  v(2, { amount: 14500, unit: 'ons' }, 'injected', null, 'system', { isInjected: true }),
                ]
              : [
                  v(1, { amount: 14500, unit: 'kg' }, 'entry', 'Bunga H.', 'enumerator'),
                  v(2, { amount: 14500, unit: 'ons' }, 'handoff', 'Dodi E.', 'data_entry'),
                ],
          },
        ],
      },
    ],
    findings: [],
    commitments: [{ id: 'c1', role: 'enumerator', text: 'Saya cek satuan.', rating: 3, author: 'Bunga H.' }],
    reveal: revealed
      ? {
          injections: [
            {
              id: 'ir1',
              type: 'unit_swap',
              trigger: 'enumerator_to_data_entry',
              interviewId: 'iv1',
              questionKey: 'beras',
              recordIds: ['rec1'],
              caught: false,
              found: true,
            },
          ],
          precision: 1,
          recall: 1,
          caught: 0,
          catchable: 1,
        }
      : null,
  };
}

let role: string;
let revealed: boolean;
let calls: { method: string; path: string; body: unknown }[];

beforeEach(() => {
  role = 'pm_supervisor';
  revealed = false;
  calls = [];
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
          event: { phase: 'audit' },
          team: { code: 'PSR1KQ', name: 'Tim 1', cluster: 'Pasar', instrument: 'PIHPS', period: null },
          members: [],
          stages: ['rencana', 'wawancara', 'input', 'qc', 'keputusan', 'audit'].map((key) => ({
            key,
            status: 'running',
          })),
          activity: [],
        });
      if (path === '/audit') return json(auditData(revealed));
      if (path === '/facilitator/scores')
        return json({
          weights: {},
          teams: [
            {
              code: 'PSR1KQ',
              name: 'Tim 1',
              cluster: 'Pasar',
              scores: { accuracy: 0.8, qc_catch: 0.5, probing: null, decisions: 1, audit: null, commitment: 0.75 },
              total: 0.7625,
              detail: { answers: 10, correct: 8, caught: 1, catchable: 2 },
            },
          ],
          individuals: [],
          partners: [{ name: 'Mitra X', people: 5, total: 0.7 }],
          awards: [{ key: 'most_accurate', component: 'accuracy', value: 0.8, teams: ['PSR1KQ'] }],
          modes: {
            all: [
              {
                mode: 'app',
                interviews: 2,
                accuracyEntry: 0.9,
                accuracyFinal: 0.9,
                blankRate: 0,
                unexplained: 0,
                queriesPerInterview: 1,
                correctionsPerInterview: 0.5,
                medianMinutesToQc: 42,
              },
              {
                mode: 'paper',
                interviews: 2,
                accuracyEntry: 0.7,
                accuracyFinal: 0.7,
                blankRate: 0,
                unexplained: 2,
                queriesPerInterview: 1,
                correctionsPerInterview: 0.5,
                medianMinutesToQc: 42,
              },
            ],
            teams: [
              {
                code: 'PSR1KQ',
                modes: [
                  {
                    mode: 'app',
                    interviews: 2,
                    accuracyEntry: 0.9,
                    accuracyFinal: 0.9,
                    blankRate: 0,
                    unexplained: 0,
                    queriesPerInterview: 1,
                    correctionsPerInterview: 0.5,
                    medianMinutesToQc: 42,
                  },
                  {
                    mode: 'paper',
                    interviews: 2,
                    accuracyEntry: 0.7,
                    accuracyFinal: 0.7,
                    blankRate: 0,
                    unexplained: 2,
                    queriesPerInterview: 1,
                    correctionsPerInterview: 0.5,
                    medianMinutesToQc: 42,
                  },
                ],
              },
            ],
          },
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

describe('Audit Data', () => {
  it('sebelum Ungkap: perubahan tampil sebagai serah terima, tanpa label injeksi', async () => {
    renderAt('/audit');
    expect(await screen.findByText(id.audit.timeline)).toBeTruthy();
    expect(screen.getByText(id.audit.beforeReveal)).toBeTruthy();
    expect(screen.getByText(id.audit.changedPill)).toBeTruthy();
    expect(screen.queryByText(id.audit.injectedPill)).toBeNull();
    expect(screen.getByText(id.audit.waitSubmit)).toBeTruthy();
  });

  it('menambah temuan untuk record yang dipilih', async () => {
    renderAt('/audit');
    fireEvent.change(await screen.findByPlaceholderText(id.audit.causePlaceholder), {
      target: { value: 'Satuan tidak dicek' },
    });
    fireEvent.click(screen.getByRole('button', { name: id.audit.add }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/audit/findings')).toBe(true));
    expect(calls.find((c) => c.path === '/audit/findings')!.body).toMatchObject({
      recordId: 'rec1',
      stage: 'wawancara',
      errorType: 'unit',
      cause: 'Satuan tidak dicek',
    });
  });

  it('setelah Ungkap: injeksi ditandai dan hasil pencocokan tampil', async () => {
    revealed = true;
    renderAt('/audit');
    expect(await screen.findByText(id.audit.revealResult)).toBeTruthy();
    expect(screen.getByText(id.audit.injectedPill)).toBeTruthy();
    expect(screen.getByText(id.audit.mutations.unit_swap)).toBeTruthy();
    expect(screen.getByText(id.audit.found)).toBeTruthy();
    expect(screen.getByText(id.audit.missed)).toBeTruthy();
  });

  it('enumerator mengisi komitmen perannya', async () => {
    role = 'enumerator';
    renderAt('/audit');
    const box = await screen.findByLabelText(id.roles.enumerator);
    fireEvent.change(box, { target: { value: 'Saya membaca pertanyaan apa adanya.' } });
    fireEvent.click(screen.getByRole('button', { name: id.audit.saveCommitment }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === 'PUT' && c.path === '/audit/commitments')?.body).toEqual({
        text: 'Saya membaca pertanyaan apa adanya.',
      }),
    );
  });
});

describe('Dasbor Skor', () => {
  it('fasilitator melihat peringkat dan penghargaan', async () => {
    role = 'facilitator';
    setViewTeam('PSR1KQ');
    renderAt('/skor');
    expect(await screen.findByText(id.scores.ranking)).toBeTruthy();
    expect(screen.getByText(id.scores.awardNames.most_accurate)).toBeTruthy();
    expect(screen.getAllByText('76').length).toBeGreaterThan(0);
    expect(screen.getByText(id.paper.compareTitle)).toBeTruthy();
    expect(screen.getByText(id.paper.metrics.unexplained)).toBeTruthy();
    expect(screen.getByText('Aplikasi 90 · Kertas 70')).toBeTruthy();
  });

  it('peserta diarahkan ke beranda', async () => {
    renderAt('/skor');
    expect(await screen.findByText(id.home.title)).toBeTruthy();
  });
});
