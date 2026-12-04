// Panel fasilitator (SPEC 5.8): setup, pantauan, injeksi, mode latihan, dan ekspor. Hanya peran facilitator.
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { assignTeams, isBlocking, readRoster } from '../../shared/roster';
import type { Answer } from '../../shared/validation';
import { requireRole } from '../lib/access';
import { csvResponse } from '../lib/csv';
import { resetStatements, rosterStatements } from '../lib/event';
import { addVersion } from '../lib/handoff';
import { ensureTeamRules, planInjections, type Mutation, type TeamTarget } from '../lib/injection';
import { COMPONENTS, computeScores, loadScoreFacts } from '../lib/scoring';
import { stageStatuses, type TeamProgress } from '../lib/stages';
import type { AppEnv, Phase } from '../lib/types';
import { instrumentFor, loadInterview } from './interviews';

const panel = new Hono<AppEnv>();
panel.use('*', requireRole('facilitator'));

const TEAM_ORDER = 'CAST(SUBSTR(t.name, 5) AS INTEGER)';

async function eventRow(db: D1Database, eventId: string) {
  return (await db
    .prepare('SELECT id, name, event_date, phase, join_code, settings FROM events WHERE id = ?')
    .bind(eventId)
    .first<{ id: string; name: string; event_date: string; phase: Phase; join_code: string; settings: string }>())!;
}

// ---------- Setup ----------

panel.get('/setup', async (c) => {
  const db = c.env.DB;
  const eventId = c.get('me').eventId;
  const [clusters, instruments, teams, people, ivs] = await db.batch([
    db.prepare('SELECT id, key, name FROM clusters WHERE event_id = ? ORDER BY id').bind(eventId),
    db
      .prepare(
        'SELECT i.survey_key, i.title, c.key AS cluster_key FROM instruments i JOIN clusters c ON c.id = i.cluster_id WHERE c.event_id = ? ORDER BY i.id',
      )
      .bind(eventId),
    db
      .prepare(
        `SELECT t.id, t.code, t.name, c.key AS cluster_key, i.survey_key FROM teams t JOIN clusters c ON c.id = t.cluster_id
         LEFT JOIN instruments i ON i.id = t.instrument_id WHERE t.event_id = ? ORDER BY ${TEAM_ORDER}`,
      )
      .bind(eventId),
    db
      .prepare(
        'SELECT team_id, display_name, partner_name, role, auth_uid IS NOT NULL AS joined FROM participants WHERE event_id = ? AND team_id IS NOT NULL ORDER BY id',
      )
      .bind(eventId),
    db
      .prepare(
        'SELECT i.team_id, COUNT(*) AS n FROM interviews i JOIN teams t ON t.id = i.team_id WHERE t.event_id = ? GROUP BY i.team_id',
      )
      .bind(eventId),
  ]);
  const ev = await eventRow(db, eventId);
  const ins = instruments.results as { survey_key: string; title: string; cluster_key: string }[];
  const members = people.results as {
    team_id: string;
    display_name: string;
    partner_name: string | null;
    role: string;
    joined: number;
  }[];
  const ivCount = new Map((ivs.results as { team_id: string; n: number }[]).map((r) => [r.team_id, r.n]));
  return c.json({
    event: {
      name: ev.name,
      eventDate: ev.event_date,
      phase: ev.phase,
      joinCode: ev.join_code,
      weights: (JSON.parse(ev.settings) as { scoring_weights?: Record<string, number> }).scoring_weights ?? {},
    },
    clusters: (clusters.results as { key: string; name: string }[]).map((cl) => ({
      key: cl.key,
      name: cl.name,
      instruments: ins.filter((i) => i.cluster_key === cl.key).map((i) => ({ key: i.survey_key, title: i.title })),
    })),
    teams: (teams.results as { id: string; code: string; name: string; cluster_key: string; survey_key: string }[]).map(
      (t) => ({
        code: t.code,
        name: t.name,
        clusterKey: t.cluster_key,
        surveyKey: t.survey_key,
        interviews: ivCount.get(t.id) ?? 0,
        members: members
          .filter((m) => m.team_id === t.id)
          .map((m) => ({ name: m.display_name, partner: m.partner_name, role: m.role, joined: !!m.joined })),
      }),
    ),
  });
});

