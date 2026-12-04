// Memindahkan fase acara dan ronde langsung di database (tes).
export async function setEventPhase(db: D1Database, phase: string, round = 1) {
  await db.prepare('UPDATE events SET phase = ?, round = ?').bind(phase, round).run();
}
