// Rencana Lapangan (SPEC 5.2): supervisor menyusun dan mengonfirmasi rencana; setiap peran menandai
// checklist pencegahannya sendiri; seluruh anggota tim dan staf dapat membaca.
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { viewedTeam } from '../lib/access';
import type { Role } from '../lib/session';
import { isRunning } from '../lib/stages';
import type { AppEnv, Phase } from '../lib/types';

const plan = new Hono<AppEnv>();

const ROLE_OF: Record<string, Role> = {
  Enumerator: 'enumerator',
  'Data entry': 'data_entry',
  'QC officer': 'qc_officer',
  Supervisor: 'pm_supervisor',
};

export type InterviewMode = 'app' | 'paper';

export interface PlanData {
  objective: string;
  area: string;
  /** persona key -> enumerator participant id */
  assignments: Record<string, string>;
  /** persona key -> 'paper' for respondents interviewed on paper (the rest use the app). */
  modes: Record<string, InterviewMode>;
  risks: string[];
  riskNotes: string;
}

interface ChecklistItem {
  id: string;
  role: Role;
  text: string;
}

interface InstrumentMeta {
  objective?: string;
  risks?: string[];
  checklist?: [string, string][];
  freq?: string;
  period?: string;
  respondent_type?: string;
}

async function load(c: Context<AppEnv>, teamId: string) {
  const db = c.env.DB;
  const [team, personas, members, row, checks] = await db.batch([
    db
      .prepare(
        `SELECT t.code, t.name, e.phase, e.settings, c.name AS cluster, i.id AS instrument_id, i.survey_key, i.title, i.meta
         FROM teams t JOIN events e ON e.id = t.event_id JOIN clusters c ON c.id = t.cluster_id
         LEFT JOIN instruments i ON i.id = t.instrument_id WHERE t.id = ?`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT p.key, p.name, p.profile, p.channel, p.difficulty FROM personas p
         JOIN teams t ON t.instrument_id = p.instrument_id
         WHERE t.id = ? AND COALESCE(json_extract(p.behavior, '$.reserve'), 0) = 0 ORDER BY p.key`,
      )
      .bind(teamId),
    db.prepare('SELECT id, display_name, role FROM participants WHERE team_id = ? ORDER BY id').bind(teamId),
    db
      .prepare(
        `SELECT f.data, f.updated_at, f.confirmed_at, p.display_name AS confirmed_by FROM field_plans f
         LEFT JOIN participants p ON p.id = f.confirmed_by WHERE f.team_id = ?`,
      )
      .bind(teamId),
    db
      .prepare(
        `SELECT k.item_id, k.checked_at, p.display_name FROM plan_checks k JOIN participants p ON p.id = k.checked_by
         WHERE k.team_id = ?`,
      )
      .bind(teamId),
  ]);
  const t = team.results[0] as {
    code: string;
    name: string;
    phase: Phase;
    settings: string;
    cluster: string;
    instrument_id: string | null;
    survey_key: string | null;
    title: string | null;
    meta: string | null;
  };
  const meta: InstrumentMeta = t.meta ? JSON.parse(t.meta) : {};
  const settings = JSON.parse(t.settings) as { checklist?: ChecklistItem[] };
  const checklist: ChecklistItem[] = [
    ...(settings.checklist ?? []),
    ...(meta.checklist ?? []).map(([role, text], i) => ({ id: `${t.survey_key}-${i + 1}`, role: ROLE_OF[role], text })),
  ].filter((it) => it.role);
  const p = row.results[0] as
    { data: string; updated_at: string; confirmed_at: string | null; confirmed_by: string | null } | undefined;
  const saved = p ? (JSON.parse(p.data) as Partial<PlanData>) : {};
  const data: PlanData = {
    objective: saved.objective ?? meta.objective ?? '',
    area: saved.area ?? '',
    assignments: saved.assignments ?? {},
    modes: saved.modes ?? {},
    risks: saved.risks ?? [],
    riskNotes: saved.riskNotes ?? '',
  };
  return {
    t,
    meta,
    checklist,
    data,
    saved: !!p,
    confirmedAt: p?.confirmed_at ?? null,
    confirmedBy: p?.confirmed_by ?? null,
    updatedAt: p?.updated_at ?? null,
    personas: personas.results as { key: string; name: string; profile: string; channel: string; difficulty: number }[],
    members: members.results as { id: string; display_name: string; role: Role }[],
    checks: new Map(
      (checks.results as { item_id: string; checked_at: string; display_name: string }[]).map((k) => [k.item_id, k]),
    ),
  };
}

/** Writes are allowed while the event runs (Rencana is the first stage of every team). */
function assertWritable(phase: Phase) {
  if (!isRunning(phase)) {
    throw new HTTPException(409, { message: 'Acara belum dimulai atau sudah ditutup fasilitator.' });
  }
}

function assertSupervisorOfTeam(c: Context<AppEnv>) {
  const me = c.get('me');
  if (me.role !== 'pm_supervisor') throw new HTTPException(403, { message: 'Hanya supervisor yang menyusun rencana.' });
  return me.teamId!;
}

plan.get('/plan', async (c) => {
  const me = c.get('me');
  const p = await load(c, await viewedTeam(c));
  const open = p.t.phase !== 'setup';
  return c.json({
    phase: p.t.phase,
    open,
    team: { code: p.t.code, name: p.t.name, cluster: p.t.cluster },
    instrument: {
      title: p.t.title,
      freq: p.meta.freq ?? null,
      period: p.meta.period ?? null,
      respondentType: p.meta.respondent_type ?? null,
    },
    riskOptions: p.meta.risks ?? [],
    personas: p.personas,
    enumerators: p.members
      .filter((m) => m.role === 'enumerator')
      .map((m) => ({ id: m.id, displayName: m.display_name })),
    plan: { ...p.data, saved: p.saved, updatedAt: p.updatedAt, confirmedAt: p.confirmedAt, confirmedBy: p.confirmedBy },
    checklist: p.checklist.map((it) => {
      const k = p.checks.get(it.id);
      return { ...it, checkedBy: k?.display_name ?? null, checkedAt: k?.checked_at ?? null };
    }),
    canEdit: me.role === 'pm_supervisor' && open && p.t.phase !== 'closed' && !p.confirmedAt,
  });
});

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

plan.put('/plan', async (c) => {
  const teamId = assertSupervisorOfTeam(c);
  const body = (await c.req.json().catch(() => ({}))) as Partial<Record<keyof PlanData, unknown>>;
  const p = await load(c, teamId);
  assertWritable(p.t.phase);
  if (p.confirmedAt) throw new HTTPException(409, { message: 'Rencana sudah dikonfirmasi dan tidak bisa diubah.' });

  const personaKeys = new Set(p.personas.map((x) => x.key));
  const enumeratorIds = new Set(p.members.filter((m) => m.role === 'enumerator').map((m) => m.id));
  const assignments: Record<string, string> = {};
  for (const [k, v] of Object.entries((body.assignments as Record<string, unknown>) ?? {})) {
    if (!v) continue;
    if (!personaKeys.has(k) || typeof v !== 'string' || !enumeratorIds.has(v)) {
      throw new HTTPException(400, { message: 'Pembagian tugas harus ke enumerator tim ini.' });
    }
    assignments[k] = v;
  }
  const modes: Record<string, InterviewMode> = {};
  for (const [k, v] of Object.entries((body.modes as Record<string, unknown>) ?? {})) {
    if (v !== 'paper') continue;
    if (!personaKeys.has(k)) throw new HTTPException(400, { message: 'Responden tidak dikenal.' });
    modes[k] = 'paper';
  }
  const options = new Set(p.meta.risks ?? []);
  const risks = Array.isArray(body.risks) ? [...new Set(body.risks)] : [];
  if (risks.some((r) => typeof r !== 'string' || !options.has(r))) {
    throw new HTTPException(400, { message: 'Pilihan risiko tidak dikenal.' });
  }
  const data: PlanData = {
    objective: str(body.objective, 1000),
    area: str(body.area, 200),
    assignments,
    modes,
    risks: risks as string[],
    riskNotes: str(body.riskNotes, 1000),
  };
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO field_plans (team_id, data, updated_at) VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT (team_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    ).bind(teamId, JSON.stringify(data)),
    c.env.DB.prepare('INSERT INTO activity (id, team_id, actor_id, text) VALUES (?, ?, ?, ?)').bind(
      crypto.randomUUID(),
      teamId,
      c.get('me').id,
      'menyimpan draf rencana lapangan',
    ),
  ]);
  return c.json({ plan: data });
});

plan.post('/plan/confirm', async (c) => {
  const teamId = assertSupervisorOfTeam(c);
  const p = await load(c, teamId);
  assertWritable(p.t.phase);
  if (p.confirmedAt) return c.json({ confirmedAt: p.confirmedAt });
  if (!p.saved) throw new HTTPException(400, { message: 'Simpan draf rencana terlebih dahulu.' });
  const missing = [];
  if (!p.data.objective) missing.push('tujuan survei');
  if (p.personas.some((x) => !p.data.assignments[x.key])) missing.push('enumerator untuk setiap responden');
  if (missing.length) throw new HTTPException(400, { message: `Lengkapi dulu: ${missing.join(' dan ')}.` });
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE field_plans SET confirmed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), confirmed_by = ? WHERE team_id = ?",
    ).bind(c.get('me').id, teamId),
    c.env.DB.prepare('INSERT INTO activity (id, team_id, actor_id, text) VALUES (?, ?, ?, ?)').bind(
      crypto.randomUUID(),
      teamId,
      c.get('me').id,
      'mengonfirmasi rencana lapangan',
    ),
  ]);
  return c.json({ confirmed: true });
});

/** Each role ticks only its own prevention items. */
plan.put('/plan/checks/:item', async (c) => {
  const me = c.get('me');
  if (!me.teamId) throw new HTTPException(403, { message: 'Checklist diisi oleh anggota tim.' });
  const { checked } = (await c.req.json().catch(() => ({}))) as { checked?: unknown };
  const p = await load(c, me.teamId);
  assertWritable(p.t.phase);
  const item = p.checklist.find((it) => it.id === c.req.param('item'));
  if (!item) throw new HTTPException(404, { message: 'Item checklist tidak ditemukan.' });
  if (item.role !== me.role) throw new HTTPException(403, { message: 'Item ini ditandai oleh peran lain.' });
  if (checked) {
    await c.env.DB.prepare(
      'INSERT INTO plan_checks (team_id, item_id, checked_by) VALUES (?, ?, ?) ON CONFLICT (team_id, item_id) DO NOTHING',
    )
      .bind(me.teamId, item.id, me.id)
      .run();
  } else {
    await c.env.DB.prepare('DELETE FROM plan_checks WHERE team_id = ? AND item_id = ?').bind(me.teamId, item.id).run();
  }
  return c.json({ id: item.id, checked: !!checked });
});

export default plan;
