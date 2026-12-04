// Kapan peserta boleh bekerja. Wawancara terbuka selama fase acara `interview`.
import { HTTPException } from 'hono/http-exception';
import type { Phase } from './types';

export async function phaseOfTeam(db: D1Database, teamId: string): Promise<Phase> {
  const r = await db
    .prepare('SELECT e.phase FROM teams t JOIN events e ON e.id = t.event_id WHERE t.id = ?')
    .bind(teamId)
    .first<{ phase: Phase }>();
  if (!r) throw new HTTPException(404, { message: 'Data tidak ditemukan.' });
  return r.phase;
}

export const interviewsOpen = (phase: Phase) => phase === 'interview';

/** Throws 409 unless the team may record interviews now. */
export async function assertInterviewsOpen(db: D1Database, teamId: string | null): Promise<void> {
  if (!teamId) throw new HTTPException(403, { message: 'Hanya peserta yang bisa melakukan ini.' });
  const phase = await phaseOfTeam(db, teamId);
  if (phase === 'closed') throw new HTTPException(409, { message: 'Acara sudah ditutup fasilitator.' });
  if (!interviewsOpen(phase)) throw new HTTPException(409, { message: 'Wawancara belum dibuka fasilitator.' });
}
