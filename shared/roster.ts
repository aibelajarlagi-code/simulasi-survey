// Impor peserta dari CSV dan pembagian tim otomatis (SPEC 5.8 Setup).
// Dipakai server (penentu akhir) dan layar Setup (pratinjau) agar hasilnya sama.

export const TEAM_ROLES = ['pm_supervisor', 'enumerator', 'data_entry', 'qc_officer'] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

/** SPEC 5.8: 1 PM/supervisor + 2 enumerator + 1 data entry + 1 QC per team. */
export const TEAM_SHAPE: Record<TeamRole, number> = { pm_supervisor: 1, enumerator: 2, data_entry: 1, qc_officer: 1 };
/** A numbered team may take more enumerators than the shape (keputusan 4 Nov: SPE dan SK punya 4). */
export const MAX_ENUMERATORS = 4;

export interface RosterRow {
  line: number;
  name: string;
  partner: string;
  role: TeamRole;
  /** Team number from the CSV, if given. */
  team: number | null;
}

export interface RosterIssue {
  line?: number;
  code:
    'no_header' | 'missing_name' | 'bad_role' | 'bad_team' | 'duplicate' | 'empty' | 'too_many' | 'team_full' | 'short';
  params?: Record<string, string | number>;
}

/** Splits CSV text into rows; handles quotes, and comma, semicolon or tab separators. */
export function parseCsv(text: string): string[][] {
  // Excel adds a byte order mark (U+FEFF) at the start of UTF-8 files.
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const first = src.split(/\r?\n/, 1)[0] ?? '';
  const sep = [';', '\t', ','].reduce((best, s) => (first.split(s).length > first.split(best).length ? s : best), ',');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}

const ROLE_WORDS: [RegExp, TeamRole][] = [
  [/^(pm|supervisor|pm ?\/ ?supervisor|pm_supervisor|project manager|koordinator)$/, 'pm_supervisor'],
  [/^(enumerator|enum|pencacah|pewawancara)$/, 'enumerator'],
  [/^(data entry|data_entry|de|entri data|input data)$/, 'data_entry'],
  [/^(qc|qc officer|qc_officer|quality control|pemeriksa)$/, 'qc_officer'],
];

export function normalizeRole(raw: string): TeamRole | null {
  const s = raw.toLowerCase().replace(/\s+/g, ' ').trim();
  return ROLE_WORDS.find(([re]) => re.test(s))?.[1] ?? null;
}

const HEADERS: Record<string, string[]> = {
  name: ['nama', 'name', 'nama peserta'],
  partner: ['mitra', 'partner', 'instansi', 'perusahaan'],
  role: ['peran', 'role', 'jabatan'],
  team: ['tim', 'team', 'nomor tim'],
};

/** Reads the roster CSV (columns nama, mitra, peran, tim; tim may be empty). */
export function readRoster(text: string): { rows: RosterRow[]; issues: RosterIssue[] } {
  const table = parseCsv(text);
  const issues: RosterIssue[] = [];
  if (!table.length) return { rows: [], issues: [{ code: 'empty' }] };
  const header = table[0].map((h) => h.toLowerCase());
  const col = (k: string) => header.findIndex((h) => HEADERS[k].includes(h));
  const idx = { name: col('name'), partner: col('partner'), role: col('role'), team: col('team') };
  if (idx.name < 0 || idx.role < 0) return { rows: [], issues: [{ code: 'no_header' }] };
  const rows: RosterRow[] = [];
  const seen = new Set<string>();
  table.slice(1).forEach((r, i) => {
    const line = i + 2;
    const name = (r[idx.name] ?? '').slice(0, 60);
    if (!name) return issues.push({ line, code: 'missing_name' });
    const role = normalizeRole(r[idx.role] ?? '');
    if (!role) return issues.push({ line, code: 'bad_role', params: { value: r[idx.role] ?? '' } });
    const rawTeam = idx.team >= 0 ? (r[idx.team] ?? '').replace(/^tim\s*/i, '') : '';
    const team = rawTeam ? Number(rawTeam) : null;
    if (team != null && (!Number.isInteger(team) || team < 1 || team > 40))
      return issues.push({ line, code: 'bad_team', params: { value: r[idx.team] } });
    const partner = (idx.partner >= 0 ? (r[idx.partner] ?? '') : '').slice(0, 60);
    // The same person may hold another role or team (two accounts, switched in the app); not the same one twice.
    const key = `${name.toLowerCase()}|${partner.toLowerCase()}|${role}|${team ?? ''}`;
    if (seen.has(key)) return issues.push({ line, code: 'duplicate', params: { name } });
    seen.add(key);
    rows.push({ line, name, partner, role, team });
  });
  if (!rows.length && !issues.length) issues.push({ code: 'empty' });
  return { rows, issues };
}

