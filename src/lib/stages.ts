import type { Role, StageKey } from './types';

/** Event phases the facilitator switches. */
export const EVENT_PHASES = ['setup', 'session1', 'session2', 'feedback', 'closed'] as const;

export const phaseStep = (phase: string) => Math.max(0, (EVENT_PHASES as readonly string[]).indexOf(phase));

export const isSessionPhase = (phase: string) => phase === 'session1' || phase === 'session2';

export const STAGE_KEYS: StageKey[] = ['wawancara'];

/** The stages each role works in; shown as its own tab on phones. */
export const ROLE_TABS: Record<Role, StageKey[]> = {
  enumerator: ['wawancara'],
  facilitator: [],
  observer: [],
};
