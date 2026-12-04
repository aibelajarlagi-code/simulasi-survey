// Data panel fasilitator yang dipakai beberapa layar (panel, proyektor, kartu tim).
import { useQuery } from '@tanstack/react-query';
import type { RosterIssue } from '../../../shared/roster';
import { id } from '../../i18n/id';
import { api } from '../../lib/api';
import { POLL_MS } from '../../lib/session';
import type { StageKey, StageStatus } from '../../lib/types';

export interface SetupData {
  event: { name: string; eventDate: string; phase: string; joinCode: string; weights: Record<string, number> };
  clusters: { key: string; name: string; instruments: { key: string; title: string }[] }[];
  teams: {
    code: string;
    name: string;
    clusterKey: string;
    surveyKey: string;
    interviews: number;
    members: { name: string; partner: string | null; role: string; joined: boolean }[];
  }[];
}

export const useSetup = () =>
  useQuery({ queryKey: ['panelSetup'], queryFn: () => api<SetupData>('/facilitator/setup') });

export interface MonitorTeam {
  code: string;
  name: string;
  cluster: string;
  instrument: string | null;
  members: number;
  joined: number;
  stages: { key: StageKey; status: StageStatus }[];
  holders: Record<string, number>;
  records: number;
  openQueries: number;
  dispatches: number;
  decided: number;
  findingsSubmitted: boolean;
  revealed: boolean;
  auditOpen: boolean;
  lastActivity: string | null;
}

export const useMonitor = () =>
  useQuery({
    queryKey: ['panelMonitor'],
    queryFn: () => api<{ phase: string; teams: MonitorTeam[] }>('/facilitator/monitor'),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });

/** The stage a team is busy with: the last open stage that is not done, else the last done. */
export function currentStage(t: MonitorTeam): StageKey | null {
  const open = t.stages.filter((s) => s.status !== 'locked');
  return (open.find((s) => s.status === 'running') ?? open[open.length - 1])?.key ?? null;
}

export function issueText(i: RosterIssue): string {
  const t = id.panel.issues[i.code];
  const msg = typeof t === 'function' ? t({ ...i.params, role: id.roles[String(i.params?.role)] ?? '' }) : t;
  return i.line ? `${id.panel.line(i.line)}: ${msg}` : msg;
}
