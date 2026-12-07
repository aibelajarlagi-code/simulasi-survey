// Memindahkan fase acara dan ronde semua kelompok langsung di database (tes).
// `paperDone`: input Sesi 1 (kertas) ke aplikasi sudah dibuka (semua ronde Sesi 1 ditandai selesai). Tes yang
// menguji penguncian memakai false.
export async function setEventPhase(db: D1Database, phase: string, round = 1, paperDone = true) {
  await db.batch([
    db.prepare('UPDATE events SET phase = ?, round = ?').bind(phase, round),
    db.prepare('UPDATE teams SET round = ?, session_done = ?').bind(round, paperDone ? 1 : 0),
  ]);
}
