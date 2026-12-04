import type { Role } from './session';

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

export const PHASES = ['setup', 'preparation', 'interview', 'qc', 'audit', 'closed'] as const;
export type Phase = (typeof PHASES)[number];

export const STAFF_ROLES: Role[] = ['facilitator', 'observer'];
