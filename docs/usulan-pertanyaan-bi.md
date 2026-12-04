# Usulan daftar pertanyaan simulasi (dari kuesioner dan TOR BI)

Versi terpasang di aplikasi per 3 November 2026. Dokumen ini dibuat otomatis dari isi aplikasi (`node scripts/render-questions.mjs`), jadi isinya sama persis dengan yang dilihat peserta.

**Tanda:**
- ★ = pertanyaan bertanda bintang di PDF BI (wajib masuk).
- Tanpa tanda = tambahan agar alur wawancara mengalir.
- *(disusun)* = formulir BI hanya berupa tabel tanpa kalimat tanya, jadi kalimatnya disusun dari judul kolom dan aturan TOR. Kalimatnya sengaja tidak mengarahkan; TOR SPH melarang pertanyaan seperti "apakah harga X masih sama dengan minggu lalu?".
- **Muncul bila** = pertanyaan bersyarat. Pertanyaan ini hanya tampil bila jawaban pertanyaan yang disebut cocok. Bila tidak tampil, pertanyaan itu tidak wajib dan tidak tercatat.
- Teks lain diambil apa adanya dari kuesioner.

Semua angka jawaban, persona, dan riwayat periode lalu adalah data dummy.

## Ringkasan

| Survei | Jumlah pertanyaan | Bertanda bintang | Bersyarat |
| --- | --- | --- | --- |
| PIHPS Pasar Tradisional | 21 | - | - |
| PIHPS Pedagang Besar | 22 | - | - |
| PIHPS Data Pasokan | 20 | - | - |
| SPH (Formulir I, pasar tradisional) | 20 | - | - |
| SPE | 31 | 28 | 20 |
| SK | 11 | 3 | - |
| SKDU (sektor Perdagangan Besar dan Eceran) | 12 | 6 | 1 |
| SHPR Primer (pengembang) | 11 | - | - |
| SHPR Sekunder (broker, segmen menengah) | 11 | - | - |
| PPKom (Perkantoran sewa) | 11 | - | - |

Bintang yang ditemukan di PDF:
- **SK:** B4, B6, B9.
- **SPE:** seluruh bagian "Ekspektasi Penjualan" (1a–2c) dan "Ekspektasi Harga Jual Produk Utama dan Inflasi" (4a–7).
- **SKDU:** VI.2 (a, b, c), VI.4, VI.5.
- **PIHPS (3 jenis), SPH, SHPR Primer, SHPR Sekunder, PPKom:** tidak ada bintang.

---

## 1. PIHPS Pasar Tradisional

**Sumber:** TOR PIHPS-Pasar Trad, Lampiran I (formulir survei).

**Responden:** Pedagang eceran pasar tradisional · **Frekuensi:** Harian · **Periode:** hari ini (dibandingkan kemarin)

Semua 21 baris komoditas di formulir. Formulir berupa tabel, jadi kalimat tanya disusun dari kolom komoditas dan kualitas. Komoditas yang tidak dijual dibiarkan kosong, bukan 0.

| No | | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- | --- |
| 1 |  | *(disusun)* Berapa harga jual beras kualitas medium I hari ini? | Harga | per kg / per ons |
| 2 |  | *(disusun)* Berapa harga jual beras kualitas medium II hari ini? | Harga | per kg / per ons |
| 3 |  | *(disusun)* Berapa harga jual beras kualitas super I hari ini? | Harga | per kg / per ons |
| 4 |  | *(disusun)* Berapa harga jual beras kualitas super II hari ini? | Harga | per kg / per ons |
| 5 |  | *(disusun)* Berapa harga jual beras kualitas bawah I hari ini? | Harga | per kg / per ons |
| 6 |  | *(disusun)* Berapa harga jual beras kualitas bawah II hari ini? | Harga | per kg / per ons |
| 7 |  | *(disusun)* Berapa harga jual daging sapi kualitas 1 (has dalam) hari ini? | Harga | per kg / per ons |
| 8 |  | *(disusun)* Berapa harga jual daging sapi kualitas 2 (has luar) hari ini? | Harga | per kg / per ons |
| 9 |  | *(disusun)* Berapa harga jual daging ayam ras segar tanpa jeroan hari ini? | Harga | per kg / per ons |
| 10 |  | *(disusun)* Berapa harga jual telur ayam ras segar hari ini? | Harga | per kg / per butir |
| 11 |  | *(disusun)* Berapa harga jual bawang merah lokal ukuran sedang hari ini? | Harga | per kg / per ons |
| 12 |  | *(disusun)* Berapa harga jual bawang putih bonggol ukuran sedang hari ini? | Harga | per kg / per ons |
| 13 |  | *(disusun)* Berapa harga jual cabai merah besar segar hari ini? | Harga | per kg / per ons |
| 14 |  | *(disusun)* Berapa harga jual cabai merah keriting segar hari ini? | Harga | per kg / per ons |
| 15 |  | *(disusun)* Berapa harga jual cabai rawit hijau segar hari ini? | Harga | per kg / per ons |
| 16 |  | *(disusun)* Berapa harga jual cabai rawit merah segar hari ini? | Harga | per kg / per ons |
| 17 |  | *(disusun)* Berapa harga jual minyak goreng curah hari ini? | Harga | per liter |
| 18 |  | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 1 hari ini? | Harga | per liter |
| 19 |  | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 2 hari ini? | Harga | per liter |
| 20 |  | *(disusun)* Berapa harga jual gula pasir lokal hari ini? | Harga | per kg / per ons |
| 21 |  | *(disusun)* Berapa harga jual gula pasir kualitas premium hari ini? | Harga | per kg / per ons |

