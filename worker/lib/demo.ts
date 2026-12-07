// Data contoh untuk melihat tampilan fasilitator (pantauan, skor, rangkuman observasi) sebelum acara: seolah semua
// kelompok sudah menyelesaikan Sesi 1 dan Sesi 2. Ditandai interviews.demo = 1 sehingga bisa dihapus tanpa menyentuh
// data peserta asli. Per kelompok, dengan beberapa pernyataan berparameter JSON: muat di batas paket gratis
// (10 ms CPU, sedikit kueri per permintaan).
import { toQuestion, type InstrumentMeta, type QuestionRow } from '../../shared/instrument';
import { isChoice, type Answer, type Answers } from '../../shared/validation';
import { loadGroup, schedule } from './rounds';
import { observationShare, tally } from './scoring';

/** Deterministic 0..1 from a string, so the same team always gets the same example data. */
function rand(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h / 2 ** 32;
}

/** A plausible recording mistake for one keyed answer. */
function mistake(q: ReturnType<typeof toQuestion>, key: Answer, seed: string): Answer {
  if (isChoice(q) && key.choice != null) {
    const n = q.options?.length ?? 2;
    return { ...key, choice: (key.choice + 1) % Math.max(n, 2) };
  }
  if (q.answerType === 'multi_choice') return { ...key, choices: (key.choices ?? []).slice(1) };
  if (key.amount != null) return { ...key, amount: Math.round(key.amount * (rand(seed) < 0.5 ? 1.1 : 10)) };
  if (key.na) return { amount: 0 };
  return { ...key, na: true };
}

interface Indicator {
  id: string;
  sessions?: number[];
}

/** Personas the team's members play (as a subquery bound to the team id). */
const PLAYED =
  'SELECT persona1_id FROM participants WHERE team_id = ?1 UNION SELECT persona2_id FROM participants WHERE team_id = ?1';

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

/** Statements that fill one team's empty slots with example interviews, records, and observer sheets. */
export async function demoFillStatements(db: D1Database, teamId: string, indicators: Indicator[]) {
  const [group, existing, qrows, meta, keys] = await Promise.all([
    loadGroup(db, teamId),
    db
      .prepare('SELECT session, round FROM interviews WHERE team_id = ?')
      .bind(teamId)
      .all<{ session: number; round: number }>(),
    db
      .prepare(
        `SELECT q.* FROM questions q WHERE q.instrument_id IN (SELECT instrument_id FROM personas WHERE id IN (${PLAYED}))
         ORDER BY q.instrument_id, q.ord`,
      )
      .bind(teamId)
      .all<QuestionRow & { id: string; instrument_id: string }>(),
    db
      .prepare(
        `SELECT i.id, i.meta FROM instruments i WHERE i.id IN (SELECT instrument_id FROM personas WHERE id IN (${PLAYED}))`,
      )
      .bind(teamId)
      .all<{ id: string; meta: string }>(),
    db
      .prepare(`SELECT p.id, p.answer_key, p.channel, p.instrument_id FROM personas p WHERE p.id IN (${PLAYED})`)
      .bind(teamId)
      .all<{ id: string; answer_key: string; channel: string; instrument_id: string }>(),
  ]);
  const taken = new Set(existing.results.map((r) => `${r.session}-${r.round}`));
  // A mixed group's interviews can use different surveys.
  const periods = new Map(meta.results.map((m) => [m.id, (JSON.parse(m.meta) as InstrumentMeta).current_label ?? '']));
  const ivs: unknown[] = [];
  const recs: unknown[] = [];
  const vers: unknown[] = [];
  const obs: unknown[] = [];

  for (const slot of schedule(group)) {
    const persona = slot.respondent.personas[slot.session];
    const p = persona && keys.results.find((k) => k.id === persona.id);
    if (!p || taken.has(`${slot.session}-${slot.round}`)) continue;
    const key = JSON.parse(p.answer_key) as Answers;
    const rows = qrows.results.filter((q) => q.instrument_id === p.instrument_id);
    const qs = rows.map(toQuestion);
    const period = periods.get(p.instrument_id) ?? '';
    // Sesi 2 comes out a little better than Sesi 1, as the training hopes.
    const wrongRate = slot.session === 1 ? 0.3 : 0.15;
    const recorded: Answers = {};
    qs.forEach((q, i) => {
      const k = key[q.key];
      if (!k) return;
      const seed = `${teamId}/${slot.session}/${slot.round}/${q.key}`;
      const a = q.answerType !== 'text' && rand(seed) < wrongRate ? mistake(q, k, seed) : k;
      recorded[q.key] = a;
      const recordId = crypto.randomUUID();
      const versionId = crypto.randomUUID();
      recs.push({ id: recordId, q: rows[i].id, v: versionId, iv: slot.session * 10 + slot.round });
      vers.push({ id: versionId, r: recordId, value: JSON.stringify(a), actor: slot.enumerator.id });
    });
    const score = tally(qs, key, recorded, period);
    const ivId = crypto.randomUUID();
    ivs.push({
      id: ivId,
      slot: slot.session * 10 + slot.round,
      enumerator: slot.enumerator.id,
      persona: p.id,
      session: slot.session,
      round: slot.round,
      respondent: slot.respondent.id,
      channel: p.channel,
      correct: score.correct,
      total: score.total,
    });
    const yesRate = slot.session === 1 ? 0.6 : 0.8;
    for (const o of slot.observers) {
      const scores: Record<string, { v: string }> = {};
      for (const ind of indicators) {
        if (ind.sessions && !ind.sessions.includes(slot.session)) continue;
        scores[ind.id] = { v: rand(`${ivId}/${o.id}/${ind.id}`) < yesRate ? 'ya' : 'tidak' };
      }
      const json = JSON.stringify(scores);
      obs.push({ id: crypto.randomUUID(), iv: ivId, observer: o.id, scores: json, share: observationShare(json) });
    }
  }
  if (!ivs.length) return { statements: [] as D1PreparedStatement[], interviews: 0 };
  // Records point at their interview through the slot number, resolved inside SQL.
  const ivBySlot = Object.fromEntries((ivs as { id: string; slot: number }[]).map((x) => [x.slot, x.id]));
  for (const r of recs as { iv: number | string }[]) r.iv = ivBySlot[r.iv as number];
  const j = (v: unknown) => JSON.stringify(v);
  const x = (k: string) => `json_extract(value, '$.${k}')`;
  return {
    interviews: ivs.length,
    statements: [
      db
        .prepare(
          `INSERT INTO interviews (id, team_id, enumerator_id, persona_id, session, round, respondent_id, channel, status,
             started_at, submitted_at, score_correct, score_answers, demo)
           SELECT ${x('id')}, ?, ${x('enumerator')}, ${x('persona')}, ${x('session')}, ${x('round')}, ${x('respondent')},
             ${x('channel')}, 'submitted', ${NOW}, ${NOW}, ${x('correct')}, ${x('total')}, 1 FROM json_each(?)`,
        )
        .bind(teamId, j(ivs)),
      db
        .prepare(
          `INSERT INTO records (id, interview_id, question_id, current_version_id)
           SELECT ${x('id')}, ${x('iv')}, ${x('q')}, ${x('v')} FROM json_each(?)`,
        )
        .bind(j(recs)),
      db
        .prepare(
          `INSERT INTO record_versions (id, record_id, version_no, value, actor_id, actor_role, change_type)
           SELECT ${x('id')}, ${x('r')}, 1, ${x('value')}, ${x('actor')}, 'enumerator', 'entry' FROM json_each(?)`,
        )
        .bind(j(vers)),
      db
        .prepare(
          `INSERT INTO observations (id, interview_id, observer_id, indicator_scores, share)
           SELECT ${x('id')}, ${x('iv')}, ${x('observer')}, ${x('scores')}, ${x('share')} FROM json_each(?)`,
        )
        .bind(j(obs)),
    ],
  };
}

