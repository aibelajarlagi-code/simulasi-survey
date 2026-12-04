// Giliran peran dalam kelompok (triad atau berempat) dan pembagian persona bawaan.
// Dipakai server (penentu akhir), layar peserta, dan pratinjau impor agar hasilnya sama.

export const SESSIONS = [1, 2] as const;
export type Session = (typeof SESSIONS)[number];
export const MIN_GROUP = 3;
export const MAX_GROUP = 4;

export interface RoundRoles {
  enumerator: number;
  respondent: number;
  observers: number[];
}

/**
 * Seats (1-based) for one round. Seat r interviews the next seat; everyone else observes. A group plays as many
 * rounds as it has members, so everyone is enumerator once per session. Past that the group rests: null.
 */
export function roundRoles(size: number, round: number): RoundRoles | null {
  if (size < 2 || round < 1 || round > size) return null;
  const respondent = (round % size) + 1;
  const observers: number[] = [];
  for (let s = 1; s <= size; s++) if (s !== round && s !== respondent) observers.push(s);
  return { enumerator: round, respondent, observers };
}

export type RoleInRound = 'enumerator' | 'respondent' | 'observer' | 'rest';

export function roleOf(size: number, round: number, seat: number): RoleInRound {
  const r = roundRoles(size, round);
  if (!r) return 'rest';
  return r.enumerator === seat ? 'enumerator' : r.respondent === seat ? 'respondent' : 'observer';
}

/**
 * Fills missing persona keys for a group (members in seat order). Personas come in survey order (main ones first,
 * then reserves). In each session the members play different personas. In session 2 nobody interviews a persona
 * they already know: the respondent's session-2 persona is neither their own session-1 persona (which their
 * enumerator interviewed) nor the one their enumerator played in session 1. Unused personas come first.
 */
export function defaultPersonas(
  members: { persona1: string | null; persona2: string | null }[],
  order: string[],
): { persona1: string; persona2: string }[] {
  const out = members.map((m) => ({ persona1: m.persona1, persona2: m.persona2 }));
  const s1 = new Set(out.map((m) => m.persona1).filter((k): k is string => !!k));
  for (const m of out)
    if (!m.persona1) {
      m.persona1 = order.find((k) => !s1.has(k)) ?? order[0];
      s1.add(m.persona1);
    }
  const s2 = new Set(out.map((m) => m.persona2).filter((k): k is string => !!k));
  out.forEach((m, i) => {
    if (m.persona2) return;
    // The respondent in seat i is interviewed by the seat before it.
    const known = new Set([m.persona1, out[(i - 1 + out.length) % out.length].persona1]);
    m.persona2 =
      order.find((k) => !s2.has(k) && !s1.has(k) && !known.has(k)) ??
      order.find((k) => !s2.has(k) && !known.has(k)) ??
      order.find((k) => !known.has(k)) ??
      order.find((k) => !s2.has(k)) ??
      order[0];
    s2.add(m.persona2);
  });
  return out as { persona1: string; persona2: string }[];
}