---

## 2. PIHPS Pedagang Besar

**Sumber:** TOR PIHPS-Pedagang Besar, Lampiran II (kategori pedagang besar + formulir survei).

**Responden:** Pedagang besar atau grosir di pasar induk · **Frekuensi:** Mingguan · **Periode:** minggu ini (dibandingkan minggu lalu)

Kategori pedagang besar sebagai pembuka, lalu semua 21 baris komoditas (harga grosir).

| No | | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- | --- |
| 1 |  | Kategori Pedagang Besar (pilih salah satu yang menggambarkan) | Pilihan | Pedagang campuran / Distributor / Subdistributor / Agen / Sub agen / Perkulakan / Eksportir / Importir |
| 2 |  | *(disusun)* Berapa harga jual grosir beras kualitas medium I minggu ini? | Harga | per kg / per kuintal |
| 3 |  | *(disusun)* Berapa harga jual grosir beras kualitas medium II minggu ini? | Harga | per kg / per kuintal |
| 4 |  | *(disusun)* Berapa harga jual grosir beras kualitas super I minggu ini? | Harga | per kg / per kuintal |
| 5 |  | *(disusun)* Berapa harga jual grosir beras kualitas super II minggu ini? | Harga | per kg / per kuintal |
| 6 |  | *(disusun)* Berapa harga jual grosir beras kualitas bawah I minggu ini? | Harga | per kg / per kuintal |
| 7 |  | *(disusun)* Berapa harga jual grosir beras kualitas bawah II minggu ini? | Harga | per kg / per kuintal |
| 8 |  | *(disusun)* Berapa harga jual grosir daging sapi kualitas 1 (has dalam) minggu ini? | Harga | per kg / per kuintal |
| 9 |  | *(disusun)* Berapa harga jual grosir daging sapi kualitas 2 (has luar) minggu ini? | Harga | per kg / per kuintal |
| 10 |  | *(disusun)* Berapa harga jual grosir daging ayam ras segar tanpa jeroan minggu ini? | Harga | per kg / per kuintal |
| 11 |  | *(disusun)* Berapa harga jual grosir telur ayam ras segar minggu ini? | Harga | per kg / per ons |
| 12 |  | *(disusun)* Berapa harga jual grosir bawang merah lokal ukuran sedang minggu ini? | Harga | per kg / per kuintal |
| 13 |  | *(disusun)* Berapa harga jual grosir bawang putih bonggol ukuran sedang minggu ini? | Harga | per kg / per kuintal |
| 14 |  | *(disusun)* Berapa harga jual grosir cabai merah besar segar minggu ini? | Harga | per kg / per kuintal |
| 15 |  | *(disusun)* Berapa harga jual grosir cabai merah keriting segar minggu ini? | Harga | per kg / per kuintal |
| 16 |  | *(disusun)* Berapa harga jual grosir cabai rawit hijau segar minggu ini? | Harga | per kg / per kuintal |
| 17 |  | *(disusun)* Berapa harga jual grosir cabai rawit merah segar minggu ini? | Harga | per kg / per kuintal |
| 18 |  | *(disusun)* Berapa harga jual grosir minyak goreng curah minggu ini? | Harga | per liter |
| 19 |  | *(disusun)* Berapa harga jual grosir minyak goreng kemasan bermerk 1 minggu ini? | Harga | per liter |
| 20 |  | *(disusun)* Berapa harga jual grosir minyak goreng kemasan bermerk 2 minggu ini? | Harga | per liter |
| 21 |  | *(disusun)* Berapa harga jual grosir gula pasir lokal minggu ini? | Harga | per kg / per kuintal |
| 22 |  | *(disusun)* Berapa harga jual grosir gula pasir kualitas premium minggu ini? | Harga | per kg / per kuintal |

