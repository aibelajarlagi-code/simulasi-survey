// Sekali jalan: mengekspor konten dummy dari mockup (mockup/js/surveys.js) ke berkas JSON di seed/.
// Setelah itu seed/ menjadi sumber kebenaran; jalankan ulang hanya bila ingin menimpa dengan isi mockup.
//   node scripts/export-mockup-seed.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, 'mockup/js/surveys.js'), 'utf8'), sandbox);
const SV = sandbox.window.SF_SURVEYS;

const CLUSTER_OF = {
  PIHPS: 'pasar_harga',
  SPH: 'pasar_harga',
  SPE: 'usaha_konsumen',
  SK: 'usaha_konsumen',
  SKDU: 'usaha_konsumen',
  SHPR: 'properti',
  PPKom: 'properti',
};
const CLUSTER_NAME = {
  pasar_harga: 'Pasar dan Harga',
  usaha_konsumen: 'Pelaku Usaha dan Konsumen',
  properti: 'Properti',
};
const NEUTRAL = ['Boleh disebutkan angkanya?', 'Itu untuk periode yang mana?', 'Sama dengan periode kapan?'];

function answerType(it) {
  if (it.type === 'choice') return it.options.length === 5 && it.ordinal ? 'scale5' : 'choice';
  return it.type;
}

function toAnswer(it, a) {
  if (a == null) return null;
  if (Array.isArray(a)) return { amount: a[0], unit: a[1], period: null };
  if (it.type === 'text') return { text: a };
  if (it.type === 'choice') return { choice: a };
  return { amount: a, unit: it.units ? it.units[0] : it.unit || null, period: null };
}

function question(s, it, ord) {
  const prior = {};
  if (it.type !== 'text')
    s.respondents.forEach((r) => {
      prior[r.id] = Array.from(SV.history(s, r.id, it));
    });
  const validation = {};
  for (const k of [
    'warn',
    'alert',
    'up',
    'down',
    'warnPP',
    'min',
    'max',
    'round',
    'vol',
    'trend',
    'sticky',
    'ordinal',
    'score',
    'realizes',
    'na',
    'required',
  ]) {
    if (it[k] !== undefined && it[k] !== null) validation[k] = it[k];
  }
  return {
    ord,
    key: it.id,
    label: it.label,
    text_verbatim: it.q,
    answer_type: answerType(it),
    unit_options: it.units || (it.unit ? [it.unit] : []),
    options: it.options || [],
    reference_period: it.type === 'price' || it.type === 'number' ? s.qPeriod : null,
    prior_value: prior,
    probe_hints: {
      neutral: NEUTRAL,
      avoid: [`Apakah ${it.label.toLowerCase()} masih sama dengan ${s.prevLabel}?`],
      note: it.hint || null,
    },
    pitfalls: [],
    unit_rule: it.units
      ? { std: it.units[0], convert: Object.fromEntries(it.units.map((u) => [u, SV.UNITS[u].f])) }
      : {},
    percent_group: it.group || null,
    skip_logic: null,
    blank_allowed: (it.type === 'price' || it.type === 'number') && !!it.na,
    validation,
  };
}

function rulesFor(s) {
  const t = s.inject,
    L = [],
    q = (k) => ({ selector: 'by_question', survey_key: s.id, question_key: k, persona_key: 'r1' });
  if (t.drop) L.push({ trigger: 'enumerator_to_data_entry', mutation: { type: 'drop_value' }, target: q(t.drop) });
  if (t.unit) {
    const it = s.items.find((x) => x.id === t.unit);
    L.push({
      trigger: 'data_entry_to_qc',
      mutation: { type: 'unit_swap', from: it.units[0], to: it.units[1] },
      target: q(t.unit),
    });
  } else if (t.format)
    L.push({ trigger: 'data_entry_to_qc', mutation: { type: 'format_scale', factor: 1000000 }, target: q(t.format) });
  else if (t.shift)
    L.push({ trigger: 'data_entry_to_qc', mutation: { type: 'outlier', factor: 3.2 }, target: q(t.shift) });
  if (t.swap)
    L.push({
      trigger: 'data_entry_to_qc',
      mutation: { type: 'value_swap', with_question_key: t.swap[1] },
      target: q(t.swap[0]),
    });
  if (t.period)
    L.push({ trigger: 'qc_to_supervisor', mutation: { type: 'period_shift', to: s.prevLabel }, target: q(t.period) });
  else if (t.flip) L.push({ trigger: 'qc_to_supervisor', mutation: { type: 'direction_flip' }, target: q(t.flip) });
  return L;
}

