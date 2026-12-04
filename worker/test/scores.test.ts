// Rumus skor (Tahap 6): per peserta dengan Sesi 1 vs Sesi 2, rekap per lembaga dan survei, penghargaan individu.
import { describe, expect, it } from 'vitest';
import { computeScores, type ScoreFacts } from '../lib/scoring';

const facts: ScoreFacts = {
  teams: [
    { id: 't1', code: 'A', name: 'Tim 1', survey: 'PIHPS' },
    { id: 't2', code: 'B', name: 'Tim 2', survey: 'SK' },
  ],
  participants: [
    { id: 'p1', teamId: 't1', name: 'Andi', partner: 'BPS', role: 'enumerator' },
    { id: 'p2', teamId: 't1', name: 'Bunga', partner: 'Mitra X', role: 'enumerator' },
    { id: 'p3', teamId: 't2', name: 'Cahyo', partner: 'BPS', role: 'enumerator' },
  ],
  answers: [
    // Andi: 1/2 on paper, 2/2 in the app.
    { teamId: 't1', enumeratorId: 'p1', session: 1, correct: true },
    { teamId: 't1', enumeratorId: 'p1', session: 1, correct: false },
    { teamId: 't1', enumeratorId: 'p1', session: 2, correct: true },
    { teamId: 't1', enumeratorId: 'p1', session: 2, correct: true },
    // Cahyo: 2/2 in session 1.
    { teamId: 't2', enumeratorId: 'p3', session: 1, correct: true },
    { teamId: 't2', enumeratorId: 'p3', session: 1, correct: true },
  ],
  observations: [
    { teamId: 't1', enumeratorId: 'p1', session: 1, avg: 0.5 },
    { teamId: 't1', enumeratorId: 'p1', session: 2, avg: 1 },
    { teamId: 't1', enumeratorId: 'p2', session: 1, avg: 1 },
  ],
};

describe('skor', () => {
  const s = computeScores(facts, { accuracy: 1, probing: 1 });

  it('per peserta, dengan perbandingan Sesi 1 dan Sesi 2', () => {
    const andi = s.individuals.find((i) => i.id === 'p1')!;
    expect(andi.scores).toEqual({ accuracy: 0.75, probing: 0.75 });
    expect(andi.sessions[1]).toEqual({ accuracy: 0.5, probing: 0.5 });
    expect(andi.sessions[2]).toEqual({ accuracy: 1, probing: 1 });
    expect(andi.total).toBe(0.75);
    expect(andi).toMatchObject({ team: 'Tim 1', survey: 'PIHPS', detail: { answers: 4, correct: 3, observations: 2 } });
    // No interview yet: no accuracy, but probing from the observer still counts.
    expect(s.individuals.find((i) => i.id === 'p2')!.scores).toEqual({ accuracy: null, probing: 1 });
  });

  it('rekap per lembaga dan per survei dari rata-rata peserta', () => {
    expect(s.partners.map((p) => p.name)).toEqual(['BPS', 'Mitra X']);
    const bps = s.partners[0];
    expect(bps.people).toBe(2);
    expect(bps.scores.accuracy).toBe((0.75 + 1) / 2);
    expect(bps.sessions[2].accuracy).toBe(1);
    expect(s.surveys.map((x) => [x.name, x.people])).toEqual([
      ['PIHPS', 2],
      ['SK', 1],
    ]);
  });

  it('penghargaan untuk individu, seri dibagi', () => {
    const acc = s.awards.find((a) => a.key === 'most_accurate')!;
    expect(acc.value).toBe(1);
    expect(acc.winners.map((w) => w.name)).toEqual(['Cahyo']);
    const probing = s.awards.find((a) => a.key === 'best_probing')!;
    expect(probing.winners.map((w) => w.name)).toEqual(['Bunga']);
    expect(probing.winners[0]).toEqual({ id: 'p2', name: 'Bunga', partner: 'Mitra X', team: 'Tim 1' });
  });
});
