// Bentuk respons API yang dipakai tampilan.
export type Role = 'pm_supervisor' | 'enumerator' | 'data_entry' | 'qc_officer' | 'facilitator' | 'observer';
export type StageKey = 'rencana' | 'wawancara' | 'input' | 'qc' | 'keputusan' | 'audit';
export type StageStatus = 'done' | 'running' | 'waiting' | 'locked';

export interface Me {
  id: string;
  eventId: string;
  teamId: string | null;
  role: Role;
  displayName: string;
}

export interface MeResponse {
  me: Me;
  event: { name: string; event_date: string; phase: string };
  /** Other accounts of the same person: another role or another team (keputusan 4 Nov). */
  alternates?: { id: string; role: Role; team: { code: string; name: string; survey?: string | null } }[];
}

export interface Member {
  id: string;
  displayName: string;
  partnerName: string | null;
  role: Role;
  isMe?: boolean;
}

export interface HomeResponse {
  event: { name: string; phase: string };
  team: { code: string; name: string; cluster: string; instrument: string | null; period: string | null };
  members: Member[];
  stages: { key: StageKey; status: StageStatus }[];
  activity: { at: string; actor: string | null; text: string }[];
}

export interface LookupResponse {
  team: { code: string; name: string; cluster: string; instrument: string | null };
  members: Member[];
}

export interface TeamListItem {
  code: string;
  name: string;
  cluster: string;
  instrument: string | null;
}

export const isStaffRole = (r: Role) => r === 'facilitator' || r === 'observer';