---

## 3. PIHPS Data Pasokan

**Sumber:** TOR PIHPS Pasokan 2020, Lampiran 1.

**Responden:** Pengelola pasar induk atau distributor · **Frekuensi:** Mingguan · **Periode:** minggu ini (dibandingkan minggu lalu)

Semua baris komoditas di formulir. Pasokan = barang masuk (inflow) yang diakumulasi dari Kamis minggu lalu sampai Rabu. Pertanyaan penyebab naik/turunnya pasokan ditambahkan karena TOR mewajibkan penggalian informasinya.

| No | | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- | --- |
| 1 |  | *(disusun)* Berapa jumlah pasokan beras kualitas bawah I yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 2 |  | *(disusun)* Berapa jumlah pasokan beras kualitas bawah II yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 3 |  | *(disusun)* Berapa jumlah pasokan beras kualitas medium I yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 4 |  | *(disusun)* Berapa jumlah pasokan beras kualitas medium II yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 5 |  | *(disusun)* Berapa jumlah pasokan beras kualitas super I yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 6 |  | *(disusun)* Berapa jumlah pasokan beras kualitas super II yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 7 |  | *(disusun)* Berapa jumlah pasokan daging sapi segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 8 |  | *(disusun)* Berapa jumlah pasokan daging ayam ras segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 9 |  | *(disusun)* Berapa jumlah pasokan telur ayam ras yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 10 |  | *(disusun)* Berapa jumlah pasokan bawang merah lokal yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 11 |  | *(disusun)* Berapa jumlah pasokan bawang putih yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 12 |  | *(disusun)* Berapa jumlah pasokan cabai merah besar segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 13 |  | *(disusun)* Berapa jumlah pasokan cabai merah keriting segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 14 |  | *(disusun)* Berapa jumlah pasokan cabai rawit hijau segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 15 |  | *(disusun)* Berapa jumlah pasokan cabai rawit merah segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 16 |  | *(disusun)* Berapa jumlah pasokan minyak goreng kemasan merk 1 yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kiloliter / liter |
| 17 |  | *(disusun)* Berapa jumlah pasokan minyak goreng kemasan merk 2 yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kiloliter / liter |
| 18 |  | *(disusun)* Berapa jumlah pasokan gula pasir lokal yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 19 |  | *(disusun)* Berapa jumlah pasokan gula pasir premium yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 20 |  | *(disusun)* Apa penyebab utama naik/turunnya pasokan minggu ini? | Teks |  |

---

## 4. SPH (Formulir I, pasar tradisional)

**Sumber:** TOR SPH 2026, Lampiran 2 Formulir I.

**Responden:** Pedagang eceran di beberapa kota · **Frekuensi:** Mingguan · **Periode:** minggu ini (dibandingkan minggu lalu)

Formulir lengkap berisi 58 komoditas, terlalu panjang untuk satu wawancara, jadi dipilih 20 komoditas yang mewakili, termasuk satuan yang sering menjebak (per bungkus, per pack, per tabung, telur per butir). Alasan perubahan harga wajib diisi bila harga berubah, dan jawaban "sama" wajib dikonfirmasi "sama dengan periode kapan".

