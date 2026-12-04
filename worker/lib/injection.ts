// Mesin injeksi kesalahan (SPEC 6). Aturan templat per klaster disalin menjadi aturan per tim dengan
// target yang dipilih dari seed kode tim (setara antartim, berbeda target, dapat diulang di gladi).
// Saat serah terima, aturan yang cocok mengubah nilai yang diserahkan; perubahan dicatat sebagai versi
// `injected` dan baru terlihat tim setelah fase audit + Ungkap.
import { toQuestion, type QuestionRow } from '../../shared/instrument';
import { isChoice, isEmpty, isNumeric, type Answer, type Question } from '../../shared/validation';
import type { Trigger } from './handoff';

export interface Mutation {
  type:
    | 'unit_swap'
    | 'value_swap'
    | 'drop_value'
    | 'outlier'
    | 'period_shift'
    | 'duplicate_record'
    | 'format_scale'
    | 'zero_fill'
    | 'promo_price'
    | 'direction_flip'
    | 'percent_break';
  from?: string;
  to?: string;
  factor?: number;
  with_question_key?: string;
}

export interface TeamTarget {
  selector: 'nth_in_team';
  /** Fires on the n-th interview of the team to pass this trigger (or the first eligible one after it). */
  n: number;
  question_key: string;
  with_question_key?: string;
}

// ---------- Deterministic seed ----------

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// ---------- Which questions each mutation can apply to ----------

const unitsOf = (q: Question) => Object.keys(q.unitRule.convert ?? {});

function compatible(type: Mutation['type'], q: Question, withPeriod: Set<string>): boolean {
  // Conditional questions may never be asked, so a rule on them might never fire.
  if (q.showIf?.any?.length) return false;
  switch (type) {
    case 'drop_value':
      return q.answerType !== 'text';
    case 'unit_swap':
      return unitsOf(q).length >= 2;
    case 'value_swap':
    case 'outlier':
      return isNumeric(q);
    case 'format_scale':
      return isNumeric(q) && q.answerType !== 'percent';
    case 'promo_price':
      return q.answerType === 'price';
    case 'period_shift':
      return withPeriod.has(q.key);
    case 'direction_flip':
      return isChoice(q) && !!q.validation.score;
    case 'zero_fill':
      return (q.answerType === 'price' || q.answerType === 'number') && q.blankAllowed;
    case 'percent_break':
      return q.answerType === 'percent' && !!q.percentGroup;
    case 'duplicate_record':
      return false;
  }
}

/**
 * Resolves a template into one team's rule: the template's mutation type on a question chosen from the
 * compatible ones by the team seed. Falls back to dropping a value so every team keeps the same count.
 */
