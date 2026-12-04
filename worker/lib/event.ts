// Pengaturan event oleh fasilitator (SPEC 5.8): mode latihan (reset) dan impor peserta.
import type { RosterRow } from '../../shared/roster';

const IV = 'SELECT i.id FROM interviews i JOIN teams t ON t.id = i.team_id WHERE t.event_id = ?';
const REC = `SELECT r.id FROM records r WHERE r.interview_id IN (${IV})`;
const TEAM = 'SELECT id FROM teams WHERE event_id = ?';

/**
 * Deletes everything teams produced (SPEC 5.8 "Mode latihan") and returns the event to `setup`.
 * Teams, participants, instruments, personas, cards, and rule templates stay. Children go before parents.
 */
export function resetStatements(db: D1Database, eventId: string): D1PreparedStatement[] {
  const del = (sql: string) => db.prepare(sql).bind(eventId);
  return [
    del(`DELETE FROM qc_slips WHERE interview_id IN (${IV})`),
    del(`DELETE FROM handoffs WHERE interview_id IN (${IV})`),
    del(`DELETE FROM interview_photos WHERE interview_id IN (${IV})`),
    del(`DELETE FROM evidence WHERE interview_id IN (${IV})`),
    del(`DELETE FROM observations WHERE interview_id IN (${IV})`),
    del(`DELETE FROM audit_findings WHERE team_id IN (${TEAM})`),
    // Fired rules point at records (fired_record_id), so they go before the records.
    del(`DELETE FROM injection_rules WHERE team_id IN (${TEAM})`),
    del(`DELETE FROM queries WHERE record_id IN (${REC})`),
    del(`DELETE FROM photos WHERE record_id IN (${REC})`),
    del(`DELETE FROM record_versions WHERE record_id IN (${REC})`),
    del(`DELETE FROM records WHERE interview_id IN (${IV})`),
    del(`DELETE FROM interviews WHERE team_id IN (${TEAM})`),
    del(`DELETE FROM plan_checks WHERE team_id IN (${TEAM})`),
    del(`DELETE FROM activity WHERE team_id IN (${TEAM})`),
    del(`DELETE FROM field_plans WHERE team_id IN (${TEAM})`),
    del(`DELETE FROM commitments WHERE team_id IN (${TEAM})`),
    del(`DELETE FROM inject_dispatches WHERE team_id IN (${TEAM})`),
    del('UPDATE teams SET revealed_at = NULL, findings_submitted_at = NULL, audit_opened_at = NULL WHERE event_id = ?'),
    del("UPDATE events SET phase = 'setup' WHERE id = ?"),
  ];
}

const PREFIX: Record<string, string> = { pasar_harga: 'PSR', usaha_konsumen: 'UKN', properti: 'PRP' };
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export function teamCode(clusterKey: string, n: number, taken: Set<string>): string {
  const prefix = PREFIX[clusterKey] ?? clusterKey.slice(0, 3).toUpperCase();
  for (;;) {
    const r = crypto.getRandomValues(new Uint8Array(2));
    // Six characters like the seed codes: prefix, last digit of the team number, two letters.
    const code = `${prefix}${n % 10}${LETTERS[r[0] % LETTERS.length]}${LETTERS[r[1] % LETTERS.length]}`;
    if (!taken.has(code)) {
      taken.add(code);
      return code;
    }
  }
}

interface ExistingTeam {
  id: string;
  code: string;
  name: string;
}

/**
 * Replaces all team members with the imported roster. Teams named "Tim n" keep their code, cluster,
 * and instrument; extra teams are created (clusters in turn, first instrument of the cluster) and
 * teams beyond the roster are removed. Run after `resetStatements` in the same batch.
 */
export function rosterStatements(
  db: D1Database,
  eventId: string,
  teams: RosterRow[][],
  existing: ExistingTeam[],
  clusters: { id: string; key: string; instrumentId: string | null }[],
): { statements: D1PreparedStatement[]; codes: string[] } {
  const st: D1PreparedStatement[] = [
    db.prepare('DELETE FROM participants WHERE event_id = ? AND team_id IS NOT NULL').bind(eventId),
  ];
  const byName = new Map(existing.map((t) => [t.name, t]));
  const taken = new Set(existing.map((t) => t.code));
  const codes: string[] = [];
  teams.forEach((members, i) => {
    const name = `Tim ${i + 1}`;
    let t = byName.get(name);
    if (!t) {
      const cl = clusters[i % clusters.length];
      const code = teamCode(cl.key, i + 1, taken);
      t = { id: `tm_${code}`, code, name };
      st.push(
        db
          .prepare('INSERT INTO teams (id, event_id, cluster_id, code, name, instrument_id) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(t.id, eventId, cl.id, code, name, cl.instrumentId),
      );
    }
    codes.push(t.code);
    members.forEach((m, k) =>
      st.push(
        db
          .prepare(
            'INSERT INTO participants (id, event_id, team_id, display_name, partner_name, role) VALUES (?, ?, ?, ?, ?, ?)',
          )
          .bind(`pt_${t.code}_${k + 1}`, eventId, t.id, m.name, m.partner || null, m.role),
      ),
    );
  });
  const keep = new Set(teams.map((_, i) => `Tim ${i + 1}`));
  for (const t of existing) if (!keep.has(t.name)) st.push(db.prepare('DELETE FROM teams WHERE id = ?').bind(t.id));
  return { statements: st, codes };
}
