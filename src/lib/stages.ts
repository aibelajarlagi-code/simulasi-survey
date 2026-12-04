import type { Role, StageKey, StageStatus } from './types';

/** Event phases the facilitator switches (keputusan 5 Nov: stages open per team, not per phase). */
export const EVENT_PHASES = ['setup', 'interview', 'closed'] as const;

/** Older per-session phases count as running. */
export const phaseStep = (phase: string) => (phase === 'setup' ? 0 : phase === 'closed' ? 2 : 1);

export const STAGE_KEYS: StageKey[] = ['rencana', 'wawancara', 'input', 'qc', 'keputusan', 'audit'];

/** The stage each role works in most; shown as its own tab on phones. */
export const ROLE_TABS: Record<Role, StageKey[]> = {
  pm_supervisor: ['rencana', 'keputusan', 'audit'],
  enumerator: ['wawancara', 'audit'],
  data_entry: ['input', 'audit'],
  qc_officer: ['qc', 'audit'],
  facilitator: ['audit'],
  observer: [],
};

export const STATUS_TONE: Record<StageStatus, 'ok' | 'run' | 'wait'> = {
  done: 'ok',
  running: 'run',
  waiting: 'wait',
  locked: 'wait',
};
