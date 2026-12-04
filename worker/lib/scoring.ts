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
  teams: { id: string; code: string; name: string; survey: string }[];
  participants: { id: string; teamId: string; name: string; partner: string | null; role: string }[];
  /** One row per keyed question in a submitted interview. */
  answers: { teamId: string; enumeratorId: string; session: number; correct: boolean }[];
  /** Share (0-1) of applicable indicators marked Ya in one observation. */
  observations: { teamId: string; enumeratorId: string; session: number; avg: number }[];
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const ratio = (num: number, den: number) => (den ? num / den : null);
const known = (xs: (number | null | undefined)[]) => xs.filter((x): x is number => x != null);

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

export const SESSIONS = [1, 2] as const;
export type SessionScores = Record<(typeof SESSIONS)[number], Scores>;

export interface IndividualScore {
  id: string;
  name: string;
  partner: string | null;
  teamCode: string;
  team: string;
  survey: string;
  scores: Scores;
  /** Sesi 1 (paper) and Sesi 2 (app), to compare the two ways of recording. */
  sessions: SessionScores;
  total: number | null;
  detail: { answers: number; correct: number; observations: number };
}

/** Averages of the individuals in one institution or survey. For the final analysis only, not shown to teams. */
export interface GroupScore {
  name: string;
  people: number;
  scores: Scores;
  sessions: SessionScores;
  total: number | null;
}

export const AWARDS = [
  { key: 'most_accurate', component: 'accuracy' },
  { key: 'best_probing', component: 'probing' },
] as const satisfies readonly { key: string; component: Component }[];

export interface Award {
  key: string;
  component: Component;
  value: number | null;
  winners: { id: string; name: string; partner: string | null; team: string }[];
}

function scoresOf(f: ScoreFacts, enumeratorId: string, session?: number): Scores {
  const own = f.answers.filter((a) => a.enumeratorId === enumeratorId && (session == null || a.session === session));
  const obs = f.observations.filter(
    (o) => o.enumeratorId === enumeratorId && (session == null || o.session === session),
  );
  return {
    accuracy: ratio(own.filter((a) => a.correct).length, own.length),
    probing: avg(obs.map((o) => o.avg)),
  };
}

function rollup(name: string, members: IndividualScore[]): GroupScore {
  const mean = (pick: (m: IndividualScore) => number | null) => avg(known(members.map(pick)));
  const comp = (pick: (m: IndividualScore) => Scores): Scores => ({
    accuracy: mean((m) => pick(m).accuracy),
    probing: mean((m) => pick(m).probing),
  });
  return {
    name,
    people: members.length,
    scores: comp((m) => m.scores),
    sessions: { 1: comp((m) => m.sessions[1]), 2: comp((m) => m.sessions[2]) },
    total: mean((m) => m.total),
  };
}

function groupBy(items: IndividualScore[], key: (i: IndividualScore) => string | null): GroupScore[] {
  const names = [...new Set(items.map(key).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'id'));
  return names.map((n) =>
    rollup(
      n,
      items.filter((i) => key(i) === n),
    ),
  );
}

export function computeScores(f: ScoreFacts, weights: Weights) {
  const teamOf = new Map(f.teams.map((t, i) => [t.id, { ...t, order: i }]));
  const people = f.participants
    .filter((p) => p.role === 'enumerator' && teamOf.has(p.teamId))
    .sort((a, b) => teamOf.get(a.teamId)!.order - teamOf.get(b.teamId)!.order || a.id.localeCompare(b.id));

  const individuals: IndividualScore[] = people.map((p) => {
    const t = teamOf.get(p.teamId)!;
    const scores = scoresOf(f, p.id);
    const own = f.answers.filter((a) => a.enumeratorId === p.id);
    return {
      id: p.id,
      name: p.name,
      partner: p.partner,
      teamCode: t.code,
      team: t.name,
      survey: t.survey,
      scores,
      sessions: { 1: scoresOf(f, p.id, 1), 2: scoresOf(f, p.id, 2) },
      total: weightedTotal(scores, weights),
      detail: {
        answers: own.length,
        correct: own.filter((a) => a.correct).length,
        observations: f.observations.filter((o) => o.enumeratorId === p.id).length,
      },
    };
  });

  // Individual awards; ties share the award.
  const awards: Award[] = AWARDS.map((a) => {
    const vals = known(individuals.map((i) => i.scores[a.component]));
    const best = vals.length ? Math.max(...vals) : null;
    return {
      key: a.key,
      component: a.component,
      value: best,
      winners:
        best == null
          ? []
          : individuals
              .filter((i) => i.scores[a.component] === best)
              .map((i) => ({ id: i.id, name: i.name, partner: i.partner, team: i.team })),
    };
  });

  return {
    individuals,
    partners: groupBy(individuals, (i) => i.partner),
    surveys: groupBy(individuals, (i) => i.survey),
    awards,
  };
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
        `SELECT t.id, t.code, t.name, i.title AS survey, i.meta FROM teams t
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
        `SELECT i.id, i.team_id, i.enumerator_id, i.session, pe.instrument_id, pe.answer_key FROM interviews i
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
        `SELECT i.team_id, i.enumerator_id, i.session, o.indicator_scores FROM observations o
         JOIN interviews i ON i.id = o.interview_id JOIN teams t ON t.id = i.team_id
         WHERE ${scope} AND i.status != 'draft'`,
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
        session: iv.session as number,
        correct: isCorrect(q, k, values.get(qKey), period),
      });
    }
  }

  const facts: ScoreFacts = {
    teams: teamRows.map((t) => ({
      id: t.id as string,
      code: t.code as string,
      name: t.name as string,
      survey: (t.survey as string | null) ?? '',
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
      return a == null
        ? []
        : [
            {
              teamId: o.team_id as string,
              enumeratorId: o.enumerator_id as string,
              session: o.session as number,
              avg: a,
            },
          ];
    }),
  };
  const settings = JSON.parse((ev[0]?.settings as string) ?? '{}') as { scoring_weights?: Weights };
  return { facts, weights: settings.scoring_weights ?? {} };
}