panel.put('/event', async (c) => {
  const db = c.env.DB;
  const ev = await eventRow(db, c.get('me').eventId);
  const body = (await c.req.json().catch(() => ({}))) as { name?: unknown; eventDate?: unknown; weights?: unknown };
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ev.name;
  if (!name) throw new HTTPException(400, { message: 'Nama event wajib diisi.' });
  const date = typeof body.eventDate === 'string' ? body.eventDate : ev.event_date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HTTPException(400, { message: 'Tanggal tidak valid.' });
  const settings = JSON.parse(ev.settings) as Record<string, unknown>;
  if (body.weights !== undefined) {
    const w = body.weights as Record<string, unknown>;
    if (!w || typeof w !== 'object') throw new HTTPException(400, { message: 'Bobot tidak valid.' });
    const weights: Record<string, number> = {};
    for (const k of COMPONENTS) {
      const v = Number(w[k] ?? 1);
      if (!Number.isFinite(v) || v < 0 || v > 10) throw new HTTPException(400, { message: 'Bobot 0 sampai 10.' });
      weights[k] = v;
    }
    if (!Object.values(weights).some((v) => v > 0))
      throw new HTTPException(400, { message: 'Minimal satu bobot lebih dari 0.' });
    settings.scoring_weights = weights;
  }
  await db
    .prepare('UPDATE events SET name = ?, event_date = ?, settings = ? WHERE id = ?')
    .bind(name, date, JSON.stringify(settings), ev.id)
    .run();
  return c.json({ saved: true });
});

/** Imports the participant CSV and rebuilds the teams. Only in `setup`: it clears all team work. */
panel.post('/roster', async (c) => {
  const db = c.env.DB;
  const ev = await eventRow(db, c.get('me').eventId);
  if (ev.phase !== 'setup')
    throw new HTTPException(409, { message: 'Impor peserta hanya bisa pada fase setup. Kembalikan fase lebih dulu.' });
  const { csv } = (await c.req.json().catch(() => ({}))) as { csv?: unknown };
  if (typeof csv !== 'string' || csv.length > 100_000)
    throw new HTTPException(400, { message: 'Berkas CSV tidak valid.' });
  const read = readRoster(csv);
  const plan = assignTeams(read.rows);
  const issues = [...read.issues, ...plan.issues];
  if (issues.some(isBlocking) || !read.rows.length) return c.json({ error: 'Periksa kembali isi CSV.', issues }, 400);
  const [existing, clusters] = await db.batch([
    db.prepare('SELECT id, code, name FROM teams WHERE event_id = ?').bind(ev.id),
    db
      .prepare(
        'SELECT c.id, c.key, (SELECT i.id FROM instruments i WHERE i.cluster_id = c.id ORDER BY i.id LIMIT 1) AS instrumentId FROM clusters c WHERE c.event_id = ? ORDER BY c.id',
      )
      .bind(ev.id),
  ]);
  const { statements, codes } = rosterStatements(
    db,
    ev.id,
    plan.teams,
    existing.results as { id: string; code: string; name: string }[],
    clusters.results as { id: string; key: string; instrumentId: string | null }[],
  );
  await db.batch([...resetStatements(db, ev.id), ...statements]);
  return c.json({ teams: codes.length, participants: read.rows.length, issues });
});