const instruments = {},
  personas = {},
  rules = {};
for (const s of SV.list) {
  const c = CLUSTER_OF[s.group];
  (instruments[c] ||= []).push({
    survey_key: s.id,
    title: s.name,
    meta: {
      group: s.group,
      freq: s.freq,
      period: s.period,
      prev_label: s.prevLabel,
      current_label: s.qPeriod,
      periods: s.periods,
      respondent_type: s.respType,
      objective: s.tujuan,
      reasons: s.reasons,
      pitfalls: s.pitfalls,
      risks: s.risks,
      checklist: s.checklist || [],
      groups: s.groups || [],
      panel: s.panel !== false,
      reason_any_change: !!s.reasonAnyChange,
    },
    questions: s.items.map((it, i) => question(s, it, i + 1)),
  });
  s.respondents.forEach((r) => {
    const key = {};
    s.items.forEach((it) => {
      const a = r.id === 'r1' ? s.scenario[it.id] : r.reserve ? null : SV.peerAnswer(s, r.id, it);
      const v = toAnswer(it, a);
      if (v) key[it.id] = v;
    });
    (personas[c] ||= []).push({
      survey_key: s.id,
      key: r.id,
      name: r.name,
      profile: [r.place, r.note].filter(Boolean).join(' · '),
      channel: r.channel,
      difficulty: r.difficulty,
      behavior: { reserve: r.reserve, trainee: r.id === 'r1' },
      answer_key: key,
      clarifications: {
        default: `Responden mengonfirmasi angka yang dikirim sudah benar dan berlaku untuk ${s.qPeriod}.`,
      },
    });
  });
  (rules[c] ||= []).push(...rulesFor(s));
}

const out = (p, data) => {
  const f = join(root, 'seed', p);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify(data, null, 2) + '\n');
  console.log('seed/' + p);
};
for (const c of Object.keys(CLUSTER_NAME)) {
  out(`instruments/${c}.json`, instruments[c]);
  out(`personas/${c}.json`, personas[c]);
  out(`injection_rules/${c}.json`, rules[c]);
}
out(
  'inject_cards.json',
  SV.CARDS.map((card, i) => ({
    key: ['menolak', 'berhalangan', 'duplikat', 'kerahasiaan', 'isi_saja', 'chat_pribadi'][i],
    target_role: 'pm_supervisor',
    ...card,
  })),
);
out('qc_rules.json', [
  {
    survey_key: 'shpr-primer',
    rule_type: 'change_threshold',
    params: { price_qtq_up: 0.12, price_qtq_down: -0.01, sales_qtq_up: 1.0 },
  },
  { survey_key: 'shpr-primer', rule_type: 'percent_sum', params: { group: 'bayar' } },
  { survey_key: 'sk', rule_type: 'percent_sum', params: { group: 'alokasi' } },
  { survey_key: 'sph', rule_type: 'reason_required', params: { on: 'any_change' } },
  {
    survey_key: 'skdu',
    rule_type: 'direction_consistency',
    params: { expectation: 'eksp_usaha', realization: 'real_usaha' },
  },
  { survey_key: 'spe', rule_type: 'format_check', params: { unit: 'Rp juta' } },
  { survey_key: 'pihps-pasokan', rule_type: 'format_check', params: { std_unit: 'kuintalq' } },
]);
