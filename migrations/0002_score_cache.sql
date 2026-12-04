-- Tahap 7: skor disimpan saat data masuk, agar dasbor skor cukup menjumlahkan (batas 10 ms CPU paket gratis).
-- Jawaban tepat dan jawaban dinilai per wawancara, dihitung saat wawancara dikirim (record tidak diubah sesudahnya).
ALTER TABLE interviews ADD COLUMN score_correct INTEGER;
ALTER TABLE interviews ADD COLUMN score_answers INTEGER;
-- Porsi indikator bertanda Ya pada satu lembar observer (NULL bila belum ada Ya/Tidak), dihitung saat disimpan.
ALTER TABLE observations ADD COLUMN share REAL;
