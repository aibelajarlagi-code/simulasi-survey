// Tes lama memindahkan fase acara. Sejak keputusan 5 Nov tahap dibuka per tim, jadi fase lama ditiru dengan
// keadaan tim yang setara: sejak 'interview' rencana semua tim dianggap dikonfirmasi, dan 'audit' membuka
// audit semua tim.
const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

export async function setEventPhase(db: D1Database, phase: string) {
  const statements = [db.prepare('UPDATE events SET phase = ?').bind(phase)];
  if (['interview', 'qc', 'audit', 'closed'].includes(phase)) {
    statements.push(
      db.prepare(`INSERT INTO field_plans (team_id, confirmed_at) SELECT id, ${NOW} FROM teams WHERE true
                  ON CONFLICT (team_id) DO UPDATE SET confirmed_at = COALESCE(confirmed_at, excluded.confirmed_at)`),
    );
  }
  if (phase === 'audit' || phase === 'closed') {
    statements.push(db.prepare(`UPDATE teams SET audit_opened_at = COALESCE(audit_opened_at, ${NOW})`));
  }
  await db.batch(statements);
}