/** Assigns a survey (and with it the cluster) to a team before it has started work. */
panel.put('/teams/:code', async (c) => {
  const db = c.env.DB;
  const eventId = c.get('me').eventId;
  const { surveyKey } = (await c.req.json().catch(() => ({}))) as { surveyKey?: unknown };
  const team = await db
    .prepare(
      'SELECT t.id, (SELECT COUNT(*) FROM interviews WHERE team_id = t.id) AS n FROM teams t WHERE t.code = ? AND t.event_id = ?',
    )
    .bind(c.req.param('code').toUpperCase(), eventId)
    .first<{ id: string; n: number }>();
  if (!team) throw new HTTPException(404, { message: 'Tim tidak ditemukan.' });
  if (team.n) throw new HTTPException(409, { message: 'Tim sudah mulai wawancara. Survei tidak bisa diganti.' });
  const ins = await db
    .prepare(
      'SELECT i.id, i.cluster_id FROM instruments i JOIN clusters c ON c.id = i.cluster_id WHERE i.survey_key = ? AND c.event_id = ?',
    )
    .bind(String(surveyKey ?? ''), eventId)
    .first<{ id: string; cluster_id: string }>();
  if (!ins) throw new HTTPException(400, { message: 'Survei tidak dikenal.' });
  await db.batch([
    db.prepare('UPDATE teams SET instrument_id = ?, cluster_id = ? WHERE id = ?').bind(ins.id, ins.cluster_id, team.id),
    // Rules were built for the old survey; they are rebuilt on the next prepare or handoff.
    db.prepare("DELETE FROM injection_rules WHERE team_id = ? AND status = 'scheduled'").bind(team.id),
    db.prepare('DELETE FROM field_plans WHERE team_id = ?').bind(team.id),
  ]);
  return c.json({ saved: true });
});

/** SPEC 5.8 "Mode latihan": clears all team work for a dress rehearsal. Needs the event code typed back. */
panel.post('/reset', async (c) => {
  const db = c.env.DB;
  const ev = await eventRow(db, c.get('me').eventId);
  const { confirm } = (await c.req.json().catch(() => ({}))) as { confirm?: unknown };
  if (String(confirm ?? '').toUpperCase() !== ev.join_code)
    throw new HTTPException(400, { message: 'Ketik kode event untuk mengonfirmasi.' });
  await db.batch(resetStatements(db, ev.id));
  return c.json({ reset: true });
});

// ---------- Pantauan ----------

