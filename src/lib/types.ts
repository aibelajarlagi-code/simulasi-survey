// Bentuk respons API yang dipakai tampilan.
import type { Answer, Question } from '../../shared/validation';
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
  /** Sesi 1 memakai kertas: input ke aplikasi baru terbuka setelah semua ronde Sesi 1 kelompok selesai. */
  paperOpen?: boolean;
}

export interface HomeResponse {
  event: { name: string; phase: string };
  team: { code: string; name: string; cluster: string; instrument: string | null; period: string | null };
  members: Member[];
  interviews: { open: boolean; inProgress: number; submitted: number; paperOpen?: boolean };
  myPersonas: { 1: string | null; 2: string | null } | null;
  round: RoundInfo | null;
  activity: { at: string; actor: string | null; text: string }[];
}

export interface Person {
  id: string;
  displayName: string;
  partnerName: string | null;
  joined: boolean;
  team: string;
  survey: string | null;
}

export interface PeopleResponse {
  event: { name: string; date: string } | null;
  people: Person[];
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
  members: string[];
}

export const isStaffRole = (r: Role) => r === 'facilitator' || r === 'observer';

/** Respondent guide (GET /guide): the persona this participant plays in the running session. */
export interface Challenge {
  kind: string;
  first: string;
  probe: string;
  then: string;
  trap?: string;
}

export interface GuideQuestion extends Question {
  text: string;
  answer: Answer | null;
  prior: number | null;
  note: string | null;
  challenge: Challenge | null;
}

export interface GuideResponse {
  session: 1 | 2;
  round: number;
  myRole: RoundRole | null;
  myRound: { round: number; enumerator: string } | null;
  persona: {
    key: string;
    name: string;
    profile: string | null;
    channel: string;
    difficulty: number;
    note: string | null;
  };
  instrument: { title: string; period: string; currentLabel: string };
  questions: GuideQuestion[];
}

/** Where the enumerator is in this participant's Sesi 2 interview (GET /guide/follow). */
export interface GuideFollow {
  session: 1 | 2;
  round: number;
  myRound: number | null;
  playingNow: boolean;
  interview: { id: string; status: string } | null;
  currentKey: string | null;
  atSummary: boolean;
}

/** Umpan balik (Tahap 5): one recorded answer next to the persona's key. */
export interface FeedbackQuestion extends Question {
  mine: Answer | null;
  expected: Answer | null;
  /** null: not scored (free text, or a question off the persona's path). */
  correct: boolean | null;
  mistake: string | null;
  note: string | null;
  challenge: Challenge | null;
}

export interface FeedbackSheet {
  observer: string;
  staff: boolean;
  scores: Record<string, 'ya' | 'tidak' | 'na'>;
  itemNotes: Record<string, string>;
  leading: number;
  neutral: number;
  notes: string;
}

export interface FeedbackInterview {
  id: string;
  session: 1 | 2;
  round: number;
  status: 'in_progress' | 'submitted';
  respondent: string | null;
  persona: { name: string; profile: string | null };
  correct: number;
  scored: number;
  questions: FeedbackQuestion[];
  observations: FeedbackSheet[];
}

export interface FeedbackResponse {
  /** Own official score; null when the participant has no row (never happens for a participant). */
  score: {
    scores: Record<'accuracy' | 'probing', number | null>;
    sessions: Record<1 | 2, Record<'accuracy' | 'probing', number | null>>;
    total: number | null;
  } | null;
  indicators: { id: string; text: string; group?: string }[];
  interviews: FeedbackInterview[];
}
