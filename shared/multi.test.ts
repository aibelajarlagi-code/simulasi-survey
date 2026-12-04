// Pertanyaan "jawaban boleh lebih dari 1" (kuesioner BI lengkap, 4 Des): kosong, skip logic, penilaian, "Lainnya".
import { describe, expect, it } from 'vitest';
import { checkAnswer, isEmpty, isOther, isShown, type Context, type Question } from './validation';

const base = {
  unitOptions: [],
  unitRule: {},
  percentGroup: null,
  blankAllowed: false,
  validation: { required: true },
};
const multi: Question = {
  ...base,
  key: 'alasan',
  label: 'Alasan',
  answerType: 'multi_choice',
  options: ['Syarat rumit', 'Suku bunga tinggi', 'Ketersediaan jaminan', 'Lainnya, sebutkan'],
};
const follow: Question = {
  ...base,
  key: 'rinci',
  label: 'Rincian',
  answerType: 'choice',
  options: ['Ya', 'Tidak'],
  showIf: { any: [{ q: 'alasan', in: [1] }] },
};
const ctx = { questions: [multi, follow], history: () => [] } as unknown as Context;

describe('pilihan ganda', () => {
  it('kosong bila belum ada yang dicentang', () => {
    expect(isEmpty(multi, { choices: [] })).toBe(true);
    expect(isEmpty(multi, { choices: [2] })).toBe(false);
    expect(checkAnswer(ctx, multi, { choices: [] })).toEqual([{ level: 'missing', code: 'missing' }]);
    expect(checkAnswer(ctx, multi, { choices: [0, 3] })).toEqual([]);
  });

  it('skip logic membaca pilihan yang dicentang', () => {
    expect(isShown([multi, follow], 'rinci', { alasan: { choices: [0] } })).toBe(false);
    expect(isShown([multi, follow], 'rinci', { alasan: { choices: [0, 1] } })).toBe(true);
  });

  it('mengenali pilihan "Lainnya"', () => {
    expect(isOther('Lainnya, sebutkan')).toBe(true);
    expect(isOther('Lain-lain sebutkan ...')).toBe(true);
    expect(isOther('Suku bunga tinggi')).toBe(false);
  });
});
