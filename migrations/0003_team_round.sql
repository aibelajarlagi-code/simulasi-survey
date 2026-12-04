-- Ronde berjalan disimpan per kelompok: observer kelompok itu yang melanjutkan ke ronde berikutnya setelah selesai
-- mengisi form observasi, sehingga kelompok yang cepat tidak menunggu yang lambat. Fasilitator tetap bisa mengatur
-- ronde semua kelompok sekaligus (kolom events.round menyimpan nilai yang terakhir ia pilih).
ALTER TABLE teams ADD COLUMN round INTEGER NOT NULL DEFAULT 1 CHECK (round BETWEEN 1 AND 4);