panel.get('/monitor', async (c) => {
  const db = c.env.DB;
  const ev = await eventRow(db, c.get('me').eventId);
  const scope = (sql: string) => db.prepare(sql).bind(ev.id);
  const [teams, people, plans, holders, dispatch, commits, records, queries, last] = await db.batch([
    scope(
      `SELECT t.id, t.code, t.name, t.revealed_at, t.findings_submitted_at, t.audit_opened_at, c.name AS cluster,
         i.title AS instrument
       FROM teams t JOIN clusters c ON c.id = t.cluster_id LEFT JOIN instruments i ON i.id = t.instrument_id
       WHERE t.event_id = ? ORDER BY ${TEAM_ORDER}`,
    ),
    scope(
      'SELECT team_id, COUNT(*) AS n, COUNT(auth_uid) AS joined FROM participants WHERE event_id = ? AND team_id IS NOT NULL GROUP BY team_id',
    ),
    scope(
      'SELECT p.team_id FROM field_plans p JOIN teams t ON t.id = p.team_id WHERE t.event_id = ? AND p.confirmed_at IS NOT NULL',
    ),
    scope(
      'SELECT i.team_id, i.holder, COUNT(*) AS n FROM interviews i JOIN teams t ON t.id = i.team_id WHERE t.event_id = ? GROUP BY i.team_id, i.holder',
    ),
    scope(
      'SELECT d.team_id, COUNT(*) AS n, COUNT(d.decision_choice) AS decided FROM inject_dispatches d JOIN teams t ON t.id = d.team_id WHERE t.event_id = ? GROUP BY d.team_id',
    ),
    scope(
      'SELECT m.team_id, COUNT(*) AS n FROM commitments m JOIN teams t ON t.id = m.team_id WHERE t.event_id = ? GROUP BY m.team_id',
    ),
    scope(
      'SELECT i.team_id, COUNT(*) AS n FROM records r JOIN interviews i ON i.id = r.interview_id JOIN teams t ON t.id = i.team_id WHERE t.event_id = ? GROUP BY i.team_id',
    ),
    scope(
      `SELECT i.team_id, COUNT(*) AS n FROM queries q JOIN records r ON r.id = q.record_id JOIN interviews i ON i.id = r.interview_id
       JOIN teams t ON t.id = i.team_id WHERE t.event_id = ? AND q.status = 'open' GROUP BY i.team_id`,
    ),
    scope(
      'SELECT a.team_id, MAX(a.created_at) AS at FROM activity a JOIN teams t ON t.id = a.team_id WHERE t.event_id = ? GROUP BY a.team_id',
    ),
  ]);
  type Count = { team_id: string; n: number };
  const map = (r: D1Result) => new Map((r.results as Count[]).map((x) => [x.team_id, x.n]));
  const joined = new Map((people.results as (Count & { joined: number })[]).map((x) => [x.team_id, x]));
  const confirmed = new Set((plans.results as { team_id: string }[]).map((x) => x.team_id));
  const dispatches = new Map((dispatch.results as (Count & { decided: number })[]).map((x) => [x.team_id, x]));
  const commitCount = map(commits);
  const recordCount = map(records);
  const openQueries = map(queries);
  const lastAt = new Map((last.results as { team_id: string; at: string }[]).map((x) => [x.team_id, x.at]));
  const holdRows = holders.results as { team_id: string; holder: string; n: number }[];
  return c.json({
    phase: ev.phase,
    teams: (
      teams.results as {
        id: string;
        code: string;
        name: string;
        revealed_at: string | null;
        findings_submitted_at: string | null;
        audit_opened_at: string | null;
        cluster: string;
        instrument: string | null;
      }[]
    ).map((t) => {
      const held = Object.fromEntries(holdRows.filter((h) => h.team_id === t.id).map((h) => [h.holder, h.n]));
      const d = dispatches.get(t.id);
      const progress: TeamProgress = {
        planConfirmed: confirmed.has(t.id),
        holders: held,
        dispatches: d?.n ?? 0,
        decided: d?.decided ?? 0,
        revealed: !!t.revealed_at,
        commitments: commitCount.get(t.id) ?? 0,
      };
      return {
        code: t.code,
        name: t.name,
        cluster: t.cluster,
        instrument: t.instrument,
        members: joined.get(t.id)?.n ?? 0,
        joined: joined.get(t.id)?.joined ?? 0,
        stages: stageStatuses(
          {
            phase: ev.phase,
            planConfirmed: progress.planConfirmed,
            hasInterviews: Object.values(held).some((n) => n > 0),
            auditOpen: !!t.audit_opened_at,
          },
          progress,
        ),
        auditOpen: !!t.audit_opened_at,
        holders: held,
        records: recordCount.get(t.id) ?? 0,
        openQueries: openQueries.get(t.id) ?? 0,
        dispatches: progress.dispatches,
        decided: progress.decided,
        findingsSubmitted: !!t.findings_submitted_at,
        revealed: !!t.revealed_at,
        lastActivity: lastAt.get(t.id) ?? null,
      };
    }),
  });
});

// ---------- Injeksi ----------

interface RuleRow {
  id: string;
  team_id: string;
  trigger: string;
  mutation: string;
  target: string;
  status: string;
  fired_at: string | null;
}

