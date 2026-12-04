-- tambahan: draf wawancara yang disimpan otomatis (SPEC 5.3 "simpan otomatis tiap perubahan").
-- Record dan record_versions baru dibuat saat dikirim (versi `entry`).
ALTER TABLE interviews ADD COLUMN draft TEXT NOT NULL DEFAULT '{}';

-- tambahan: foto bukti disimpan di D1 (dikompres di perangkat) karena R2 butuh kartu pembayaran.
-- Tabel `photos` di SPEC merujuk ke record, sedangkan foto diambil sebelum record ada.
CREATE TABLE interview_photos (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions (id),
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  uploaded_by TEXT NOT NULL REFERENCES participants (id)
);
CREATE INDEX interview_photos_interview ON interview_photos (interview_id);

-- Satu form observasi per observer per wawancara.
CREATE UNIQUE INDEX observations_unique ON observations (interview_id, observer_id);
