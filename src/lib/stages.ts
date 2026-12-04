import type { Role, StageKey } from './types';

/** Event phases the facilitator switches. */
export const EVENT_PHASES = ['setup', 'interview', 'closed'] as const;

export const phaseStep = (phase: string) => (phase === 'setup' ? 0 : phase === 'closed' ? 2 : 1);

export const STAGE_KEYS: StageKey[] = ['wawancara'];

/** The stages each role works in; shown as its own tab on phones. */
export const ROLE_TABS: Record<Role, StageKey[]> = {
  enumerator: ['wawancara'],
  facilitator: [],
  observer: [],
};