panel.get('/injections', async (c) => {
  const db = c.env.DB;
  const eventId = c.get('me').eventId;
  const [teams, rules, labels] = await db.batch([
    db
      .prepare(
        `SELECT t.id, t.code, t.name, c.name AS cluster, i.survey_key, i.title AS instrument FROM teams t
         JOIN clusters c ON c.id = t.cluster_id LEFT JOIN instruments i ON i.id = t.instrument_id
         WHERE t.event_id = ? ORDER BY ${TEAM_ORDER}`,
      )
      .bind(eventId),
    db
      .prepare(
        'SELECT r.id, r.team_id, r.trigger, r.mutation, r.target, r.status, r.fired_at FROM injection_rules r JOIN teams t ON t.id = r.team_id WHERE t.event_id = ? ORDER BY r.id',
      )
      .bind(eventId),
    db
      .prepare(
        'SELECT q.instrument_id, q.key, q.label FROM questions q JOIN instruments i ON i.id = q.instrument_id JOIN clusters c ON c.id = i.cluster_id WHERE c.event_id = ?',
      )
      .bind(eventId),
  ]);
  const label = new Map(
    (labels.results as { instrument_id: string; key: string; label: string }[]).map((q) => [
      `${q.instrument_id}:${q.key}`,
      q.label,
    ]),
  );
  const all = rules.results as unknown as RuleRow[];
  const out = (
    teams.results as {
      id: string;
      code: string;
      name: string;
      cluster: string;
      survey_key: string;
      instrument: string;
    }[]
  ).map((t) => {
    const rs = all
      .filter((r) => r.team_id === t.id)
      .map((r) => {
        const target = JSON.parse(r.target) as TeamTarget;
        return {
          id: r.id,
          trigger: r.trigger,
          type: (JSON.parse(r.mutation) as Mutation).type,
          question: label.get(`ins_${t.survey_key}:${target.question_key}`) ?? target.question_key,
          n: target.n,
          status: r.status,
          firedAt: r.fired_at,
        };
      });
    return {
      code: t.code,
      name: t.name,
      cluster: t.cluster,
      surveyKey: t.survey_key,
      instrument: t.instrument,
      rules: rs,
      // Same signature = same number and kind of errors per handoff (SPEC 6 point 5).
      signature: rs
        .map((r) => `${r.trigger}:${r.type}`)
        .sort()
        .join('|'),
    };
  });
  // Balanced when teams on the same survey share a signature and every team has its rules.
  const bySurvey = new Map<string, Set<string>>();
  for (const t of out) bySurvey.set(t.surveyKey, (bySurvey.get(t.surveyKey) ?? new Set()).add(t.signature));
  const counts = new Set(out.map((t) => t.rules.length));
  return c.json({
    teams: out,
    balanced:
      out.every((t) => t.rules.length > 0) && counts.size === 1 && [...bySurvey.values()].every((s) => s.size === 1),
  });
});

/** Builds every team's rules from the templates now, so they can be checked before the session. */
panel.post('/injections/prepare', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id FROM teams WHERE event_id = ?')
    .bind(c.get('me').eventId)
    .all<{ id: string }>();
  for (const t of results) await ensureTeamRules(c.env.DB, t.id);
  return c.json({ prepared: results.length });
});

/**
 * Manual fire (SPEC 5.8): applies a scheduled rule now to the team's latest interview that has passed
 * the rule's handoff. The change is disguised as coming from that handoff, like an automatic one.
 */
panel.post('/rules/:id/fire', async (c) => {
  const db = c.env.DB;
  const rule = await db
    .prepare(
      'SELECT r.id, r.team_id, r.trigger, r.status FROM injection_rules r JOIN teams t ON t.id = r.team_id WHERE r.id = ? AND t.event_id = ?',
    )
    .bind(c.req.param('id'), c.get('me').eventId)
    .first<{ id: string; team_id: string; trigger: string; status: string }>();
  if (!rule) throw new HTTPException(404, { message: 'Aturan tidak ditemukan.' });
  if (rule.status !== 'scheduled') throw new HTTPException(409, { message: 'Aturan ini sudah terpicu.' });
  const h = await db
    .prepare(
      `SELECT h.interview_id, h.actor_id FROM handoffs h JOIN interviews i ON i.id = h.interview_id
       WHERE i.team_id = ? AND h.trigger = ? ORDER BY h.created_at DESC LIMIT 1`,
    )
    .bind(rule.team_id, rule.trigger)
    .first<{ interview_id: string; actor_id: string }>();
  if (!h)
    throw new HTTPException(409, { message: 'Belum ada wawancara tim ini yang melewati titik serah terima itu.' });
  const iv = await loadInterview(c, h.interview_id);
  const { qs } = await instrumentFor(c, iv);
  const { results } = await db
    .prepare(
      `SELECT r.id, q.key, v.value FROM records r JOIN questions q ON q.id = r.question_id
       JOIN record_versions v ON v.id = r.current_version_id WHERE r.interview_id = ?`,
    )
    .bind(iv.id)
    .all<{ id: string; key: string; value: string }>();
  const { injections, release } = await planInjections(db, {
    teamId: rule.team_id,
    interviewId: iv.id,
    trigger: rule.trigger as Parameters<typeof planInjections>[1]['trigger'],
    records: results.map((r) => ({ id: r.id, key: r.key, value: JSON.parse(r.value) as Answer })),
    questions: qs,
    onlyRuleId: rule.id,
  });
  if (!injections.size)
    throw new HTTPException(409, { message: 'Mutasi tidak bisa diterapkan pada jawaban wawancara terakhir.' });
  try {
    await db.batch(
      [...injections].flatMap(([recordId, inj]) =>
        addVersion(db, {
          recordId,
          value: inj.value,
          actorId: null,
          actorRole: 'system',
          changeType: 'injected',
          note: inj.note,
          isInjected: true,
          handoffActorId: h.actor_id,
        }),
      ),
    );
  } catch (err) {
    await release();
    throw err;
  }
  return c.json({ fired: true, records: injections.size });
});