export function resolveRule(
  template: { id: string; mutation: Mutation; target: { question_key?: string } },
  teamCode: string,
  questions: Question[],
  withPeriod: Set<string>,
  /** Questions already targeted by this team's other rules; avoided so no two rules collide. */
  used: Set<string> = new Set(),
  /**
   * Respondents (persona keys) whose answer key has a value for each question. Actors answer only part of a
   * survey (a trader sells a few commodities), and a rule on a question nobody answers would never fire.
   */
  answeredBy?: Map<string, Set<string>>,
): { mutation: Mutation; target: TeamTarget } {
  const seed = hash(`${teamCode}:${template.id}`);
  let mutation: Mutation = { ...template.mutation };
  const free = (qs: Question[]) => (qs.some((q) => !used.has(q.key)) ? qs.filter((q) => !used.has(q.key)) : qs);
  // Prefer questions every respondent answers; else any respondent, firing on the first interview that has it.
  let anyInterview = false;
  if (answeredBy) {
    const all = new Set([...answeredBy.values()].flatMap((s) => [...s])).size;
    const byAll = questions.filter((q) => (answeredBy.get(q.key)?.size ?? 0) === all && all > 0);
    const byAny = questions.filter((q) => answeredBy.get(q.key)?.size);
    const pick = (type: Mutation['type']) => byAll.filter((q) => compatible(type, q, withPeriod));
    anyInterview = !pick(mutation.type).length;
    questions = anyInterview ? byAny : byAll;
  }
  const together = (a: Question, b: Question) =>
    !answeredBy || [...(answeredBy.get(a.key) ?? [])].some((k) => answeredBy.get(b.key)?.has(k));
  let candidates = free(questions.filter((q) => compatible(mutation.type, q, withPeriod)));
  if (mutation.type === 'value_swap') {
    // A swap needs a partner of the same kind and base unit.
    candidates = candidates.filter((q) =>
      free(questions).some(
        (p) =>
          p.key !== q.key &&
          p.answerType === q.answerType &&
          p.unitRule.std === q.unitRule.std &&
          together(p, q) &&
          compatible('value_swap', p, withPeriod),
      ),
    );
  }
  if (!candidates.length) {
    mutation = { type: 'drop_value' };
    candidates = free(questions.filter((q) => compatible('drop_value', q, withPeriod)));
  }
  const q = candidates[seed % candidates.length];
  const target: TeamTarget = {
    selector: 'nth_in_team',
    n: anyInterview ? 1 : 1 + ((seed >>> 8) % 2),
    question_key: q.key,
  };
  if (mutation.type === 'unit_swap') {
    const units = unitsOf(q);
    mutation = { ...mutation, from: units[0], to: units[1] };
  }
  if (mutation.type === 'value_swap') {
    const partners = free(questions).filter(
      (p) =>
        p.key !== q.key &&
        p.answerType === q.answerType &&
        p.unitRule.std === q.unitRule.std &&
        together(p, q) &&
        compatible('value_swap', p, withPeriod),
    );
    target.with_question_key = partners[(seed >>> 16) % partners.length].key;
  }
  return { mutation, target };
}

// ---------- Mutations ----------

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/** The value after the mutation, or null when the mutation does not apply to this answer. */
export function mutate(q: Question, v: Answer, m: Mutation): Answer | null {
  const hasAmount = !v.na && typeof v.amount === 'number';
  switch (m.type) {
    case 'drop_value':
      return isEmpty(q, v) ? null : {};
    case 'unit_swap': {
      if (!hasAmount) return null;
      const units = unitsOf(q);
      const current = v.unit ?? q.unitRule.std;
      const to = current === (m.from ?? units[0]) ? (m.to ?? units[1]) : (m.from ?? units[0]);
      return to && to !== current ? { ...v, unit: to } : null;
    }
    case 'outlier':
      return hasAmount
        ? { ...v, amount: roundTo(v.amount! * (m.factor ?? 3.2), q.answerType === 'price' ? 100 : 1) }
        : null;
    case 'format_scale':
      return hasAmount ? { ...v, amount: v.amount! * (m.factor ?? 1_000_000) } : null;
    case 'promo_price':
      return hasAmount ? { ...v, amount: roundTo(v.amount! * 0.85, 100) } : null;
    case 'period_shift':
      return hasAmount && v.period && m.to && v.period !== m.to ? { ...v, period: m.to } : null;
    case 'zero_fill':
      return v.na ? { ...v, na: false, amount: 0 } : null;
    case 'percent_break':
      return hasAmount ? { ...v, amount: Math.min(100, v.amount! + 10) } : null;
    case 'direction_flip': {
      if (v.choice == null || !q.validation.score) return null;
      const score = q.validation.score[v.choice];
      let to = q.validation.score.findIndex((s) => s === -score && s !== 0);
      if (to < 0) to = v.choice === 0 ? q.options.length - 1 : 0;
      return to !== v.choice ? { ...v, choice: to } : null;
    }
    default:
      return null;
  }
}

export function describe(m: Mutation, q: Question, partner?: Question): string {
  switch (m.type) {
    case 'unit_swap':
      return `unit_swap ${q.key}: ${m.from} <-> ${m.to}`;
    case 'value_swap':
      return `value_swap ${q.key} <-> ${partner?.key}`;
    case 'outlier':
    case 'format_scale':
      return `${m.type} ${q.key} x${m.factor}`;
    case 'period_shift':
      return `period_shift ${q.key} -> ${m.to}`;
    default:
      return `${m.type} ${q.key}`;
  }
}

// ---------- Team rules ----------

