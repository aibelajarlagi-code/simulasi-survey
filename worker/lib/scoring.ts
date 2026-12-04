// Penilaian. Data dimuat sekali per permintaan lalu dihitung oleh fungsi murni di bawah,
// sehingga rumus bisa diuji tanpa database.
import { toQuestion, type QuestionRow } from '../../shared/instrument';
import { isChoice, isEmpty, normalize, type Answer, type Question } from '../../shared/validation';

export const COMPONENTS = ['accuracy', 'probing'] as const;
export type Component = (typeof COMPONENTS)[number];
export type Scores = Record<Component, number | null>;
export type Weights = Partial<Record<Component, number>>;

/** Value within ±2%, same unit (after conversion to the base unit) and same period. */
export const TOLERANCE = 0.02;

/** Ya counts 1 and Tidak 0; Tidak berlaku and empty marks are left out. A 1-4 number is read as number / 4. */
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
  if (q.answerType === 'multi_choice') {
    const want = [...new Set(key.choices ?? [])].sort((x, y) => x - y);
    const got = [...new Set(a.choices ?? [])].sort((x, y) => x - y);
    return want.length === got.length && want.every((v, i) => v === got[i]);
  }
  if (a.period && a.period !== (q.validation.period ?? currentPeriod) && a.period !== key.period) return false;
  const n = normalize(q, a);
  const k = normalize(q, key);
  if (n == null || k == null || Number.isNaN(n) || Number.isNaN(k)) return false;
  return Math.abs(n - k) <= Math.abs(k) * TOLERANCE + 1e-9;
}

/** Facts the formulas need, already reduced from the database rows. */
export interface ScoreFacts {
  teams: { id: string; code: string; name: string; cluster: string }[];
  participants: { id: string; teamId: string; name: string; partner: string | null; role: string }[];
  /** One row per keyed question in a submitted interview. */
  answers: { teamId: string; enumeratorId: string; correct: boolean }[];
  /** Share (0-1) of applicable indicators marked Ya in one observation. */
  observations: { teamId: string; enumeratorId: string; avg: number }[];
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const ratio = (num: number, den: number) => (den ? num / den : null);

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
  detail: { answers: number; correct: number };
}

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
  { key: 'best_probing', component: 'probing' },
] as const satisfies readonly { key: string; component: Component }[];