/** Statements that remove every example interview of the event, with its records and sheets. */
export function demoClearStatements(db: D1Database, eventId: string): D1PreparedStatement[] {
  const IV = `SELECT i.id FROM interviews i JOIN teams t ON t.id = i.team_id WHERE t.event_id = ? AND i.demo = 1`;
  return [
    `DELETE FROM observations WHERE interview_id IN (${IV})`,
    `DELETE FROM record_versions WHERE record_id IN (SELECT r.id FROM records r WHERE r.interview_id IN (${IV}))`,
    `DELETE FROM records WHERE interview_id IN (${IV})`,
    `DELETE FROM interviews WHERE id IN (${IV})`,
  ].map((sql) => db.prepare(sql).bind(eventId));
}

/**
 * Statements that undo one participant's trying-out: interviews they conducted (with records and every sheet on
 * them), sheets they wrote, their activity lines, and their sign-in and the institution they typed (they pick their name and type it again). Their team,
 * seat, personas, and the group's round stay.
 */
export function participantResetStatements(db: D1Database, participantId: string): D1PreparedStatement[] {
  const IV = 'SELECT id FROM interviews WHERE enumerator_id = ?';
  return [
    `DELETE FROM interview_photos WHERE interview_id IN (${IV})`,
    `DELETE FROM evidence WHERE interview_id IN (${IV})`,
    `DELETE FROM observations WHERE interview_id IN (${IV})`,
    `DELETE FROM record_versions WHERE record_id IN (SELECT id FROM records WHERE interview_id IN (${IV}))`,
    `DELETE FROM records WHERE interview_id IN (${IV})`,
    `DELETE FROM interviews WHERE enumerator_id = ?`,
    `DELETE FROM observations WHERE observer_id = ?`,
    `DELETE FROM activity WHERE actor_id = ?`,
    `UPDATE participants SET auth_uid = NULL, partner_name = NULL WHERE id = ?`,
  ].map((sql) => db.prepare(sql).bind(participantId));
}
