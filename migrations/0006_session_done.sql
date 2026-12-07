-- Sesi 1 memakai kertas: input ke aplikasi baru dibuka setelah observer ronde terakhir menandai semua ronde selesai.
ALTER TABLE teams ADD COLUMN session_done INTEGER NOT NULL DEFAULT 0;
