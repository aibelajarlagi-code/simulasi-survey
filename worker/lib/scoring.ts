// Penilaian (SPEC 7). Data dimuat sekali per permintaan lalu dihitung oleh fungsi murni di bawah,
// sehingga rumus bisa diuji tanpa database.
import { toQuestion, type QuestionRow } from '../../shared/instrument';
import { isChoice, isEmpty, normalize, type Answer, type Question } from '../../shared/validation';

export const COMPONENTS = ['accuracy', 'qc_catch', 'probing', 'decisions', 'audit', 'commitment'] as const;
export type Component = (typeof COMPONENTS)[number];
export type Scores = Record<Component, number | null>;
export type Weights = Partial<Record<Component, number>>;

/** SPEC 7: value within ±2%, same unit (after conversion to the base unit) and same period. */
export const TOLERANCE = 0.02;

/**
 * Ya counts 1 and Tidak 0; Tidak berlaku and empty marks are left out. Rows saved before 5 Nov hold a 1-4 number,
 * read as number / 4.
 */
export function observationShare(json: string): number | null {
  const vals: number[] = [];
  for (const raw of Object.values(JSON.parse(json) as Record<string, unknown>)) {
    if (typeof raw === 'number' && raw >= 1 && raw <= 4) vals.push(raw / 4);
    else if (raw && typeof raw === 'object') {
      const v = (raw as { v?: unknown }).v;
      if (v === 'ya') vals.push(1);
      else if (v === 'tidak') vals.push(0);
    }
  }
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

export function isCorrect(q: Question, key: Answer, a: Answer | undefined, currentPeriod: string): boolean {
  if (!a) return false;
  if (key.na) return !!a.na || isEmpty(q, a);
  if (a.na || isEmpty(q, a)) return false;
  if (isChoice(q)) return a.choice === key.choice;
  if (a.period && a.period !== (q.validation.period ?? currentPeriod) && a.period !== key.period) return false;
  const n = normalize(q, a);
  const k = normalize(q, key);
  if (n == null || k == null || Number.isNaN(n) || Number.isNaN(k)) return false;
  return Math.abs(n - k) <= Math.abs(k) * TOLERANCE + 1e-9;
}

/** Facts the formulas need, already reduced from the database rows. */
export interface ScoreFacts {
  teams: { id: string; code: string; name: string; cluster: string; revealed: boolean }[];
  participants: { id: string; teamId: string; name: string; partner: string | null; role: string }[];
  /** One row per keyed question in a submitted interview. */
  answers: { teamId: string; enumeratorId: string; correct: boolean }[];
  injections: Injection[];
  /** Share (0-1) of applicable indicators marked Ya in one observation (keputusan 5 Nov). */
  observations: { teamId: string; enumeratorId: string; avg: number }[];
  decisionRatings: { teamId: string; rating: number }[];
  findings: { teamId: string; recordId: string | null }[];
  commitments: { teamId: string; role: string; rating: number | null }[];
  /** One row per submitted interview, for the paper vs app comparison. */
  interviews?: InterviewFacts[];
}

export type InterviewMode = 'app' | 'paper';

export interface InterviewFacts {
  teamId: string;
  mode: InterviewMode;
  /** Keyed questions, and how many were right when first recorded and at the end. */
  keyed: number;
  correctEntry: number;
  correctFinal: number;
  records: number;
  /** Recorded blank or unreadable from the paper sheet. */
  blanks: number;
  /** Anomalies recorded without the respondent's reason. */
  unexplained: number;
  queries: number;
  /** Edits by data entry or QC, and corrections from query answers. */
  corrections: number;
  /** From the start of the interview until the data reached QC. */
  minutesToQc: number | null;
}

export interface ModeStats {
  mode: InterviewMode;
  interviews: number;
  accuracyEntry: number | null;
  accuracyFinal: number | null;
  blankRate: number | null;
  unexplained: number;
  queriesPerInterview: number | null;
  correctionsPerInterview: number | null;
  medianMinutesToQc: number | null;
}

/** Paper vs app (keputusan 4 Nov): the same measures for the interviews recorded each way. */
export function compareModes(rows: InterviewFacts[]): ModeStats[] {
  const sum = (xs: InterviewFacts[], k: keyof InterviewFacts) => xs.reduce((a, x) => a + (x[k] as number), 0);
  return (['app', 'paper'] as const).map((mode) => {
    const xs = rows.filter((r) => r.mode === mode);
    const minutes = xs.map((x) => x.minutesToQc).filter((m): m is number => m != null);
    return {
      mode,
      interviews: xs.length,
      accuracyEntry: ratio(sum(xs, 'correctEntry'), sum(xs, 'keyed')),
      accuracyFinal: ratio(sum(xs, 'correctFinal'), sum(xs, 'keyed')),
      blankRate: ratio(sum(xs, 'blanks'), sum(xs, 'records')),
      unexplained: sum(xs, 'unexplained'),
      queriesPerInterview: ratio(sum(xs, 'queries'), xs.length),
      correctionsPerInterview: ratio(sum(xs, 'corrections'), xs.length),
      medianMinutesToQc: minutes.length ? median(minutes) : null,
    };
  });
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export interface Injection {
  id: string;
  teamId: string;
  trigger: string;
  type: string;
  interviewId: string | null;
  questionKey: string | null;
  recordIds: string[];
  /** Flagged, queried, or corrected after it was injected and before QC passed the interview on. */
  caught: boolean;
  /** The team named one of its records in an audit finding. */
  found: boolean;
}

/** QC cannot catch what is injected after it hands over (SPEC 7: "sebelum diteruskan"). */
export const catchable = (i: Injection) => i.trigger !== 'qc_to_supervisor';

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const ratio = (num: number, den: number) => (den ? num / den : null);

export function auditQuality(injections: Injection[], findings: { recordId: string | null }[]) {
  const injected = new Set(injections.flatMap((i) => i.recordIds));
  const correct = findings.filter((f) => f.recordId && injected.has(f.recordId)).length;
  const precision = ratio(correct, findings.length);
  const recall = ratio(injections.filter((i) => i.found).length, injections.length);
  const f1 =
    precision != null && recall != null && precision + recall > 0
      ? (2 * precision * recall) / (precision + recall)
      : null;
  return { precision, recall, f1, correct };
}

export function weightedTotal(s: Partial<Scores>, weights: Weights): number | null {
  let sum = 0,
    w = 0;
  for (const k of COMPONENTS) {
    const v = s[k];
    if (v == null) continue;
    const wk = weights[k] ?? 1;
    sum += v * wk;
    w += wk;
  }
  return w ? sum / w : null;
}

export interface TeamScore {
  id: string;
  code: string;
  name: string;
  cluster: string;
  scores: Scores;
  total: number | null;
  detail: {
    answers: number;
    correct: number;
    injections: number;
    catchable: number;
    caught: number;
    findings: number;
    correctFindings: number;
    found: number;
    precision: number | null;
    recall: number | null;
  };
}

/**
 * Individual scores follow the role (SPEC 7 "per individu menurut peran"):
 * enumerator: accuracy and probing of own interviews; data entry and QC: team QC catch rate;
 * supervisor: inject decisions. Everyone also carries the team audit score and their role's commitment.
 */
export interface IndividualScore {
  id: string;
  name: string;
  partner: string | null;
  role: string;
  teamCode: string;
  scores: Partial<Scores>;
  total: number | null;
}

export const AWARDS = [
  { key: 'most_accurate', component: 'accuracy' },
  { key: 'best_qc_catch', component: 'qc_catch' },
  { key: 'best_probing', component: 'probing' },
  { key: 'best_problem_solver', component: 'decisions' },
] as const satisfies readonly { key: string; component: Component }[];

export function computeScores(f: ScoreFacts, weights: Weights) {
  const teams: TeamScore[] = f.teams.map((t) => {
    const answers = f.answers.filter((a) => a.teamId === t.id);
    const correct = answers.filter((a) => a.correct).length;
    const inj = f.injections.filter((i) => i.teamId === t.id);
    const canCatch = inj.filter(catchable);
    const caught = canCatch.filter((i) => i.caught).length;
    const findings = f.findings.filter((x) => x.teamId === t.id);
    const audit = auditQuality(inj, findings);
    const obs = avg(f.observations.filter((o) => o.teamId === t.id).map((o) => o.avg));
    const dec = avg(f.decisionRatings.filter((d) => d.teamId === t.id).map((d) => d.rating));
    const com = avg(f.commitments.filter((c) => c.teamId === t.id && c.rating != null).map((c) => c.rating as number));
    const scores: Scores = {
      accuracy: ratio(correct, answers.length),
      qc_catch: ratio(caught, canCatch.length),
      probing: obs,
      decisions: dec == null ? null : dec / 4,
      // Audit quality only counts once the answer key is out (SPEC 5.7).
      audit: t.revealed ? audit.f1 : null,
      commitment: com == null ? null : com / 4,
    };
    return {
      id: t.id,
      code: t.code,
      name: t.name,
      cluster: t.cluster,
      scores,
      total: weightedTotal(scores, weights),
      detail: {
        answers: answers.length,
        correct,
        injections: inj.length,
        catchable: canCatch.length,
        caught,
        findings: findings.length,
        correctFindings: audit.correct,
        found: inj.filter((i) => i.found).length,
        precision: audit.precision,
        recall: audit.recall,
      },
    };
  });
  const byId = new Map(teams.map((t) => [t.id, t]));
  const teamOrder = new Map(teams.map((t, i) => [t.id, i]));
  const people = [...f.participants].sort(
    (a, b) => teamOrder.get(a.teamId)! - teamOrder.get(b.teamId)! || a.id.localeCompare(b.id),
  );

  const individuals: IndividualScore[] = people.map((p) => {
    const team = byId.get(p.teamId)!;
    const s: Partial<Scores> = { audit: team.scores.audit };
    if (p.role === 'enumerator') {
      const own = f.answers.filter((a) => a.enumeratorId === p.id);
      s.accuracy = ratio(own.filter((a) => a.correct).length, own.length);
      const o = avg(f.observations.filter((x) => x.enumeratorId === p.id).map((x) => x.avg));
      s.probing = o;
    } else if (p.role === 'data_entry' || p.role === 'qc_officer') {
      s.qc_catch = team.scores.qc_catch;
    } else if (p.role === 'pm_supervisor') {
      s.decisions = team.scores.decisions;
    }
    const c = f.commitments.find((x) => x.teamId === p.teamId && x.role === p.role);
    s.commitment = c?.rating != null ? c.rating / 4 : null;
    return {
      id: p.id,
      name: p.name,
      partner: p.partner,
      role: p.role,
      teamCode: team.code,
      scores: s,
      total: weightedTotal(s, weights),
    };
  });

  // Partners are compared only for the BI report (SPEC 7).
  const partnerNames = [...new Set(individuals.map((i) => i.partner).filter((x): x is string => !!x))].sort();
  const partners = partnerNames.map((name) => {
    const members = individuals.filter((i) => i.partner === name);
    return {
      name,
      people: members.length,
      total: avg(members.map((m) => m.total).filter((x): x is number => x != null)),
    };
  });

  const awards = AWARDS.map((a) => {
    const vals = teams.map((t) => t.scores[a.component]).filter((v): v is number => v != null);
    const best = vals.length ? Math.max(...vals) : null;
    return {
      key: a.key,
      component: a.component,
      value: best,
      teams: best == null ? [] : teams.filter((t) => t.scores[a.component] === best).map((t) => t.code),
    };
  });

  return { teams, individuals, partners, awards };
}

// ---------- Loading ----------

interface Row {
  [k: string]: unknown;
}

/**
 * Loads everything the formulas need for an event, or for one team when `teamId` is given.
 * One batch of reads; the injections come back with `caught` and `found` worked out.
 */
export async function loadScoreFacts(db: D1Database, eventId: string, teamId: string | null = null) {
  const scope = 't.event_id = ? AND (? IS NULL OR t.id = ?)';
  const b = <T extends D1PreparedStatement>(s: T) => s.bind(eventId, teamId, teamId);
  const res = await db.batch([
    b(
      db.prepare(
        `SELECT t.id, t.code, t.name, t.revealed_at, c.name AS cluster, i.meta FROM teams t
         JOIN clusters c ON c.id = t.cluster_id LEFT JOIN instruments i ON i.id = t.instrument_id
         WHERE ${scope} ORDER BY CAST(SUBSTR(t.name, 5) AS INTEGER)`,
      ),
    ),
    b(
      db.prepare(
        `SELECT p.id, p.team_id, p.display_name, p.partner_name, p.role FROM participants p JOIN teams t ON t.id = p.team_id
         WHERE ${scope} ORDER BY p.id`,
      ),
    ),
    b(
      db.prepare(
        `SELECT i.id, i.team_id, i.enumerator_id, i.persona_id, i.mode, i.started_at, pe.instrument_id, pe.answer_key FROM interviews i
         JOIN teams t ON t.id = i.team_id JOIN personas pe ON pe.id = i.persona_id
         WHERE ${scope} AND i.status = 'submitted'`,
      ),
    ),
    b(
      db.prepare(
        `SELECT r.id, r.interview_id, q.key, v.value, e.value AS entry FROM records r JOIN interviews i ON i.id = r.interview_id
         JOIN teams t ON t.id = i.team_id JOIN questions q ON q.id = r.question_id
         JOIN record_versions v ON v.id = r.current_version_id
         JOIN record_versions e ON e.record_id = r.id AND e.version_no = 1
         WHERE ${scope} AND i.status = 'submitted'`,
      ),
    ),
    b(
      db.prepare(
        `SELECT q.* FROM questions q WHERE q.instrument_id IN
         (SELECT pe.instrument_id FROM interviews i JOIN teams t ON t.id = i.team_id JOIN personas pe ON pe.id = i.persona_id WHERE ${scope})`,
      ),
    ),
    b(
      db.prepare(
        `SELECT r.id, r.team_id, r.trigger, r.mutation, r.target, r.fired_record_id, r.fired_at FROM injection_rules r
         JOIN teams t ON t.id = r.team_id WHERE ${scope} AND r.status IN ('fired', 'revealed')`,
      ),
    ),
    // Catch evidence: QC flag, query, or correction, and data entry edits.
    db
      .prepare(
        `SELECT s.record_id, s.created_at FROM qc_slips s JOIN interviews i ON i.id = s.interview_id JOIN teams t ON t.id = i.team_id
         WHERE ${scope} AND s.record_id IS NOT NULL AND s.action IN ('flag', 'query', 'correction')
         UNION ALL
         SELECT v.record_id, v.created_at FROM record_versions v JOIN records r ON r.id = v.record_id
         JOIN interviews i ON i.id = r.interview_id JOIN teams t ON t.id = i.team_id
         WHERE ${scope} AND v.change_type IN ('edit', 'qc_correction')`,
      )
      .bind(eventId, teamId, teamId, eventId, teamId, teamId),
    b(
      db.prepare(
        `SELECT h.interview_id, h.created_at FROM handoffs h JOIN interviews i ON i.id = h.interview_id JOIN teams t ON t.id = i.team_id
         WHERE ${scope} AND h.trigger = 'qc_to_supervisor'`,
      ),
    ),
    b(
      db.prepare(
        `SELECT i.team_id, i.enumerator_id, o.indicator_scores FROM observations o JOIN interviews i ON i.id = o.interview_id
         JOIN teams t ON t.id = i.team_id WHERE ${scope}`,
      ),
    ),
    b(
      db.prepare(
        `SELECT d.team_id, d.rating FROM inject_dispatches d JOIN teams t ON t.id = d.team_id
         WHERE ${scope} AND d.rating IS NOT NULL`,
      ),
    ),
    b(
      db.prepare(`SELECT f.team_id, f.record_id FROM audit_findings f JOIN teams t ON t.id = f.team_id WHERE ${scope}`),
    ),
    b(
      db.prepare(
        `SELECT c.team_id, c.role, c.rating FROM commitments c JOIN teams t ON t.id = c.team_id WHERE ${scope}`,
      ),
    ),
    db.prepare('SELECT settings FROM events WHERE id = ?').bind(eventId),
    // Paper vs app: queries, corrections, and when the data reached QC, per interview.
    b(
      db.prepare(
        `SELECT r.interview_id, 'query' AS kind, q.created_at FROM queries q JOIN records r ON r.id = q.record_id
         JOIN interviews i ON i.id = r.interview_id JOIN teams t ON t.id = i.team_id WHERE ${scope}`,
      ),
    ),
    b(
      db.prepare(
        `SELECT r.interview_id FROM record_versions v JOIN records r ON r.id = v.record_id
         JOIN interviews i ON i.id = r.interview_id JOIN teams t ON t.id = i.team_id
         WHERE ${scope} AND v.change_type IN ('edit', 'qc_correction')`,
      ),
    ),
    b(
      db.prepare(
        `SELECT h.interview_id, h.created_at FROM handoffs h JOIN interviews i ON i.id = h.interview_id JOIN teams t ON t.id = i.team_id
         WHERE ${scope} AND h.trigger = 'data_entry_to_qc'`,
      ),
    ),
  ]);
  const [
    teamRows,
    people,
    ivs,
    recs,
    qrows,
    rules,
    catches,
    qcHandoffs,
    obs,
    ratings,
    findings,
    commits,
    ev,
    queryRows,
    editRows,
    toQc,
  ] = res.map((r) => r.results as Row[]);

  const periodOf = new Map<string, string>();
  for (const t of teamRows)
    periodOf.set(
      t.id as string,
      (JSON.parse((t.meta as string) ?? '{}') as { current_label?: string }).current_label ?? '',
    );

  const questions = new Map<string, Question>();
  for (const q of qrows) questions.set(`${q.instrument_id}:${q.key}`, toQuestion(q as unknown as QuestionRow));

  const recordsOf = new Map<string, Map<string, Answer>>();
  const entriesOf = new Map<string, Map<string, Answer>>();
  for (const r of recs) {
    const id = r.interview_id as string;
    if (!recordsOf.has(id)) recordsOf.set(id, new Map());
    if (!entriesOf.has(id)) entriesOf.set(id, new Map());
    recordsOf.get(id)!.set(r.key as string, JSON.parse(r.value as string) as Answer);
    entriesOf.get(id)!.set(r.key as string, JSON.parse(r.entry as string) as Answer);
  }
  const countBy = (rows: Row[]) => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.interview_id as string, (m.get(r.interview_id as string) ?? 0) + 1);
    return m;
  };
  const queryCount = countBy(queryRows);
  const editCount = countBy(editRows);
  const reachedQc = new Map(toQc.map((h) => [h.interview_id as string, h.created_at as string]));

  const answers: ScoreFacts['answers'] = [];
  const interviews: InterviewFacts[] = [];
  for (const iv of ivs) {
    const key = JSON.parse(iv.answer_key as string) as Record<string, Answer>;
    const values = recordsOf.get(iv.id as string) ?? new Map<string, Answer>();
    const entries = entriesOf.get(iv.id as string) ?? new Map<string, Answer>();
    const period = periodOf.get(iv.team_id as string) ?? '';
    let keyed = 0,
      correctEntry = 0,
      correctFinal = 0;
    for (const [qKey, k] of Object.entries(key)) {
      const q = questions.get(`${iv.instrument_id}:${qKey}`);
      if (!q || q.answerType === 'text') continue;
      const correct = isCorrect(q, k, values.get(qKey), period);
      answers.push({ teamId: iv.team_id as string, enumeratorId: iv.enumerator_id as string, correct });
      keyed++;
      if (correct) correctFinal++;
      if (isCorrect(q, k, entries.get(qKey), period)) correctEntry++;
    }
    const first = [...entries.values()];
    const at = reachedQc.get(iv.id as string);
    interviews.push({
      teamId: iv.team_id as string,
      mode: (iv.mode as InterviewMode) ?? 'app',
      keyed,
      correctEntry,
      correctFinal,
      records: first.length,
      blanks: first.filter((a) => a.blank).length,
      unexplained: first.filter((a) => a.confirmed_anomaly && !a.reason).length,
      queries: queryCount.get(iv.id as string) ?? 0,
      corrections: editCount.get(iv.id as string) ?? 0,
      minutesToQc: at && iv.started_at ? (Date.parse(at) - Date.parse(iv.started_at as string)) / 60_000 : null,
    });
  }

  const catchAt = new Map<string, string[]>();
  for (const c of catches) {
    const list = catchAt.get(c.record_id as string) ?? [];
    list.push(c.created_at as string);
    catchAt.set(c.record_id as string, list);
  }
  const passedOn = new Map(qcHandoffs.map((h) => [h.interview_id as string, h.created_at as string]));
  const foundRecords = new Set(findings.map((x) => x.record_id as string | null).filter(Boolean));

  const injections: Injection[] = rules.map((r) => {
    const target = JSON.parse(r.target as string) as {
      interview_id?: string;
      record_ids?: string[];
      question_key?: string;
    };
    const recordIds = target.record_ids?.length
      ? target.record_ids
      : r.fired_record_id
        ? [r.fired_record_id as string]
        : [];
    const firedAt = (r.fired_at as string) ?? '';
    const until = target.interview_id ? passedOn.get(target.interview_id) : undefined;
    const caught = recordIds.some((id) =>
      (catchAt.get(id) ?? []).some((at) => at >= firedAt && (!until || at <= until)),
    );
    return {
      id: r.id as string,
      teamId: r.team_id as string,
      trigger: r.trigger as string,
      type: (JSON.parse(r.mutation as string) as { type: string }).type,
      interviewId: target.interview_id ?? null,
      questionKey: target.question_key ?? null,
      recordIds,
      caught,
      found: recordIds.some((id) => foundRecords.has(id)),
    };
  });

  const facts: ScoreFacts = {
    teams: teamRows.map((t) => ({
      id: t.id as string,
      code: t.code as string,
      name: t.name as string,
      cluster: t.cluster as string,
      revealed: !!t.revealed_at,
    })),
    participants: people.map((p) => ({
      id: p.id as string,
      teamId: p.team_id as string,
      name: p.display_name as string,
      partner: (p.partner_name as string | null) ?? null,
      role: p.role as string,
    })),
    answers,
    injections,
    observations: obs.flatMap((o) => {
      const a = observationShare(o.indicator_scores as string);
      return a == null ? [] : [{ teamId: o.team_id as string, enumeratorId: o.enumerator_id as string, avg: a }];
    }),
    decisionRatings: ratings.map((d) => ({ teamId: d.team_id as string, rating: d.rating as number })),
    findings: findings.map((x) => ({ teamId: x.team_id as string, recordId: (x.record_id as string | null) ?? null })),
    commitments: commits.map((c) => ({
      teamId: c.team_id as string,
      role: c.role as string,
      rating: (c.rating as number | null) ?? null,
    })),
    interviews,
  };
  const settings = JSON.parse((ev[0]?.settings as string) ?? '{}') as { scoring_weights?: Weights };
  return { facts, weights: settings.scoring_weights ?? {} };
}
