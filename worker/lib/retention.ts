// SPEC 9 privasi: seluruh data event dihapus otomatis 30 hari setelah acara (dijalankan Cron Trigger harian).
import { resetStatements } from './event';

export const RETENTION_DAYS = 30;

/**
 * Deletes team work and every participant (names and partners are the only identities) of events
 * that ended more than RETENTION_DAYS ago. Content (instruments, personas) and team codes stay.
 * Returns the ids of the events purged.
 */
export async function purgeExpired(db: D1Database, now = new Date()): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT id FROM events WHERE date(event_date, '+${RETENTION_DAYS} days') < date(?)
       AND json_extract(settings, '$.purged_at') IS NULL`,
    )
    .bind(now.toISOString())
    .all<{ id: string }>();
  for (const ev of results) {
    await db.batch([
      ...resetStatements(db, ev.id),
      db.prepare('DELETE FROM participants WHERE event_id = ?').bind(ev.id),
      db
        .prepare("UPDATE events SET phase = 'closed', settings = json_set(settings, '$.purged_at', ?) WHERE id = ?")
        .bind(now.toISOString(), ev.id),
    ]);
  }
  return results.map((r) => r.id);
}
