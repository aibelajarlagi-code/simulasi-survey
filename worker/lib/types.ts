import type { Role } from './session';

/** A persona's planned test for the enumerator on one question (scripts/apply-challenges.mjs). */
export interface Challenge {
  kind: string;
  /** What the respondent says first. */
  first: string;
  /** The probing that earns the right answer. */
  probe: string;
  /** What the respondent says after that probing. */
  then: string;
  /** How to react to a leading question, when it matters. */
  trap?: string;
}

export interface Bindings {
  DB: D1Database;
  SESSION_SECRET: string;
}

export interface Me {
  id: string;
  eventId: string;
  teamId: string | null;
  role: Role;
  displayName: string;
}

export type AppEnv = { Bindings: Bindings; Variables: { me: Me } };

export const PHASES = ['setup', 'session1', 'session2', 'feedback', 'closed'] as const;
export type Phase = (typeof PHASES)[number];

export const STAFF_ROLES: Role[] = ['facilitator', 'observer'];
