// Sesi, ronde, dan giliran peran sebuah kelompok, dibaca dari database.
import { roundRoles, type RoleInRound, roleOf } from '../../shared/rotation';
import type { Phase } from './types';

export interface GroupMember {
  id: string;
  name: string;
  partner: string | null;
  seat: number;
  personas: Record<1 | 2, { id: string; key: string; name: string } | null>;
}

export interface GroupState {
  phase: Phase;
  round: number;
  /** 1 or 2 while a simulation session runs, otherwise null. */
  session: 1 | 2 | null;
  /** The observer of the last round marked every round of this session finished. */
  sessionDone: boolean;
  members: GroupMember[];
}

/**
 * Session 1 is on paper: typing it into the app opens once all its rounds are finished (or the event has moved on
 * to session 2 or later). Session 2 is typed live, so it is always open.
 */
export const paperInputOpen = (g: GroupState) => g.phase !== 'session1' || g.sessionDone;

export const sessionOf = (phase: Phase): 1 | 2 | null => (phase === 'session1' ? 1 : phase === 'session2' ? 2 : null);

export async function loadGroup(db: D1Database, teamId: string): Promise<GroupState> {
  const [ev, people] = await db.batch([
    db
      .prepare('SELECT e.phase, t.round, t.session_done FROM teams t JOIN events e ON e.id = t.event_id WHERE t.id = ?')
      .bind(teamId),
    db
      .prepare(
        `SELECT u.id, u.display_name, u.partner_name, u.seat,
           p1.id AS p1_id, p1.key AS p1_key, p1.name AS p1_name, p2.id AS p2_id, p2.key AS p2_key, p2.name AS p2_name
         FROM participants u LEFT JOIN personas p1 ON p1.id = u.persona1_id LEFT JOIN personas p2 ON p2.id = u.persona2_id
         WHERE u.team_id = ? ORDER BY u.seat, u.id`,
      )
      .bind(teamId),
  ]);
  const e = ev.results[0] as { phase: Phase; round: number; session_done: number };
  type Row = Record<string, string | number | null>;
  const persona = (r: Row, n: 1 | 2) =>
    r[`p${n}_id`] ? { id: String(r[`p${n}_id`]), key: String(r[`p${n}_key`]), name: String(r[`p${n}_name`]) } : null;
  return {
    phase: e.phase,
    round: e.round,
    session: sessionOf(e.phase),
    sessionDone: !!e.session_done,
    members: (people.results as Row[]).map((r, i) => ({
      id: String(r.id),
      name: String(r.display_name),
      partner: r.partner_name == null ? null : String(r.partner_name),
      seat: Number(r.seat ?? i + 1),
      personas: { 1: persona(r, 1), 2: persona(r, 2) },
    })),
  };
}

export interface Slot {
  session: 1 | 2;
  round: number;
  enumerator: GroupMember;
  respondent: GroupMember;
  observers: GroupMember[];
}

/** One interview slot of the group, or null when the group rests in that round. */
export function slotOf(g: GroupState, session: 1 | 2, round: number): Slot | null {
  const r = roundRoles(g.members.length, round);
  if (!r) return null;
  const at = (seat: number) => g.members[seat - 1];
  return { session, round, enumerator: at(r.enumerator), respondent: at(r.respondent), observers: r.observers.map(at) };
}

/** Every slot of both sessions, in order. */
export function schedule(g: GroupState): Slot[] {
  const out: Slot[] = [];
  for (const session of [1, 2] as const)
    for (let round = 1; round <= g.members.length; round++) {
      const s = slotOf(g, session, round);
      if (s) out.push(s);
    }
  return out;
}

export function myRole(g: GroupState, participantId: string): RoleInRound | null {
  if (!g.session) return null;
  const i = g.members.findIndex((m) => m.id === participantId);
  return i < 0 ? null : roleOf(g.members.length, g.round, i + 1);
}

/** Rounds the facilitator can step through: the size of the largest group (at least 3). */
export async function maxRound(db: D1Database, eventId: string): Promise<number> {
  const r = await db
    .prepare(
      `SELECT MAX(n) AS n FROM (SELECT COUNT(*) AS n FROM participants WHERE event_id = ? AND team_id IS NOT NULL GROUP BY team_id)`,
    )
    .bind(eventId)
    .first<{ n: number | null }>();
  return Math.min(4, Math.max(3, r?.n ?? 3));
}

/**
 * The interview row of a slot, created as 'draft' when nobody has started it yet (e.g. the observer opens the form
 * before the enumerator starts). The enumerator's start turns a draft into 'in_progress'.
 */
export async function slotInterview(
  db: D1Database,
  teamId: string,
  slot: Slot,
): Promise<{ id: string; status: string }> {
  const find = () =>
    db
      .prepare('SELECT id, status FROM interviews WHERE team_id = ? AND session = ? AND round = ?')
      .bind(teamId, slot.session, slot.round)
      .first<{ id: string; status: string }>();
  const existing = await find();
  if (existing) return existing;
  const persona = slot.respondent.personas[slot.session];
  if (!persona) throw new Error('slot without persona');
  // ON CONFLICT: the enumerator (or another observer) may create it at the same moment.
  await db
    .prepare(
      `INSERT INTO interviews (id, team_id, enumerator_id, persona_id, session, round, respondent_id, channel, status)
       SELECT ?, ?, ?, ?, ?, ?, ?, channel, 'draft' FROM personas WHERE id = ?
       ON CONFLICT (team_id, session, round) DO NOTHING`,
    )
    .bind(
      crypto.randomUUID(),
      teamId,
      slot.enumerator.id,
      persona.id,
      slot.session,
      slot.round,
      slot.respondent.id,
      persona.id,
    )
    .run();
  return (await find())!;
}