/**
 * Places everyone in a team. Rows with a team number stay there; the rest fill open slots so that
 * each team gets the SPEC shape and as few colleagues from the same partner as possible.
 * Errors (`too_many`, `team_full`) block the import; `short` is a warning.
 */
export function assignTeams(rows: RosterRow[]): { teams: RosterRow[][]; issues: RosterIssue[] } {
  const issues: RosterIssue[] = [];
  // One team per supervisor without a team number, plus the numbered teams.
  const fixed = new Set(rows.map((r) => r.team).filter((t): t is number => t != null));
  const freeSups = rows.filter((r) => r.role === 'pm_supervisor' && r.team == null).length;
  const n = Math.max(fixed.size + freeSups, ...fixed, rows.length ? 1 : 0);
  const teams: RosterRow[][] = Array.from({ length: n }, () => []);
  const count = (t: RosterRow[], role: TeamRole) => t.filter((m) => m.role === role).length;

  for (const r of rows.filter((x) => x.team != null)) {
    const t = teams[r.team! - 1];
    if (count(t, r.role) >= (r.role === 'enumerator' ? MAX_ENUMERATORS : TEAM_SHAPE[r.role]))
      issues.push({ line: r.line, code: 'team_full', params: { team: r.team!, role: r.role } });
    else t.push(r);
  }

  // Largest partner groups first, so they are spread before the slots run out.
  const free = rows.filter((x) => x.team == null);
  const size = new Map<string, number>();
  for (const r of free) size.set(r.partner, (size.get(r.partner) ?? 0) + 1);
  for (const role of TEAM_ROLES) {
    const people = free
      .filter((r) => r.role === role)
      .sort(
        (a, b) => size.get(b.partner)! - size.get(a.partner)! || a.partner.localeCompare(b.partner) || a.line - b.line,
      );
    for (const r of people) {
      let best = -1;
      let bestCost: number[] = [];
      teams.forEach((t, i) => {
        if (count(t, role) >= TEAM_SHAPE[role]) return;
        const cost = [r.partner ? t.filter((m) => m.partner === r.partner).length : 0, t.length, i];
        if (best < 0 || lexLess(cost, bestCost)) {
          best = i;
          bestCost = cost;
        }
      });
      if (best < 0) issues.push({ line: r.line, code: 'too_many', params: { role } });
      else teams[best].push(r);
    }
  }

  balancePartners(teams);

  teams.forEach((t, i) => {
    for (const role of TEAM_ROLES)
      if (count(t, role) < TEAM_SHAPE[role])
        issues.push({ code: 'short', params: { team: i + 1, role, missing: TEAM_SHAPE[role] - count(t, role) } });
    t.sort((a, b) => TEAM_ROLES.indexOf(a.role) - TEAM_ROLES.indexOf(b.role) || a.line - b.line);
  });
  return { teams, issues };
}

/** Same-partner pairs in a team (a partner with k people adds k - 1). */
function duplicates(t: RosterRow[]): number {
  const c = new Map<string, number>();
  for (const m of t) if (m.partner) c.set(m.partner, (c.get(m.partner) ?? 0) + 1);
  return [...c.values()].reduce((a, k) => a + k - 1, 0);
}

/** Swaps one pair of same-role people between two teams if that lowers same-partner pairs. */
function swapOnce(teams: RosterRow[][], a: number, b: number): boolean {
  const before = duplicates(teams[a]) + duplicates(teams[b]);
  for (const x of teams[a])
    for (const y of teams[b]) {
      if (x.role !== y.role || x.team != null || y.team != null || x.partner === y.partner) continue;
      const ta = teams[a].map((m) => (m === x ? y : m));
      const tb = teams[b].map((m) => (m === y ? x : m));
      if (duplicates(ta) + duplicates(tb) < before) {
        teams[a] = ta;
        teams[b] = tb;
        return true;
      }
    }
  return false;
}

/** Swaps people of the same role between teams while that lowers same-partner pairs. Fixed rows stay. */
function balancePartners(teams: RosterRow[][]) {
  for (let pass = 0; pass < 10; pass++) {
    let improved = false;
    for (let a = 0; a < teams.length; a++)
      for (let b = a + 1; b < teams.length; b++) while (swapOnce(teams, a, b)) improved = true;
    if (!improved) return;
  }
}

function lexLess(a: number[], b: number[]): boolean {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

export const isBlocking = (i: RosterIssue) => i.code !== 'short';
