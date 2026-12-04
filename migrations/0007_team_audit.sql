-- tambahan (keputusan 5 Nov): tahap dibuka per tim. Audit tim terbuka saat semua wawancara rencana disetujui
-- sebagai data akhir, atau saat fasilitator menekan "Buka audit" untuk tim itu.
ALTER TABLE teams ADD COLUMN audit_opened_at TEXT;
