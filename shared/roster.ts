// Impor peserta dari CSV dan pembagian tim otomatis (Panel > Setup).
// Dipakai server (penentu akhir) dan layar Setup (pratinjau) agar hasilnya sama.
// Semua peserta adalah enumerator; satu tim berisi tiga orang (triad).

/** People per team: a triad of enumerator, respondent, and observer who swap roles each round. */
export const TEAM_SIZE = 3;

export interface RosterRow {
  line: number;
  name: string;
  partner: string;
  /** Team number from the CSV, if given. */
  team: number | null;
}

export interface RosterIssue {
  line?: number;
  code: 'no_header' | 'missing_name' | 'bad_team' | 'duplicate' | 'empty' | 'team_full' | 'short';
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

const HEADERS: Record<string, string[]> = {
  name: ['nama', 'name', 'nama peserta'],
  partner: ['mitra', 'partner', 'instansi', 'perusahaan', 'lembaga'],
  team: ['tim', 'team', 'nomor tim'],
};

/** Reads the roster CSV (columns nama, mitra/lembaga, tim; tim may be empty). Other columns are ignored. */
export function readRoster(text: string): { rows: RosterRow[]; issues: RosterIssue[] } {
  const table = parseCsv(text);
  const issues: RosterIssue[] = [];
  if (!table.length) return { rows: [], issues: [{ code: 'empty' }] };
  const header = table[0].map((h) => h.toLowerCase());
  const col = (k: string) => header.findIndex((h) => HEADERS[k].includes(h));
  const idx = { name: col('name'), partner: col('partner'), team: col('team') };
  if (idx.name < 0) return { rows: [], issues: [{ code: 'no_header' }] };
  const rows: RosterRow[] = [];
  const seen = new Set<string>();
  table.slice(1).forEach((r, i) => {
    const line = i + 2;
    const name = (r[idx.name] ?? '').slice(0, 60);
    if (!name) return issues.push({ line, code: 'missing_name' });
    const rawTeam = idx.team >= 0 ? (r[idx.team] ?? '').replace(/^tim\s*/i, '') : '';
    const team = rawTeam ? Number(rawTeam) : null;
    if (team != null && (!Number.isInteger(team) || team < 1 || team > 99))
      return issues.push({ line, code: 'bad_team', params: { value: r[idx.team] } });
    const partner = (idx.partner >= 0 ? (r[idx.partner] ?? '') : '').slice(0, 60);
    const key = `${name.toLowerCase()}|${partner.toLowerCase()}`;
    if (seen.has(key)) return issues.push({ line, code: 'duplicate', params: { name } });
    seen.add(key);
    rows.push({ line, name, partner, team });
  });
  if (!rows.length && !issues.length) issues.push({ code: 'empty' });
  return { rows, issues };
}

/**
 * Places everyone in a team of TEAM_SIZE. Rows with a team number stay there; the rest fill open slots with
 * as few colleagues from the same partner as possible. `team_full` blocks the import; `short` is a warning.
 */
export function assignTeams(rows: RosterRow[]): { teams: RosterRow[][]; issues: RosterIssue[] } {
  const issues: RosterIssue[] = [];
  const fixed = rows.map((r) => r.team).filter((t): t is number => t != null);
  const n = Math.max(Math.ceil(rows.length / TEAM_SIZE), ...fixed, rows.length ? 1 : 0);
  const teams: RosterRow[][] = Array.from({ length: n }, () => []);

  for (const r of rows.filter((x) => x.team != null)) {
    const t = teams[r.team! - 1];
    if (t.length >= TEAM_SIZE) issues.push({ line: r.line, code: 'team_full', params: { team: r.team! } });
    else t.push(r);
  }

  // Largest partner groups first, so they are spread before the slots run out.
  const free = rows.filter((x) => x.team == null);
  const size = new Map<string, number>();
  for (const r of free) size.set(r.partner, (size.get(r.partner) ?? 0) + 1);
  free.sort(
    (a, b) => size.get(b.partner)! - size.get(a.partner)! || a.partner.localeCompare(b.partner) || a.line - b.line,
  );
  for (const r of free) {
    let best = -1;
    let bestCost: number[] = [];
    teams.forEach((t, i) => {
      if (t.length >= TEAM_SIZE) return;
      const cost = [r.partner ? t.filter((m) => m.partner === r.partner).length : 0, t.length, i];
      if (best < 0 || lexLess(cost, bestCost)) {
        best = i;
        bestCost = cost;
      }
    });
    teams[best].push(r);
  }

  balancePartners(teams);

  teams.forEach((t, i) => {
    if (t.length < TEAM_SIZE) issues.push({ code: 'short', params: { team: i + 1, missing: TEAM_SIZE - t.length } });
    t.sort((a, b) => a.line - b.line);
  });
  return { teams, issues };
}

/** Same-partner pairs in a team (a partner with k people adds k - 1). */
function duplicates(t: RosterRow[]): number {
  const c = new Map<string, number>();
  for (const m of t) if (m.partner) c.set(m.partner, (c.get(m.partner) ?? 0) + 1);
  return [...c.values()].reduce((a, k) => a + k - 1, 0);
}

/** Swaps one pair of people between two teams if that lowers same-partner pairs. */
function swapOnce(teams: RosterRow[][], a: number, b: number): boolean {
  const before = duplicates(teams[a]) + duplicates(teams[b]);
  for (const x of teams[a])
    for (const y of teams[b]) {
      if (x.team != null || y.team != null || x.partner === y.partner) continue;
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

/** Swaps people between teams while that lowers same-partner pairs. Fixed rows stay. */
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
