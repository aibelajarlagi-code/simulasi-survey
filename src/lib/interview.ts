// Data wawancara dari API dan penerjemah kode masalah mesin validasi menjadi teks dan saran probing.
import { buildContext } from '../../shared/instrument';
import type { Answers, Context, Issue, Question } from '../../shared/validation';
import { id } from '../i18n/id';
import { fmtBase, pct, signedPct, unitLabel } from './format';

export interface InterviewQuestion extends Question {
  text: string;
  referencePeriod: string | null;
  probeHints: {
    neutral?: string[];
    avoid?: string[];
    note?: string | null;
    /** Second line of the change probes ("is it the same thing?"), worded for this question. */
    same?: string;
    /** Probes when the respondent does not sell / has no supply / does not know. */
    na?: string[];
    /** Probes when the number looks mistyped or out of range. */
    tenx?: string[];
  };
  pitfalls: string[];
  history: number[];
}

export interface InterviewResponse {
  interview: {
    id: string;
    status: string;
    channel: 'face_to_face' | 'phone' | 'online_self_fill';
    startedAt: string | null;
    submittedAt: string | null;
    enumerator: { id: string; name: string } | null;
    /** Paper: data entry types the sheet the enumerator handed over (keputusan 4 Nov). */
    mode: 'app' | 'paper';
    holder: string;
    paperHandedAt: string | null;
    canEdit: boolean;
    canHandPaper: boolean;
  };
  persona: { key: string; name: string; profile: string; difficulty: number };
  instrument: {
    title: string;
    /** Survey period, e.g. "November 2026" (shown at the top of the interview). */
    period?: string;
    currentPeriod: string;
    prevLabel: string;
    periods: string[];
    reasons: string[];
    pitfalls: string[];
    groups: { id: string; label: string }[];
    panel: boolean;
    reasonAnyChange: boolean;
    priceThreshold: number;
  };
  questions: InterviewQuestion[];
  peers: Record<string, number[]>;
  answers: Answers;
  draft: { flags: string[]; evidence: boolean; evidenceNote: string; index: number };
  qualityFlags: string[];
  photos: { id: string; questionKey: string }[];
}

export function contextFor(data: InterviewResponse): Context {
  return buildContext({
    questions: data.questions,
    meta: {
      current_label: data.instrument.currentPeriod,
      panel: data.instrument.panel,
      reason_any_change: data.instrument.reasonAnyChange,
      groups: data.instrument.groups,
    },
    priceThreshold: data.instrument.priceThreshold,
    history: Object.fromEntries(data.questions.map((q) => [q.key, q.history])),
    peers: data.peers,
  });
}

const num = (v: unknown) => Number(v);
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Human message for one issue. */
export function issueText(issue: Issue, q: InterviewQuestion, all: InterviewQuestion[], prevLabel: string): string {
  const p = issue.params ?? {};
  const f = (n: unknown) => fmtBase(q, num(n));
  const t = id.issues;
  switch (issue.code) {
    case 'month':
      return t.month;
    case 'month_wrong':
      return t.monthWrong(String(p.got), String(p.want));
    case 'no_na':
      return t.noNa;
    case 'na_prev':
      return t.na_prev(id.interview.prev(prevLabel), f(p.prev));
    case 'nan':
      return t.nan;
    case 'zero':
      return t.zero;
    case 'period':
      return t.period(String(p.got), String(p.want));
    case 'tenx':
      return t.tenx(String(p.dir), prevLabel, f(p.prev));
    case 'range':
      return t.range(f(p.min), f(p.max));
    case 'change_pp':
      return t.changePP(String(p.dir), String(p.pp).replace('.', ','), prevLabel, f(p.prev));
    case 'change':
    case 'tor':
    case 'sticky':
    case 'any': {
      let s = t.change(String(p.dir), pct(num(p.pct)), prevLabel, f(p.prev));
      if (p.vol != null) s += t.vol(pct(num(p.vol)));
      if (p.yoy != null) s += t.yoy(signedPct(num(p.yoy)));
      if (issue.code === 'tor') s += t.tor(pct(num(p.up)), pct(num(p.down)));
      if (issue.code === 'sticky') s += t.sticky;
      if (issue.code === 'any') s += t.any;
      return s;
    }
    case 'same':
      return t.same(prevLabel);
    case 'peer':
      return t.peer(p.pp ? `${String(p.dev).replace('.', ',')} poin` : pct(num(p.dev)), num(p.n), f(p.med));
    case 'peer_ok':
      return t.peerOk(f(p.med));
    case 'jump':
      return t.jump(q.options[num(p.from)], q.options[num(p.to)], prevLabel);
    case 'expect': {
      const exp = all.find((x) => x.key === p.expectedKey);
      return t.expect(id.interview.prev(prevLabel), exp?.options[num(p.expected)] ?? '', q.options[num(p.actual)]);
    }
    case 'sum':
      return t.sum(String(p.group), String(p.total).replace('.', ','));
    default:
      return '';
  }
}

/** Neutral follow-up questions suggested for an issue. */
export function issueProbes(
  issue: Issue,
  q: InterviewQuestion,
  all: InterviewQuestion[],
  prevLabel: string,
): readonly string[] {
  const p = issue.params ?? {};
  const pr = id.probes;
  const price = q.answerType === 'price';
  switch (issue.code) {
    case 'change':
    case 'tor':
    case 'any':
    case 'change_pp': {
      const base = (p.dir === 'up' ? pr.up : pr.down)(low(q.label), prevLabel, q.probeHints.same);
      return price && q.unitRule.std && issue.code !== 'any' ? [...base, pr.unit(unitLabel(q.unitRule.std))] : base;
    }
    case 'sticky':
      return [...pr.down(low(q.label), prevLabel, q.probeHints.same), ...pr.sticky];
    case 'tenx':
    case 'range':
      return q.probeHints.tenx ?? pr.tenx(price);
    case 'peer':
      return price ? pr.peerPrice : pr.peerOther;
    case 'jump':
      return pr.jump(prevLabel);
    case 'expect': {
      const exp = all.find((x) => x.key === p.expectedKey);
      return pr.expect(id.interview.prev(prevLabel), low(exp?.options[num(p.expected)] ?? ''));
    }
    case 'na_prev':
    case 'no_na':
      return q.probeHints.na ?? pr.na;
    case 'month':
    case 'month_wrong':
      return pr.month;
    case 'sum':
      return pr.sum;
    default:
      return [];
  }
}
