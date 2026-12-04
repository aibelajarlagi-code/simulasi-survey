// Bentuk respons API yang dipakai tampilan.
export type Role = 'enumerator' | 'facilitator' | 'observer';
export type StageKey = 'wawancara';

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
}

export interface Member {
  id: string;
  displayName: string;
  partnerName: string | null;
  role: Role;
  seat?: number;
  isMe?: boolean;
}

export type RoundRole = 'enumerator' | 'respondent' | 'observer' | 'rest';

export interface RoundInfo {
  session: 1 | 2;
  round: number;
  rounds: number;
  myRole: RoundRole | null;
  enumerator: { id: string; name: string } | null;
  respondent: { id: string; name: string; persona: string | null } | null;
  observers: { id: string; name: string }[];
  interview: { id: string; status: string } | null;
}

export interface HomeResponse {
  event: { name: string; phase: string };
  team: { code: string; name: string; cluster: string; instrument: string | null; period: string | null };
  members: Member[];
  interviews: { open: boolean; inProgress: number; submitted: number };
  myPersonas: { 1: string | null; 2: string | null } | null;
  round: RoundInfo | null;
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
