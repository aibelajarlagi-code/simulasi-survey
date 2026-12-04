// Penilaian pertanyaan "jawaban boleh lebih dari 1": benar hanya bila himpunan pilihannya sama persis.
import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/validation';
import { isCorrect } from '../lib/scoring';
import { cleanAnswer } from '../routes/interviews';

const multi: Question = {
  key: 'alasan',
  label: 'Alasan',
  answerType: 'multi_choice',
  options: ['Syarat rumit', 'Suku bunga tinggi', 'Ketersediaan jaminan'],
  unitOptions: [],
  unitRule: {},
  percentGroup: null,
  blankAllowed: false,
  validation: { required: true },
};

describe('pilihan ganda', () => {
  it('dinilai sebagai himpunan', () => {
    expect(isCorrect(multi, { choices: [1, 0] }, { choices: [0, 1] }, '')).toBe(true);
    expect(isCorrect(multi, { choices: [0, 1] }, { choices: [0] }, '')).toBe(false);
    expect(isCorrect(multi, { choices: [0] }, { choices: [0, 2] }, '')).toBe(false);
  });

  it('isian dibersihkan: angka bulat unik, berurutan', () => {
    expect(cleanAnswer({ choices: [2, 0, 2, -1, 1.5, 'x' as unknown as number] }).choices).toEqual([0, 2]);
  });
});