interface RuleRow {
  id: string;
  trigger: Trigger;
  mutation: string;
  target: string;
  status: string;
}

/** Creates the team's rules from its cluster templates the first time they are needed. Idempotent. */
export async function ensureTeamRules(db: D1Database, teamId: string): Promise<void> {
  const exists = await db
    .prepare('SELECT COUNT(*) AS n FROM injection_rules WHERE team_id = ?')
    .bind(teamId)
    .first<{ n: number }>();
  if (exists!.n) return;
  const team = await db
    .prepare(
      'SELECT t.code, t.event_id, t.cluster_id, t.instrument_id, i.survey_key FROM teams t JOIN instruments i ON i.id = t.instrument_id WHERE t.id = ?',
    )
    .bind(teamId)
    .first<{ code: string; event_id: string; cluster_id: string; instrument_id: string; survey_key: string }>();
  if (!team) return;
  const [templates, questions, personas] = await db.batch([
    db
      .prepare(
        `SELECT id, trigger, mutation, target FROM injection_rules
         WHERE team_id IS NULL AND cluster_id = ? AND json_extract(target, '$.survey_key') = ? ORDER BY id`,
      )
      .bind(team.cluster_id, team.survey_key),
    db.prepare('SELECT * FROM questions WHERE instrument_id = ? ORDER BY ord').bind(team.instrument_id),
    db
      .prepare(
        "SELECT key, answer_key FROM personas WHERE instrument_id = ? AND COALESCE(json_extract(behavior, '$.reserve'), 0) = 0",
      )
      .bind(team.instrument_id),
  ]);
  const rows = questions.results as (QuestionRow & { reference_period: string | null })[];
  const qs = rows.map(toQuestion);
  const withPeriod = new Set(rows.filter((r) => r.reference_period).map((r) => r.key));
  const answeredBy = new Map<string, Set<string>>();
  for (const p of personas.results as { key: string; answer_key: string }[])
    for (const [k, a] of Object.entries(JSON.parse(p.answer_key) as Record<string, Answer>))
      if (a && !a.na && (a.amount != null || a.choice != null || a.text))
        answeredBy.set(k, (answeredBy.get(k) ?? new Set()).add(p.key));
  const used = new Set<string>();
  // Most constrained mutations choose their questions first (a value swap needs two free numeric questions),
  // so every team on the same survey ends up with the same kinds of errors.
  const rank = (t: RuleRow) => {
    const type = (JSON.parse(t.mutation) as Mutation).type;
    return type === 'value_swap' ? 0 : type === 'drop_value' ? 2 : 1;
  };
  const ordered = [...(templates.results as RuleRow[])].sort((x, y) => rank(x) - rank(y));
  const statements = ordered.map((t) => {
    const { mutation, target } = resolveRule(
      { id: t.id, mutation: JSON.parse(t.mutation), target: JSON.parse(t.target) },
      team.code,
      qs,
      withPeriod,
      used,
      answeredBy.size ? answeredBy : undefined,
    );
    used.add(target.question_key);
    if (target.with_question_key) used.add(target.with_question_key);
    return db
      .prepare(
        `INSERT INTO injection_rules (id, event_id, cluster_id, team_id, trigger, mutation, target, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled')`,
      )
      .bind(
        `${t.id}_${team.code}`,
        team.event_id,
        team.cluster_id,
        teamId,
        t.trigger,
        JSON.stringify(mutation),
        JSON.stringify(target),
      );
  });
  // Unique ids make a concurrent second call fail instead of duplicating the set.
  if (statements.length) await db.batch(statements).catch(() => undefined);
}

export interface Injection {
  value: Answer;
  note: string;
}

/**
 * Decides which scheduled rules fire on this handoff and what the handed-over values become.
 * Each rule is claimed atomically (UPDATE ... WHERE status = 'scheduled') before its values are used,
 * so two handoffs running at the same moment cannot both apply it; the loser hands over unchanged values.
 * Call `release()` if the handoff that uses the injections then fails, to put the rules back.
 */
