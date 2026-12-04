// Membangun pernyataan SQL seed dari berkas JSON di seed/. Dipakai oleh `npm run db:seed` dan oleh tes.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPin } from '../shared/pin.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, 'seed', p), 'utf8'));
const CLUSTERS = ['pasar_harga', 'usaha_konsumen', 'properti'];

// Hapus anak sebelum induk agar foreign key tetap valid.
const TABLES = [
  'qc_slips',
  'handoffs',
  'interview_photos',
  'plan_checks',
  'activity',
  'field_plans',
  'commitments',
  'audit_findings',
  'evidence',
  'observations',
  'injection_rules',
  'inject_dispatches',
  'inject_cards',
  'queries',
  'photos',
  'record_versions',
  'records',
  'interviews',
  'personas',
  'questions',
  'participants',
  'teams',
  'instruments',
  'clusters',
  'qc_rules',
  'login_attempts',
  'events',
];

const json = (v) => JSON.stringify(v ?? null);

/**
 * @param {{ pin: string }} opts PIN fasilitator untuk event ini.
 * @returns {Promise<{ sql: string, params: unknown[] }[]>}
 */
export async function buildSeedStatements({ pin }) {
  const st = [];
  const add = (table, row) => {
    const cols = Object.keys(row);
    st.push({
      sql: `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      params: cols.map((c) => row[c]),
    });
  };
  for (const t of TABLES) st.push({ sql: `DELETE FROM ${t}`, params: [] });

  const ev = read('event.json');
  const eventId = 'evt_' + ev.event.key;
  add('events', {
    id: eventId,
    name: ev.event.name,
    event_date: ev.event.event_date,
    phase: 'setup',
    join_code: ev.event.join_code,
    facilitator_pin_hash: await hashPin(pin),
    settings: json(ev.event.settings),
  });
  for (const c of ev.clusters) add('clusters', { id: 'cl_' + c.key, event_id: eventId, key: c.key, name: c.name });

  for (const c of CLUSTERS) {
    for (const ins of read(`instruments/${c}.json`)) {
      const insId = 'ins_' + ins.survey_key;
      add('instruments', {
        id: insId,
        cluster_id: 'cl_' + c,
        survey_key: ins.survey_key,
        title: ins.title,
        meta: json(ins.meta),
      });
      for (const q of ins.questions) {
        add('questions', {
          id: `q_${ins.survey_key}_${q.key}`,
          instrument_id: insId,
          ord: q.ord,
          key: q.key,
          label: q.label,
          text_verbatim: q.text_verbatim,
          answer_type: q.answer_type,
          unit_options: json(q.unit_options),
          options: json(q.options),
          reference_period: q.reference_period,
          prior_value: json(q.prior_value),
          probe_hints: json(q.probe_hints),
          pitfalls: json(q.pitfalls),
          unit_rule: json(q.unit_rule),
          percent_group: q.percent_group,
          skip_logic: q.skip_logic ? json(q.skip_logic) : null,
          blank_allowed: q.blank_allowed ? 1 : 0,
          validation: json(q.validation),
        });
      }
    }
    for (const p of read(`personas/${c}.json`)) {
      add('personas', {
        id: `per_${p.survey_key}_${p.key}`,
        cluster_id: 'cl_' + c,
        instrument_id: 'ins_' + p.survey_key,
        key: p.key,
        name: p.name,
        profile: p.profile,
        channel: p.channel,
        difficulty: p.difficulty,
        behavior: json(p.behavior),
        answer_key: json(p.answer_key),
        clarifications: json(p.clarifications),
      });
    }
    read(`injection_rules/${c}.json`).forEach((r, i) => {
      add('injection_rules', {
        id: `ir_${c}_${i + 1}`,
        event_id: eventId,
        cluster_id: 'cl_' + c,
        team_id: null,
        trigger: r.trigger,
        mutation: json(r.mutation),
        target: json(r.target),
        status: 'scheduled',
      });
    });
  }

  for (const t of ev.teams) {
    const teamId = 'tm_' + t.code;
    add('teams', {
      id: teamId,
      event_id: eventId,
      cluster_id: 'cl_' + t.cluster,
      code: t.code,
      name: t.name,
      partner_name: null,
      instrument_id: 'ins_' + t.survey_key,
    });
    t.members.forEach((m, j) =>
      add('participants', {
        id: `pt_${t.code}_${j + 1}`,
        event_id: eventId,
        team_id: teamId,
        display_name: m.name,
        partner_name: m.partner,
        role: m.role,
      }),
    );
  }
  for (const card of read('inject_cards.json')) {
    add('inject_cards', {
      id: 'card_' + card.key,
      event_id: eventId,
      key: card.key,
      title: card.title,
      body: card.body,
      target_role: card.target_role,
      choices: json(card.choices),
    });
  }
  read('qc_rules.json').forEach((r, i) =>
    add('qc_rules', { id: `qcr_${i + 1}`, survey_key: r.survey_key, rule_type: r.rule_type, params: json(r.params) }),
  );
  return st;
}

/** Ubah pernyataan menjadi teks SQL dengan nilai literal (untuk `wrangler d1 execute --file`). */
export function toSqlText(statements) {
  const lit = (v) =>
    v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
  return (
    statements
      .map(({ sql, params }) => {
        let i = 0;
        return sql.replace(/\?/g, () => lit(params[i++])) + ';';
      })
      .join('\n') + '\n'
  );
}