// ---------- Cetak ----------

/**
 * Content for the paper backup (SPEC 9): persona cards with answer keys for the person playing the
 * respondent, blank note sheets per survey, and the prevention checklist. Facilitator only.
 */
panel.get('/print', async (c) => {
  const db = c.env.DB;
  const eventId = c.get('me').eventId;
  const [instruments, questions, personas, teams] = await db.batch([
    db
      .prepare(
        'SELECT i.id, i.survey_key, i.title, i.meta, c.name AS cluster FROM instruments i JOIN clusters c ON c.id = i.cluster_id WHERE c.event_id = ? ORDER BY c.id, i.id',
      )
      .bind(eventId),
    db
      .prepare(
        `SELECT q.instrument_id, q.key, q.label, q.text_verbatim, q.answer_type, q.unit_options, q.options, q.reference_period,
           q.probe_hints, q.prior_value, q.skip_logic FROM questions q JOIN instruments i ON i.id = q.instrument_id
           JOIN clusters c ON c.id = i.cluster_id WHERE c.event_id = ? ORDER BY q.instrument_id, q.ord`,
      )
      .bind(eventId),
    db
      .prepare(
        `SELECT p.instrument_id, p.key, p.name, p.profile, p.channel, p.difficulty, p.behavior, p.answer_key, p.clarifications
           FROM personas p JOIN clusters c ON c.id = p.cluster_id WHERE c.event_id = ? ORDER BY p.instrument_id, p.key`,
      )
      .bind(eventId),
    db.prepare(`SELECT t.name, t.instrument_id FROM teams t WHERE t.event_id = ? ORDER BY ${TEAM_ORDER}`).bind(eventId),
  ]);
  const ev = await eventRow(db, eventId);
  const settings = JSON.parse(ev.settings) as { checklist?: unknown[]; witness_indicators?: unknown[] };
  type Row = Record<string, string | number | null>;
  const qs = questions.results as Row[];
  const ps = personas.results as Row[];
  const ts = teams.results as Row[];
  return c.json({
    event: { name: ev.name, joinCode: ev.join_code },
    checklist: settings.checklist ?? [],
    witness: settings.witness_indicators ?? [],
    surveys: (instruments.results as Row[]).map((i) => {
      const meta = JSON.parse(i.meta as string) as { current_label?: string; prev_label?: string; period?: string };
      const own = qs.filter((q) => q.instrument_id === i.id);
      return {
        key: i.survey_key,
        title: i.title,
        cluster: i.cluster,
        period: meta.current_label ?? '',
        prevLabel: meta.prev_label ?? '',
        teams: ts.filter((t) => t.instrument_id === i.id).map((t) => t.name),
        questions: own.map((q) => ({
          key: q.key,
          label: q.label,
          text: q.text_verbatim,
          answerType: q.answer_type,
          unitOptions: JSON.parse(q.unit_options as string),
          options: JSON.parse(q.options as string),
          referencePeriod: q.reference_period,
          probeHints: JSON.parse(q.probe_hints as string),
          showIf: q.skip_logic ? JSON.parse(q.skip_logic as string) : null,
        })),
        personas: ps
          .filter((p) => p.instrument_id === i.id)
          .map((p) => {
            const prior: Record<string, number | null> = {};
            for (const q of own) {
              const h = (JSON.parse(q.prior_value as string) as Record<string, number[]>)[p.key as string] ?? [];
              prior[q.key as string] = h.length ? h[h.length - 1] : null;
            }
            return {
              key: p.key,
              name: p.name,
              profile: p.profile,
              channel: p.channel,
              difficulty: p.difficulty,
              reserve: !!(JSON.parse(p.behavior as string) as { reserve?: boolean }).reserve,
              answerKey: JSON.parse(p.answer_key as string),
              clarifications: JSON.parse(p.clarifications as string),
              prior,
            };
          }),
      };
    }),
  });
});

