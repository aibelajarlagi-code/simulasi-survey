// Jenis kesalahan pada umpan balik: fungsi murni, tanpa database.
import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/validation';
import { mistakeOf } from '../lib/feedback';
import { isCorrect } from '../lib/scoring';

const price: Question = {
  key: 'cabai',
  label: 'Cabai rawit',
  answerType: 'price',
  unitOptions: ['kg', 'ons'],
  unitRule: { std: 'kg', convert: { kg: 1, ons: 10 } },
  options: [],
  percentGroup: null,
  blankAllowed: true,
  validation: { na: 'Tidak tersedia' },
};
const choice: Question = { ...price, key: 'arah', answerType: 'choice', options: ['Naik', 'Turun'], unitOptions: [] };
const KEY = { amount: 37000, unit: 'kg' };
const why = (q: Question, key: object, a: object | undefined, prior: number | null = 35500) => {
  // Every case here is a wrong answer.
  expect(isCorrect(q, key, a, 'hari ini')).toBe(false);
  return mistakeOf(q, key, a, prior, 'hari ini');
};

describe('jenis kesalahan', () => {
  it('angka periode lalu dicatat sebagai jawaban', () => {
    expect(why(price, KEY, { amount: 35500, unit: 'kg' })).toBe('stale');
  });

  it('satuan, digit, periode, dan angka lain', () => {
    expect(why(price, KEY, { amount: 37000, unit: 'ons' })).toBe('unit');
    expect(why(price, KEY, { amount: 370000, unit: 'kg' })).toBe('digits');
    expect(why(price, KEY, { amount: 3700, unit: 'kg' })).toBe('digits');
    expect(why(price, KEY, { amount: 37000, unit: 'kg', period: 'kemarin' })).toBe('period');
    expect(why(price, KEY, { amount: 39000, unit: 'kg' })).toBe('value');
    // Without a prior value the stale check cannot fire.
    expect(why(price, KEY, { amount: 35500, unit: 'kg' }, null)).toBe('value');
  });

  it('tidak tersedia dan kosong', () => {
    expect(why(price, { na: true }, { amount: 0, unit: 'kg' })).toBe('na_filled');
    expect(why(price, KEY, { na: true })).toBe('na_missed');
    expect(why(price, KEY, undefined)).toBe('missing');
    expect(why(price, KEY, { blank: true })).toBe('missing');
  });

  it('pilihan', () => {
    expect(why(choice, { choice: 0 }, { choice: 1 })).toBe('choice');
  });
});
