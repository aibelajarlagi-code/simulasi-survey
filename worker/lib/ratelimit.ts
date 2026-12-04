import { HTTPException } from 'hono/http-exception';

// Pembatas percobaan yang GAGAL, disimpan di D1 (fixed window).
// Hanya kegagalan yang dihitung: di hotel semua HP peserta keluar lewat satu IP publik yang sama,
// jadi menghitung semua percobaan akan mengunci peserta yang memasukkan kode dengan benar.

const MESSAGE = 'Terlalu banyak percobaan yang salah. Tunggu beberapa menit lalu coba lagi.';

/** Throws 429 when `key` already has `max` failures within `windowMs`. */
export async function assertNotLocked(db: D1Database, key: string, max: number, windowMs: number): Promise<void> {
  const row = await db
    .prepare('SELECT count, window_start FROM login_attempts WHERE key = ?')
    .bind(key)
    .first<{ count: number; window_start: number }>();
  if (row && Date.now() - row.window_start <= windowMs && row.count >= max)
    throw new HTTPException(429, { message: MESSAGE });
}

/** Counts one failed attempt for `key`. */
export async function recordFailure(db: D1Database, key: string, windowMs: number): Promise<void> {
  const now = Date.now();
  await db
    .prepare(
      `INSERT INTO login_attempts (key, count, window_start) VALUES (?1, 1, ?2)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN ?2 - window_start > ?3 THEN 1 ELSE count + 1 END,
         window_start = CASE WHEN ?2 - window_start > ?3 THEN ?2 ELSE window_start END`,
    )
    .bind(key, now, windowMs)
    .run();
}