export function computeScores(f: ScoreFacts, weights: Weights) {
  const teams: TeamScore[] = f.teams.map((t) => {
    const answers = f.answers.filter((a) => a.teamId === t.id);
    const correct = answers.filter((a) => a.correct).length;
    const scores: Scores = {
      accuracy: ratio(correct, answers.length),
      probing: avg(f.observations.filter((o) => o.teamId === t.id).map((o) => o.avg)),
    };
    return {
      id: t.id,
      code: t.code,
      name: t.name,
      cluster: t.cluster,
      scores,
      total: weightedTotal(scores, weights),
      detail: { answers: answers.length, correct },
    };
  });
  const byId = new Map(teams.map((t) => [t.id, t]));
  const teamOrder = new Map(teams.map((t, i) => [t.id, i]));
  const people = [...f.participants].sort(
    (a, b) => teamOrder.get(a.teamId)! - teamOrder.get(b.teamId)! || a.id.localeCompare(b.id),
  );

  const individuals: IndividualScore[] = people.map((p) => {
    const own = f.answers.filter((a) => a.enumeratorId === p.id);
    const s: Partial<Scores> = {
      accuracy: ratio(own.filter((a) => a.correct).length, own.length),
      probing: avg(f.observations.filter((x) => x.enumeratorId === p.id).map((x) => x.avg)),
    };
    return {
      id: p.id,
      name: p.name,
      partner: p.partner,
      role: p.role,
      teamCode: byId.get(p.teamId)!.code,
      scores: s,
      total: weightedTotal(s, weights),
    };
  });

  // Partners (survey institutions) are compared for the final analysis only.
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

/** Loads everything the formulas need for an event, or for one team when `teamId` is given. One batch of reads. */
export async function loadScoreFacts(db: D1Database, eventId: string, teamId: string | null = null) {
  const scope = 't.event_id = ? AND (? IS NULL OR t.id = ?)';
  const b = <T extends D1PreparedStatement>(s: T) => s.bind(eventId, teamId, teamId);
  const res = await db.batch([
    b(
      db.prepare(
        `SELECT t.id, t.code, t.name, c.name AS cluster, i.meta FROM teams t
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
        `SELECT i.id, i.team_id, i.enumerator_id, pe.instrument_id, pe.answer_key FROM interviews i
         JOIN teams t ON t.id = i.team_id JOIN personas pe ON pe.id = i.persona_id
         WHERE ${scope} AND i.status = 'submitted'`,
      ),
    ),
    b(
      db.prepare(
        `SELECT r.interview_id, q.key, v.value FROM records r JOIN interviews i ON i.id = r.interview_id
         JOIN teams t ON t.id = i.team_id JOIN questions q ON q.id = r.question_id
         JOIN record_versions v ON v.id = r.current_version_id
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
        `SELECT i.team_id, i.enumerator_id, o.indicator_scores FROM observations o JOIN interviews i ON i.id = o.interview_id
         JOIN teams t ON t.id = i.team_id WHERE ${scope}`,
      ),
    ),
    db.prepare('SELECT settings FROM events WHERE id = ?').bind(eventId),
  ]);
  const [teamRows, people, ivs, recs, qrows, obs, ev] = res.map((r) => r.results as Row[]);

  const periodOf = new Map<string, string>();
  for (const t of teamRows)
    periodOf.set(
      t.id as string,
      (JSON.parse((t.meta as string) ?? '{}') as { current_label?: string }).current_label ?? '',
    );

  const questions = new Map<string, Question>();
  for (const q of qrows) questions.set(`${q.instrument_id}:${q.key}`, toQuestion(q as unknown as QuestionRow));

  const recordsOf = new Map<string, Map<string, Answer>>();
  for (const r of recs) {
    const id = r.interview_id as string;
    if (!recordsOf.has(id)) recordsOf.set(id, new Map());
    recordsOf.get(id)!.set(r.key as string, JSON.parse(r.value as string) as Answer);
  }

  const answers: ScoreFacts['answers'] = [];
  for (const iv of ivs) {
    const key = JSON.parse(iv.answer_key as string) as Record<string, Answer>;
    const values = recordsOf.get(iv.id as string) ?? new Map<string, Answer>();
    const period = periodOf.get(iv.team_id as string) ?? '';
    for (const [qKey, k] of Object.entries(key)) {
      const q = questions.get(`${iv.instrument_id}:${qKey}`);
      if (!q || q.answerType === 'text') continue;
      answers.push({
        teamId: iv.team_id as string,
        enumeratorId: iv.enumerator_id as string,
        correct: isCorrect(q, k, values.get(qKey), period),
      });
    }
  }

  const facts: ScoreFacts = {
    teams: teamRows.map((t) => ({
      id: t.id as string,
      code: t.code as string,
      name: t.name as string,
      cluster: t.cluster as string,
    })),
    participants: people.map((p) => ({
      id: p.id as string,
      teamId: p.team_id as string,
      name: p.display_name as string,
      partner: (p.partner_name as string | null) ?? null,
      role: p.role as string,
    })),
    answers,
    observations: obs.flatMap((o) => {
      const a = observationShare(o.indicator_scores as string);
      return a == null ? [] : [{ teamId: o.team_id as string, enumeratorId: o.enumerator_id as string, avg: a }];
    }),
  };
  const settings = JSON.parse((ev[0]?.settings as string) ?? '{}') as { scoring_weights?: Weights };
  return { facts, weights: settings.scoring_weights ?? {} };
}
