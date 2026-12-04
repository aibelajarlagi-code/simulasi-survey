// Memindahkan fase acara dan ronde semua kelompok langsung di database (tes).
export async function setEventPhase(db: D1Database, phase: string, round = 1) {
  await db.batch([
    db.prepare('UPDATE events SET phase = ?, round = ?').bind(phase, round),
    db.prepare('UPDATE teams SET round = ?').bind(round),
  ]);
}
