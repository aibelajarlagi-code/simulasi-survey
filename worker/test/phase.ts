// Memindahkan fase acara langsung di database (tes).
export async function setEventPhase(db: D1Database, phase: string) {
  await db.prepare('UPDATE events SET phase = ?').bind(phase).run();
}