| No | | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- | --- |
| 1 |  | *(disusun)* Berapa harga jual beras kualitas medium I saat ini? | Harga | per kg / per ons |
| 2 |  | *(disusun)* Berapa harga jual beras kualitas super I saat ini? | Harga | per kg / per ons |
| 3 |  | *(disusun)* Berapa harga jual minyak goreng curah saat ini? | Harga | per liter |
| 4 |  | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 1 saat ini? | Harga | per liter |
| 5 |  | *(disusun)* Berapa harga jual mie kering instan merek 1 saat ini? | Harga | per bungkus |
| 6 |  | *(disusun)* Berapa harga jual susu bubuk instan merek 1 saat ini? | Harga | per pack |
| 7 |  | *(disusun)* Berapa harga jual daging sapi kualitas 1 saat ini? | Harga | per kg / per ons |
| 8 |  | *(disusun)* Berapa harga jual daging ayam ras segar saat ini? | Harga | per kg / per ons |
| 9 |  | *(disusun)* Berapa harga jual telur ayam ras segar saat ini? | Harga | per kg / per butir |
| 10 |  | *(disusun)* Berapa harga jual cabe merah keriting segar saat ini? | Harga | per kg / per ons |
| 11 |  | *(disusun)* Berapa harga jual cabe rawit merah segar saat ini? | Harga | per kg / per ons |
| 12 |  | *(disusun)* Berapa harga jual bawang merah ukuran sedang saat ini? | Harga | per kg / per ons |
| 13 |  | *(disusun)* Berapa harga jual bawang putih ukuran sedang saat ini? | Harga | per kg / per ons |
| 14 |  | *(disusun)* Berapa harga jual tomat segar saat ini? | Harga | per kg / per ons |
| 15 |  | *(disusun)* Berapa harga jual kentang segar saat ini? | Harga | per kg / per ons |
| 16 |  | *(disusun)* Berapa harga jual tempe kuning bersih saat ini? | Harga | per kg / per ons |
| 17 |  | *(disusun)* Berapa harga jual tahu mentah putih bersih saat ini? | Harga | per kg / per ons |
| 18 |  | *(disusun)* Berapa harga jual ikan bandeng sedang segar saat ini? | Harga | per kg / per ons |
| 19 |  | *(disusun)* Berapa harga jual gula pasir lokal saat ini? | Harga | per kg / per ons |
| 20 |  | *(disusun)* Berapa harga jual gas elpiji ukuran 3 kg saat ini? | Harga | per tabung |

---

## 5. SPE

**Sumber:** Kuesioner SPE periode Januari 2026.

**Responden:** Pengecer (supermarket, minimarket, toko) · **Frekuensi:** Bulanan · **Periode:** bulan ini (dibandingkan bulan lalu)

Semua pertanyaan bertanda bintang (1a–2c dan 4a–7), ditambah omzet sebagai pembuka. Kotak "…%" pada jawaban Naik/Turun dijadikan pertanyaan besaran persen yang muncul bila jawabannya naik atau turun. Alasan di kuesioner boleh lebih dari satu; di simulasi dicatat satu alasan utama.

