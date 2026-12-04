// Mengubah baris instrumen/pertanyaan (dari D1 atau seed/) menjadi bentuk yang dipakai mesin validasi.
import type { AnswerType, Context, Question, ShowIf, Validation } from './validation';

export interface QuestionRow {
  key: string;
  label: string;
  answer_type: string;
  unit_options: string[] | string;
  unit_rule: Question['unitRule'] | string;
  options: string[] | string;
  percent_group: string | null;
  blank_allowed: boolean | number;
  validation: Validation | string;
  skip_logic?: ShowIf | string | null;
}

export interface InstrumentMeta {
  current_label?: string;
  prev_label?: string;
  periods?: string[];
  panel?: boolean;
  reason_any_change?: boolean;
  groups?: { id: string; label: string }[];
  reasons?: string[];
  pitfalls?: string[];
  period?: string;
  freq?: string;
  respondent_type?: string;
}

const parse = <T>(v: T | string): T => (typeof v === 'string' ? (JSON.parse(v) as T) : v);

export function toQuestion(row: QuestionRow): Question {
  return {
    key: row.key,
    label: row.label,
    answerType: row.answer_type as AnswerType,
    unitOptions: parse(row.unit_options),
    unitRule: parse(row.unit_rule),
    options: parse(row.options),
    percentGroup: row.percent_group,
    blankAllowed: !!row.blank_allowed,
    validation: parse(row.validation),
    showIf: row.skip_logic ? parse(row.skip_logic) : null,
  };
}

export function buildContext(opts: {
  questions: Question[];
  meta: InstrumentMeta;
  priceThreshold?: number;
  history: Record<string, number[]>;
  peers: Record<string, number[]>;
}): Context {
  return {
    questions: opts.questions,
    currentPeriod: opts.meta.current_label ?? '',
    panel: opts.meta.panel !== false,
    reasonAnyChange: !!opts.meta.reason_any_change,
    priceThreshold: opts.priceThreshold ?? 0.2,
    groups: opts.meta.groups ?? [],
    history: (k) => opts.history[k] ?? [],
    peers: (k) => opts.peers[k] ?? [],
  };
}
