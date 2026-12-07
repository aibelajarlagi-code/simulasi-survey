-- Data contoh (Panel > Mode latihan): wawancara contoh ditandai demo = 1 agar bisa dihapus tanpa menyentuh data peserta.
ALTER TABLE interviews ADD COLUMN demo INTEGER NOT NULL DEFAULT 0;