// ---------- Ekspor ----------

const pct = (v: number | null | undefined) => (v == null ? '' : Math.round(v * 1000) / 10);

panel.get('/scores.csv', async (c) => {
  const { facts, weights } = await loadScoreFacts(c.env.DB, c.get('me').eventId);
  const s = computeScores(facts, weights);
  const kind = c.req.query('kind') ?? 'teams';
  if (kind === 'individuals')
    return csvResponse(
      'skor-individu.csv',
      ['tim', 'nama', 'mitra', 'peran', ...COMPONENTS, 'total'],
      s.individuals.map((p) => [
        facts.teams.find((t) => t.code === p.teamCode)?.name ?? p.teamCode,
        p.name,
        p.partner,
        p.role,
        ...COMPONENTS.map((k) => (k in p.scores ? pct(p.scores[k]) : '')),
        pct(p.total),
      ]),
    );
  if (kind === 'partners')
    return csvResponse(
      'skor-mitra.csv',
      ['mitra', 'jumlah_orang', 'total'],
      s.partners.map((p) => [p.name, p.people, pct(p.total)]),
    );
  return csvResponse(
    'skor-tim.csv',
    [
      'tim',
      'kode',
      'klaster',
      ...COMPONENTS,
      'total',
      'jawaban_benar',
      'jawaban',
      'injeksi_tertangkap',
      'injeksi_bisa_ditangkap',
    ],
    s.teams.map((t) => [
      t.name,
      t.code,
      t.cluster,
      ...COMPONENTS.map((k) => pct(t.scores[k])),
      pct(t.total),
      t.detail.correct,
      t.detail.answers,
      t.detail.caught,
      t.detail.catchable,
    ]),
  );
});

/** SPEC 9: the whole event's data as CSV, one row per record version. Raw values stay as JSON. */
/**
 * Rangkuman observasi per enumerator untuk debriefing (permintaan 6 Nov). Menggabungkan lembar observasi dari
 * semua observer dan fasilitator. Satu orang dengan dua akun (mitra multi-survei) dirangkum sebagai satu orang.
 */