| No | | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- | --- |
| 1 |  | Berapakah Total Omset Penjualan Perusahaan Saudara? (Januari 2026) | Angka | Rp juta |  |
| 2 |  | Berapakah Total Omset Penjualan Perusahaan Saudara? (Februari 2026, angka perkiraan) | Angka | Rp juta |  |
| 3 |  | Alasan kenaikan / penurunan Januari 2026 | Pilihan | Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Lain-lain |  |
| 4 | ★ | Bagaimana ekspektasi Saudara mengenai rata-rata Total Penjualan Saudara dalam 3 bulan mendatang (bulan April 2026 dibandingkan dengan bulan Januari 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 5 | ★ | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini / Rata-rata Total Penjualan tidak mengalami perubahan/tetap / Rata-rata Total Penjualan menurun sama dengan penurunan saat ini | no. 4 = Tetap |
| 6 | ★ | *(disusun)* Berapa persen perubahan rata-rata Total Penjualan tersebut? | Persen | % | no. 4 = Naik / Turun atau no. 5 = Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini / Rata-rata Total Penjualan menurun sama dengan penurunan saat ini |
| 7 | ★ | Apabila jawaban Saudara naik, sebutkan alasannya (alasan utama) | Pilihan | Permintaan luar negeri meningkat / Permintaan dalam negeri meningkat / Musim liburan sekolah / Musim puasa dan persiapan lebaran / Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Banyaknya program diskon / Keadaan musim/cuaca yang mendukung / Distribusi lancar / Lain-lain | no. 4 = Naik atau no. 5 = Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini |
| 8 | ★ | Apabila jawaban Saudara turun, sebutkan alasannya (alasan utama) | Pilihan | Permintaan luar negeri menurun / Permintaan dalam negeri menurun / Musim ujian sekolah / Berakhirnya program diskon / Keadaan musim/cuaca yang tidak mendukung / Distribusi kurang lancar / Persaingan dengan produk lain / Kekurangan pasokan / Lain-lain | no. 4 = Turun atau no. 5 = Rata-rata Total Penjualan menurun sama dengan penurunan saat ini |
| 9 | ★ | Bagaimana ekspektasi Saudara mengenai rata-rata Total Penjualan Saudara dalam 6 bulan mendatang (bulan Juli 2026 dibandingkan dengan bulan Januari 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 10 | ★ | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini / Rata-rata Total Penjualan tidak mengalami perubahan/tetap / Rata-rata Total Penjualan menurun sama dengan penurunan saat ini | no. 9 = Tetap |
| 11 | ★ | *(disusun)* Berapa persen perubahan rata-rata Total Penjualan tersebut? | Persen | % | no. 9 = Naik / Turun atau no. 10 = Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini / Rata-rata Total Penjualan menurun sama dengan penurunan saat ini |
| 12 | ★ | Apabila jawaban Saudara naik, sebutkan alasannya (alasan utama) | Pilihan | Permintaan luar negeri meningkat / Permintaan dalam negeri meningkat / Musim liburan sekolah / Musim puasa dan persiapan lebaran / Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Banyaknya program diskon / Keadaan musim/cuaca yang mendukung / Distribusi lancar / Lain-lain | no. 9 = Naik atau no. 10 = Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini |
| 13 | ★ | Apabila jawaban Saudara turun, sebutkan alasannya (alasan utama) | Pilihan | Permintaan luar negeri menurun / Permintaan dalam negeri menurun / Musim ujian sekolah / Berakhirnya program diskon / Keadaan musim/cuaca yang tidak mendukung / Distribusi kurang lancar / Persaingan dengan produk lain / Kekurangan pasokan / Lain-lain | no. 9 = Turun atau no. 10 = Rata-rata Total Penjualan menurun sama dengan penurunan saat ini |
| 14 | ★ | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 3 bulan mendatang (bulan April 2026 dibandingkan dengan bulan Januari 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 15 | ★ | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tidak ada perubahan harga (inflasi/deflasi) / Tingkat deflasi sama dengan penurunan saat ini | no. 14 = Tetap |
| 16 | ★ | *(disusun)* Berapa persen perubahan harga barang/jasa secara umum tersebut? | Persen | % | no. 14 = Naik / Turun atau no. 15 = Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tingkat deflasi sama dengan penurunan saat ini |
| 17 | ★ | Apabila jawaban Saudara naik, sebutkan alasannya (alasan utama) | Pilihan | Ketersediaan barang/jasa akan berkurang / Dampak kenaikan harga BBM / Dampak kenaikan TTL (Tarif Tenaga Listrik) / Dampak kenaikan LPG / Distribusi barang terganggu / Suku bunga akan meningkat / Kurs Rupiah akan melemah (Dollar akan meningkat) / Pengaruh hari raya keagamaan, tahun baru / Pengaruh tahun ajaran baru / Lain-lain | no. 14 = Naik atau no. 15 = Tingkat inflasi meningkat sama dengan kenaikan saat ini |
| 18 | ★ | Apabila jawaban Saudara turun, sebutkan alasannya (alasan utama) | Pilihan | Barang/jasa akan tersedia secara cukup / Dampak penurunan harga BBM / Dampak penurunan TTL (Tarif Tenaga Listrik) / Dampak penurunan LPG / Distribusi barang semakin lancar / Suku bunga akan menurun / Kurs Rupiah akan meningkat (Dollar akan melemah) / Telah berlalunya hari raya keagamaan, tahun baru / Lain-lain | no. 14 = Turun atau no. 15 = Tingkat deflasi sama dengan penurunan saat ini |
| 19 | ★ | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 6 bulan mendatang (bulan Juli 2026 dibandingkan dengan bulan Januari 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 20 | ★ | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tidak ada perubahan harga (inflasi/deflasi) / Tingkat deflasi sama dengan penurunan saat ini | no. 19 = Tetap |
| 21 | ★ | *(disusun)* Berapa persen perubahan harga barang/jasa secara umum tersebut? | Persen | % | no. 19 = Naik / Turun atau no. 20 = Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tingkat deflasi sama dengan penurunan saat ini |
| 22 | ★ | Apabila jawaban Saudara naik, sebutkan alasannya (alasan utama) | Pilihan | Ketersediaan barang/jasa akan berkurang / Dampak kenaikan harga BBM / Dampak kenaikan TTL (Tarif Tenaga Listrik) / Dampak kenaikan LPG / Distribusi barang terganggu / Suku bunga akan meningkat / Kurs Rupiah akan melemah (Dollar akan meningkat) / Pengaruh hari raya keagamaan, tahun baru / Pengaruh tahun ajaran baru / Lain-lain | no. 19 = Naik atau no. 20 = Tingkat inflasi meningkat sama dengan kenaikan saat ini |
| 23 | ★ | Apabila jawaban Saudara turun, sebutkan alasannya (alasan utama) | Pilihan | Barang/jasa akan tersedia secara cukup / Dampak penurunan harga BBM / Dampak penurunan TTL (Tarif Tenaga Listrik) / Dampak penurunan LPG / Distribusi barang semakin lancar / Suku bunga akan menurun / Kurs Rupiah akan meningkat (Dollar akan melemah) / Telah berlalunya hari raya keagamaan, tahun baru / Lain-lain | no. 19 = Turun atau no. 20 = Tingkat deflasi sama dengan penurunan saat ini |
| 24 | ★ | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 12 bulan mendatang (bulan Januari 2027 dibandingkan dengan bulan Januari 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 25 | ★ | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tidak ada perubahan harga (inflasi/deflasi) / Tingkat deflasi sama dengan penurunan saat ini | no. 24 = Tetap |
| 26 | ★ | *(disusun)* Berapa persen perubahan harga barang/jasa secara umum tersebut? | Persen | % | no. 24 = Naik / Turun atau no. 25 = Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tingkat deflasi sama dengan penurunan saat ini |
| 27 | ★ | Apabila jawaban Saudara naik, sebutkan alasannya (alasan utama) | Pilihan | Ketersediaan barang/jasa akan berkurang / Dampak kenaikan harga BBM / Dampak kenaikan TTL (Tarif Tenaga Listrik) / Dampak kenaikan LPG / Distribusi barang terganggu / Suku bunga akan meningkat / Kurs Rupiah akan melemah (Dollar akan meningkat) / Pengaruh hari raya keagamaan, tahun baru / Pengaruh tahun ajaran baru / Lain-lain | no. 24 = Naik atau no. 25 = Tingkat inflasi meningkat sama dengan kenaikan saat ini |
| 28 | ★ | Apabila jawaban Saudara turun, sebutkan alasannya (alasan utama) | Pilihan | Barang/jasa akan tersedia secara cukup / Dampak penurunan harga BBM / Dampak penurunan TTL (Tarif Tenaga Listrik) / Dampak penurunan LPG / Distribusi barang semakin lancar / Suku bunga akan menurun / Kurs Rupiah akan meningkat (Dollar akan melemah) / Telah berlalunya hari raya keagamaan, tahun baru / Lain-lain | no. 24 = Turun atau no. 25 = Tingkat deflasi sama dengan penurunan saat ini |
| 29 | ★ | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum selama setahun yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK)? (Akhir tahun 2025) | Persen | % |  |
| 30 | ★ | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum selama setahun yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK)? (Akhir tahun 2026) | Persen | % |  |
| 31 | ★ | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum selama setahun yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK)? (Akhir tahun 2027) | Persen | % |  |

---

## 6. SK

**Sumber:** Kuesioner SK 2026 18 kota.

**Responden:** Rumah tangga (berganti tiap periode) · **Frekuensi:** Bulanan · **Periode:** saat ini (dibandingkan bulan lalu)

Teks apa adanya. Bagian alasan (boleh lebih dari satu) tidak dijadikan pertanyaan tersendiri. Porsi C5 harus berjumlah 100%.

| No | | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- | --- |
| 1 |  | Menurut perkiraan Bapak/Ibu, bagaimana kondisi kegiatan usaha di kota Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini? | Skala 5 | Semakin jauh membaik / Sedikit membaik / Sama / Sedikit memburuk / Semakin jauh memburuk |
| 2 |  | Bagaimana perubahan penghasilan Bapak/Ibu saat ini dibandingkan 6 bulan yang lalu? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |
| 3 | ★ | Menurut perkiraan Bapak/Ibu, bagaimana perubahan penghasilan Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |
| 4 |  | Bagaimana ketersediaan lapangan kerja di kota Bapak/Ibu saat ini dibandingkan 6 bulan yang lalu? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |
| 5 | ★ | Menurut perkiraan Bapak/Ibu, bagaimana ketersediaan lapangan kerja di kota Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |
| 6 |  | Bagaimana pengeluaran Bapak/Ibu untuk konsumsi barang-barang tahan lama (seperti barang elektronik, furnitur, kendaraan, perhiasan) saat ini dibandingkan 6 bulan yang lalu? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |
| 7 |  | Bagaimana pengeluaran Bapak/Ibu untuk berwisata saat ini baik di dalam maupun di luar negeri, dibandingkan 3 bulan yang lalu? (termasuk juga jalan-jalan ke pusat perbelanjaan/mal, taman rekreasi, makan di rumah makan/restoran, dll) | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |
| 8 | ★ | Bagaimana perkiraan pengeluaran Bapak/Ibu untuk berwisata, baik di dalam maupun di luar negeri, pada 3 bulan yang akan datang dibandingkan saat ini? (termasuk juga jalan-jalan ke pusat perbelanjaan/mal, taman rekreasi, makan di rumah makan/restoran, dll) | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |
| 9 |  | Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Konsumsi | Persen | % (total grup = 100%) |
| 10 |  | Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Pembayaran cicilan/pinjaman (pembayaran cicilan rumah, cicilan kendaraan, utang lainnya) | Persen | % (total grup = 100%) |
| 11 |  | Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Tabungan (sisa pendapatan yang tidak habis dikonsumsi) | Persen | % (total grup = 100%) |

---

## 7. SKDU (sektor Perdagangan Besar dan Eceran)

**Sumber:** Kuesioner SKDU TW I-2026 Perdagangan Besar dan Eceran (bintang yang sama ada di sektor Industri Pengolahan).

**Responden:** Perusahaan lintas sektor · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Peluang latihan QC: margin minimum (VI.5) lebih besar dari margin saat ini (VI.4) layak di-probing.

| No | | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- | --- |
| 1 |  | Kondisi kegiatan usaha secara umum (Triwulan I-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 2 |  | Total nilai penjualan/permintaan (Triwulan I-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 3 |  | Total nilai penjualan/permintaan (Perkiraan Triwulan II-2026 dibandingkan Triwulan I-2026) | Pilihan | Naik / Tetap / Turun |  |
| 4 |  | Rata-rata harga jual produk (Triwulan I-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 5 |  | Perkiraan Inflasi tahun 2026 (Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy)) | Persen | % |  |
| 6 |  | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 7 | ★ | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor | Angka | Rp juta/bulan |  |
| 8 | ★ | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor | Angka | Rp juta/bulan |  |
| 9 | ★ | Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 10 | ★ | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 9 = Ada |
| 11 | ★ | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 12 | ★ | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |

---

## 8. SHPR Primer (pengembang)

**Sumber:** Kuesioner SHPR 2026. Tidak ada bintang.

**Responden:** Pengembang perumahan · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tipe kecil: LB s.d. 36 m²; menengah: >36–70 m²; besar: >70 m². Porsi pembiayaan konsumen harus berjumlah 100%. Harga rumah memakai tiga konfirmasi (diskon, bonus, spesifikasi).

| No | | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- | --- |
| 1 |  | *(disusun)* Rata-rata harga per unit tipe kecil (LB s.d. 36 m²) yang terjual pada triwulan periode survei | Angka | Rp juta/unit |
| 2 |  | *(disusun)* Rata-rata harga per unit tipe menengah (LB >36 m² s.d. 70 m²) yang terjual pada triwulan periode survei | Angka | Rp juta/unit |
| 3 |  | *(disusun)* Rata-rata harga per unit tipe besar (LB >70 m²) yang terjual pada triwulan periode survei | Angka | Rp juta/unit |
| 4 |  | *(disusun)* Jumlah unit yang terjual pada triwulan periode survei (semua tipe) | Angka | unit |
| 5 |  | *(disusun)* Jumlah Unit Dibangun pada triwulan periode survei | Angka | unit |
| 6 |  | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Cash Keras (%) | Persen | % (total grup = 100%) |
| 7 |  | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Cash Bertahap (%) | Persen | % (total grup = 100%) |
| 8 |  | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: KPR (%) | Persen | % (total grup = 100%) |
| 9 |  | Berapa persen rata-rata kenaikan/penurunan harga rumah selama triwulan laporan? | Pilihan | Turun / Tidak berubah / 1-3% / >3-5% / >5-8% / >8-10% / >10% |
| 10 |  | Menurut Saudara, bagaimana prospek permintaan rumah pada triwulan yang akan datang? | Pilihan | Meningkat / Normal / Turun |
| 11 |  | Sebutkan faktor utama yang menjadi penghambat bisnis perusahaan Saudara? | Pilihan | Suku Bunga KPR / Uang Muka Rumah / Perijinan/Birokrasi / Kenaikan Harga Bahan Bangunan / Pajak / Keterbatasan Lahan / Penambahan Infrastruktur / Lainnya |

---

## 9. SHPR Sekunder (broker, segmen menengah)

**Sumber:** Kuesioner SHPR Sekunder 2026. Tidak ada bintang.

**Responden:** Agen properti · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Segmen menengah (LB ≥80 s.d. 150 m²). Harga penawaran, harga transaksi, dan perkiraan harga memakai tiga konfirmasi.

| No | | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- | --- |
| 1 |  | Tipe Rumah Tinggal (LB/LT) | Teks |  |
| 2 |  | Harga Penawaran/Asking Price | Angka | Rp juta |
| 3 |  | Harga Rumah/Transaksi | Angka | Rp juta |
| 4 |  | Harga Jual Tanah (kawasan) per m² | Angka | Rp juta/m² |
| 5 |  | Indikasi Harga Jual Bangunan Per-m2 | Angka | Rp juta/m² |
| 6 |  | Kecepatan Penjualan/Transaksi Rumah Tersebut di Atas | Pilihan | Sangat Cepat (< 3 bulan) / Cepat (3-6 bulan) / Sedang (6-9 bulan) / Lambat (> 9 bulan) |
| 7 |  | Konsumen Pembeli Rumah Tersebut di Atas | Pilihan | Pegawai/karyawan / Pensiunan / Pedagang / Pengusaha / Profesional Executive / Lainnya |
| 8 |  | Cara Pembelian Rumah Oleh Konsumen Tersebut di Atas | Pilihan | Cash / Cash Bertahap / Kredit |
| 9 |  | Harga Rumah (Transaksi), perkiraan satu triwulan ke depan | Angka | Rp juta |
| 10 |  | Perkiraan Kenaikan Harga Rumah Satu Triwulan Ke depan | Persen | % |
| 11 |  | Perkiraan Kenaikan Harga Tanah Satu Triwulan Ke depan | Persen | % |

---

## 10. PPKom (Perkantoran sewa)

**Sumber:** Kuesioner PPKom 2026 Perkantoran (6 jenis properti lainnya juga sudah dibaca, tanpa bintang).

**Responden:** Pengelola gedung perkantoran · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Harga sewa, service charge, dan perkiraan harga sewa memakai tiga konfirmasi.

| No | | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- | --- |
| 1 |  | Luasan Leaseable (Typical Floor), periode triwulan berjalan | Angka | m² |
| 2 |  | Harga Sewa per M² (Khusus Perkantoran Sewa, Harga Sewa per Bulan), Typical Floor | Angka | Rp ribu/m²/bln |
| 3 |  | Service Charge per unit (sudah termasuk biaya power, lighting, dan AC) | Angka | Rp ribu/m²/bln |
| 4 |  | Tingkat Hunian | Persen | % |
| 5 |  | Termin Pembayaran Sewa (Khusus Perkantoran Sewa) | Pilihan | Bulanan / Kuartalan / Semesteran / Tahunan / 3 Tahun Sekali / Lebih dari 3 Tahun |
| 6 |  | Tingkat hunian dibandingkan triwulan sebelumnya | Pilihan | Naik / Tetap / Turun |
| 7 |  | Tarif sewa/harga jual dibandingkan triwulan sebelumnya | Pilihan | Naik / Tetap / Turun |
| 8 |  | Penyebab kenaikan/penurunan tarif sewa/harga jual | Pilihan | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah melemah / Tingginya biaya operasional / Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Pergeseran permintaan ke wilayah lain / Lainnya |
| 9 |  | Harga Sewa per M² (Harga Sewa per Bulan), perkiraan periode 1 triwulan ke depan | Angka | Rp ribu/m²/bln |
| 10 |  | Tingkat hunian, perkiraan periode 1 triwulan ke depan (dibandingkan triwulan berjalan) | Pilihan | Naik / Tetap / Turun |
| 11 |  | Pertimbangan tenant menyewa/membeli di gedung ini | Pilihan | Lokasi yang strategis / Grup usaha yang sama berada pada perkantoran ini / Gedung/perkantoran dimiliki oleh grup usaha/shareholders / Menghindari kemacetan / Banyak tenant besar yang bergabung di gedung/perkantoran ini / Harga sewa/beli yang relatif murah / Lainnya |

---

## Catatan perubahan

- **28 Okt:** usulan awal, maksimal 11 pertanyaan per survei.
- **3 Nov:** keputusan pemilik produk: SPE memuat semua pertanyaan berbintang; pertanyaan bersyarat (skip logic) ditambahkan; besaran % SPE menjadi pertanyaan yang muncul saat jawaban naik/turun; SHPR Primer dan Sekunder sama-sama dipakai; PIHPS memuat semua komoditas formulir, SPH 20 komoditas.
- **3 Nov:** kunci jawaban persona untuk grup persen (SK C5, SHPR Primer pembiayaan konsumen) dibetulkan agar berjumlah 100%.
