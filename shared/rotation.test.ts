import { describe, expect, it } from 'vitest';
import { defaultPersonas, roleOf, roundRoles } from './rotation';

describe('giliran peran', () => {
  it('triad: tiap orang sekali menjadi enumerator, responden, dan observer', () => {
    const rounds = [1, 2, 3].map((r) => roundRoles(3, r)!);
    expect(rounds).toEqual([
      { enumerator: 1, respondent: 2, observers: [3] },
      { enumerator: 2, respondent: 3, observers: [1] },
      { enumerator: 3, respondent: 1, observers: [2] },
    ]);
    expect(roundRoles(3, 4)).toBeNull();
    expect(roleOf(3, 4, 1)).toBe('rest');
  });

  it('kelompok berempat: empat ronde, dua observer per ronde', () => {
    for (let seat = 1; seat <= 4; seat++) {
      const roles = [1, 2, 3, 4].map((r) => roleOf(4, r, seat));
      expect(roles.filter((x) => x === 'enumerator')).toHaveLength(1);
      expect(roles.filter((x) => x === 'respondent')).toHaveLength(1);
      expect(roles.filter((x) => x === 'observer')).toHaveLength(2);
    }
    expect(roundRoles(4, 4)).toEqual({ enumerator: 4, respondent: 1, observers: [2, 3] });
  });
});

describe('persona bawaan', () => {
  const empty = (n: number) => Array.from({ length: n }, () => ({ persona1: null, persona2: null }));

  it('berbeda dalam satu sesi, sesi 2 memakai persona yang belum dipakai', () => {
    expect(defaultPersonas(empty(3), ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'])).toEqual([
      { persona1: 'r1', persona2: 'r4' },
      { persona1: 'r2', persona2: 'r5' },
      { persona1: 'r3', persona2: 'r6' },
    ]);
  });

  it('bila persona kurang, sesi 2 tidak memberi enumerator persona yang sudah ia kenal', () => {
    for (const [n, order] of [
      [3, ['r1', 'r2', 'r3', 'r4']],
      [4, ['r1', 'r2', 'r3', 'r4', 'r5']],
    ] as const) {
      const out = defaultPersonas(empty(n), [...order]);
      expect(new Set(out.map((m) => m.persona1)).size).toBe(n);
      expect(new Set(out.map((m) => m.persona2)).size).toBe(n);
      out.forEach((m, i) => {
        const enumerator = out[(i - 1 + n) % n];
        expect(m.persona2).not.toBe(m.persona1);
        expect(m.persona2).not.toBe(enumerator.persona1);
      });
    }
    expect(defaultPersonas(empty(3), ['r1', 'r2', 'r3', 'r4']).map((m) => m.persona2)).toEqual(['r4', 'r3', 'r1']);
  });

  it('pilihan dari CSV dipertahankan', () => {
    const out = defaultPersonas(
      [
        { persona1: 'r3', persona2: null },
        { persona1: null, persona2: 'r1' },
        { persona1: null, persona2: null },
      ],
      ['r1', 'r2', 'r3', 'r4', 'r5'],
    );
    expect(out[0].persona1).toBe('r3');
    expect(out[1].persona2).toBe('r1');
    expect(out.map((m) => m.persona1)).toEqual(['r3', 'r1', 'r2']);
  });
});
