-- tambahan: mode pencatatan per wawancara (keputusan 4 Nov, NOTES.md). Supervisor menetapkan responden
-- yang diwawancarai dengan kertas; lembarnya diketik data entry, lalu hasilnya dibandingkan dengan aplikasi.
ALTER TABLE interviews ADD COLUMN mode TEXT NOT NULL DEFAULT 'app' CHECK (mode IN ('app', 'paper'));
-- Kapan enumerator menyerahkan lembar kertas ke data entry.
ALTER TABLE interviews ADD COLUMN paper_handed_at TEXT;