panel.get('/observations/summary', async (c) => {
  const db = c.env.DB;
  const ev = await eventRow(db, c.get('me').eventId);
  const indicators =
    (JSON.parse(ev.settings) as { witness_indicators?: { id: string; text: string; group?: string }[] })
      .witness_indicators ?? [];
  const { results } = await db
    .prepare(
      `SELECT o.interview_id, o.indicator_scores, o.notes, o.created_at, ob.display_name AS observer,
         e.display_name AS name, e.partner_name AS partner, t.name AS team, p.name AS persona, i.channel
       FROM observations o
       JOIN interviews i ON i.id = o.interview_id
       JOIN teams t ON t.id = i.team_id
       JOIN personas p ON p.id = i.persona_id
       JOIN participants e ON e.id = i.enumerator_id
       JOIN participants ob ON ob.id = o.observer_id
       WHERE t.event_id = ? ORDER BY e.display_name, o.created_at`,
    )
    .bind(ev.id)
    .all<{
      interview_id: string;
      indicator_scores: string;
      notes: string | null;
      observer: string;
      name: string;
      partner: string | null;
      team: string;
      persona: string;
      channel: string;
    }>();
  type Item = {
    ya: number;
    tidak: number;
    na: number;
    notes: { text: string; persona: string; observer: string; mark: string }[];
  };
  const people = new Map<
    string,
    {
      name: string;
      partner: string | null;
      teams: Set<string>;
      interviews: Set<string>;
      observers: Set<string>;
      items: Record<string, Item>;
      notes: { text: string; persona: string; observer: string }[];
    }
  >();
  for (const r of results) {
    const key = `${r.name.toLowerCase()}|${(r.partner ?? '').toLowerCase()}`;
    let p = people.get(key);
    if (!p) {
      p = {
        name: r.name,
        partner: r.partner,
        teams: new Set(),
        interviews: new Set(),
        observers: new Set(),
        items: {},
        notes: [],
      };
      people.set(key, p);
    }
    p.teams.add(r.team);
    p.interviews.add(r.interview_id);
    p.observers.add(r.observer);
    if (r.notes?.trim()) p.notes.push({ text: r.notes.trim(), persona: r.persona, observer: r.observer });
    for (const [k, raw] of Object.entries(JSON.parse(r.indicator_scores) as Record<string, unknown>)) {
      const it = (p.items[k] ??= { ya: 0, tidak: 0, na: 0, notes: [] });
      let mark: string | null = null;
      let note = '';
      if (typeof raw === 'number') mark = raw >= 3 ? 'ya' : 'tidak';
      else if (raw && typeof raw === 'object') {
        const o = raw as { v?: unknown; note?: unknown };
        if (o.v === 'ya' || o.v === 'tidak' || o.v === 'na') mark = o.v;
        if (typeof o.note === 'string') note = o.note.trim();
      }
      if (mark === 'ya') it.ya++;
      else if (mark === 'tidak') it.tidak++;
      else if (mark === 'na') it.na++;
      if (note) it.notes.push({ text: note, persona: r.persona, observer: r.observer, mark: mark ?? '' });
    }
  }
  return c.json({
    indicators,
    people: [...people.values()].map((p) => {
      let ya = 0;
      let tidak = 0;
      for (const it of Object.values(p.items)) {
        ya += it.ya;
        tidak += it.tidak;
      }
      return {
        name: p.name,
        partner: p.partner,
        teams: [...p.teams].sort((a, b) => Number(a.replace(/D/g, '')) - Number(b.replace(/D/g, ''))),
        interviews: p.interviews.size,
        observers: [...p.observers],
        share: ya + tidak ? ya / (ya + tidak) : null,
        items: p.items,
        notes: p.notes,
      };
    }),
  });
});

panel.get('/export.csv', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT t.name AS team, t.code, i.id AS interview_id, i.mode, p.name AS persona, e.display_name AS enumerator, q.label,
       v.version_no, v.change_type, v.actor_role, a.display_name AS actor, v.value, v.is_injected, v.note, v.created_at
     FROM record_versions v JOIN records r ON r.id = v.record_id JOIN interviews i ON i.id = r.interview_id
     JOIN teams t ON t.id = i.team_id JOIN personas p ON p.id = i.persona_id JOIN questions q ON q.id = r.question_id
     LEFT JOIN participants e ON e.id = i.enumerator_id LEFT JOIN participants a ON a.id = v.actor_id
     WHERE t.event_id = ? ORDER BY ${TEAM_ORDER}, i.id, q.ord, v.version_no`,
  )
    .bind(c.get('me').eventId)
    .all<Record<string, string | number | null>>();
  return csvResponse(
    'data-event.csv',
    [
      'tim',
      'kode_tim',
      'wawancara',
      'mode',
      'responden',
      'enumerator',
      'pertanyaan',
      'versi',
      'jenis_perubahan',
      'peran',
      'oleh',
      'nilai',
      'disuntikkan',
      'catatan',
      'waktu',
    ],
    results.map((r) => [
      r.team,
      r.code,
      r.interview_id,
      r.mode === 'paper' ? 'kertas' : 'aplikasi',
      r.persona,
      r.enumerator,
      r.label,
      r.version_no,
      r.change_type,
      r.actor_role,
      r.actor,
      r.value,
      r.is_injected,
      r.note,
      r.created_at,
    ]),
  );
});

export default panel;