export async function planInjections(
  db: D1Database,
  opts: {
    teamId: string;
    interviewId: string;
    trigger: Trigger;
    records: { id: string; key: string; value: Answer }[];
    questions: Question[];
    /** Manual fire from the facilitator panel: only this rule, whatever the handoff count. */
    onlyRuleId?: string;
  },
): Promise<{ injections: Map<string, Injection>; release: () => Promise<void> }> {
  await ensureTeamRules(db, opts.teamId);
  const [rules, passed, started] = await db.batch([
    db
      .prepare(
        "SELECT id, trigger, mutation, target, status FROM injection_rules WHERE team_id = ? AND trigger = ? AND status = 'scheduled' ORDER BY id",
      )
      .bind(opts.teamId, opts.trigger),
    db
      .prepare(
        'SELECT COUNT(*) AS n FROM handoffs h JOIN interviews i ON i.id = h.interview_id WHERE i.team_id = ? AND h.trigger = ?',
      )
      .bind(opts.teamId, opts.trigger),
    // Order in which the team started its interviews. Unlike the handoff count it cannot tie when two handoffs
    // run at the same moment, which left "n = 2" rules unfired on teams with only two or three interviews.
    db
      .prepare(
        'SELECT COUNT(*) AS n FROM interviews WHERE team_id = ? AND rowid <= (SELECT rowid FROM interviews WHERE id = ?)',
      )
      .bind(opts.teamId, opts.interviewId),
  ]);
  const ordinal = Math.max((passed.results[0] as { n: number }).n + 1, (started.results[0] as { n: number }).n);
  const injections = new Map<string, Injection>();
  const claims: { ruleId: string; fired: string[] }[] = [];
  const recordOf = (key: string | undefined) => opts.records.find((r) => r.key === key);
  const questionOf = (key: string) => opts.questions.find((q) => q.key === key)!;

  for (const rule of rules.results as RuleRow[]) {
    const m = JSON.parse(rule.mutation) as Mutation;
    const t = JSON.parse(rule.target) as TeamTarget;
    if (opts.onlyRuleId ? rule.id !== opts.onlyRuleId : ordinal < t.n) continue;
    const rec = recordOf(t.question_key);
    if (!rec || injections.has(rec.id)) continue;
    const q = questionOf(rec.key);
    let fired: string[];
    if (m.type === 'value_swap') {
      const other = recordOf(t.with_question_key);
      if (!other || injections.has(other.id)) continue;
      const a = rec.value;
      const b = other.value;
      if (a.na || b.na || a.amount == null || b.amount == null || a.amount === b.amount) continue;
      const note = describe(m, q, questionOf(other.key));
      injections.set(rec.id, { value: { ...a, amount: b.amount, unit: b.unit }, note });
      injections.set(other.id, { value: { ...b, amount: a.amount, unit: a.unit }, note });
      fired = [rec.id, other.id];
    } else {
      const value = mutate(q, rec.value, m);
      if (!value) continue;
      injections.set(rec.id, { value, note: describe(m, q) });
      fired = [rec.id];
    }
    claims.push({ ruleId: rule.id, fired });
  }
  if (!claims.length) return { injections, release: async () => undefined };

  const results = await db.batch(
    claims.map((cl) =>
      db
        .prepare(
          `UPDATE injection_rules SET status = 'fired', fired_record_id = ?, fired_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
           target = json_set(target, '$.interview_id', ?, '$.record_ids', json(?)) WHERE id = ? AND status = 'scheduled'`,
        )
        .bind(cl.fired[0], opts.interviewId, JSON.stringify(cl.fired), cl.ruleId),
    ),
  );
  const won = claims.filter((_, i) => results[i].meta.changes > 0);
  for (const cl of claims) if (!won.includes(cl)) for (const id of cl.fired) injections.delete(id);
  const release = async () => {
    if (!won.length) return;
    await db.batch(
      won.map((cl) =>
        db
          .prepare(
            `UPDATE injection_rules SET status = 'scheduled', fired_record_id = NULL, fired_at = NULL,
             target = json_remove(target, '$.interview_id', '$.record_ids') WHERE id = ?`,
          )
          .bind(cl.ruleId),
      ),
    );
  };
  return { injections, release };
}
