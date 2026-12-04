# Usulan daftar pertanyaan simulasi (dari kuesioner dan TOR BI)

Versi terpasang di aplikasi per 4 Desember 2026: seluruh pertanyaan kuesioner BI 2026 kecuali SHPR Sekunder (tidak ada di Riau), dengan latar Riau. Dokumen ini dibuat otomatis dari isi aplikasi (`node scripts/render-questions.mjs`), jadi isinya sama persis dengan yang dilihat peserta.

**Tanda:**
- Pertanyaan pembuka yang menentukan baris tabel (komoditas, tipe unit, lantai) ditandai *(disusun)*.
- *(disusun)* = formulir BI hanya berupa tabel tanpa kalimat tanya, jadi kalimatnya disusun dari judul kolom dan aturan TOR. Kalimatnya sengaja tidak mengarahkan; TOR SPH melarang pertanyaan seperti "apakah harga X masih sama dengan minggu lalu?".
- **Muncul bila** = pertanyaan bersyarat. Pertanyaan ini hanya tampil bila jawaban pertanyaan yang disebut cocok. Bila tidak tampil, pertanyaan itu tidak wajib dan tidak tercatat.
- Teks lain diambil apa adanya dari kuesioner.

Semua angka jawaban, persona, dan riwayat periode lalu adalah data dummy.

## Ringkasan

| Survei | Jumlah pertanyaan | Bersyarat |
| --- | --- | --- |
| PIHPS Pasar Tradisional | 24 | - |
| PIHPS Pedagang Besar | 25 | - |
| PIHPS Data Pasokan | 24 | - |
| PIHPS Harga Produsen | 23 | - |
| Survei Pemantauan Harga | 157 | 153 |
| Survei Penjualan Eceran | 195 | 176 |
| Survei Konsumen | 47 | 17 |
| SKDU Pertanian, Peternakan, Kehutanan & Perikanan | 82 | 20 |
| SKDU Pertambangan & Penggalian | 83 | 19 |
| SKDU Industri Pengolahan | 87 | 20 |
| SKDU Listrik, Gas dan Air Bersih | 84 | 20 |
| SKDU Bangunan | 75 | 18 |
| SKDU Perdagangan Besar & Eceran dan Reparasi Mobil & Motor | 81 | 20 |
| SKDU Hotel, Restoran, Transportasi-Komunikasi dan Jasa | 69 | 20 |
| SKDU Administrasi Pemerintahan | 59 | 12 |
| SKDU Real Estate dan Jasa Perusahaan | 69 | 20 |
| SKDU Bank dan Lembaga Keuangan | 69 | 20 |
| SHPR Primer | 128 | 66 |
| PPKom Apartemen | 108 | 75 |
| PPKom Perkantoran | 63 | 34 |
| PPKom Retail | 68 | 34 |
| PPKom Lahan Industri | 48 | 9 |
| PPKom Warehouse (Pergudangan) | 46 | 8 |
| PPKom Convention Hall | 52 | 8 |
| PPKom Hotel | 96 | 48 |

---

## 1. PIHPS Pasar Tradisional

**Sumber:** TOR PIHPS-Pasar Trad, Lampiran I (formulir survei).

**Responden:** Pedagang eceran pasar tradisional · **Frekuensi:** Harian · **Periode:** hari ini (dibandingkan kemarin)

Identitas pasar dan pedagang, lalu semua 21 baris komoditas. Komoditas yang tidak dijual pedagang diisi "tidak tersedia", bukan 0.

| No | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- |
| 1 | Nama pasar | Teks |  |
| 2 | Nama pedagang | Teks |  |
| 3 | Alamat pedagang (los/kios/toko) | Teks |  |
| 4 | *(disusun)* Berapa harga jual beras kualitas medium I hari ini? | Harga | per kg / per ons |
| 5 | *(disusun)* Berapa harga jual beras kualitas medium II hari ini? | Harga | per kg / per ons |
| 6 | *(disusun)* Berapa harga jual beras kualitas super I hari ini? | Harga | per kg / per ons |
| 7 | *(disusun)* Berapa harga jual beras kualitas super II hari ini? | Harga | per kg / per ons |
| 8 | *(disusun)* Berapa harga jual beras kualitas bawah I hari ini? | Harga | per kg / per ons |
| 9 | *(disusun)* Berapa harga jual beras kualitas bawah II hari ini? | Harga | per kg / per ons |
| 10 | *(disusun)* Berapa harga jual daging sapi kualitas 1 (has dalam) hari ini? | Harga | per kg / per ons |
| 11 | *(disusun)* Berapa harga jual daging sapi kualitas 2 (has luar) hari ini? | Harga | per kg / per ons |
| 12 | *(disusun)* Berapa harga jual daging ayam ras segar tanpa jeroan hari ini? | Harga | per kg / per ons |
| 13 | *(disusun)* Berapa harga jual telur ayam ras segar hari ini? | Harga | per kg / per butir |
| 14 | *(disusun)* Berapa harga jual bawang merah lokal ukuran sedang hari ini? | Harga | per kg / per ons |
| 15 | *(disusun)* Berapa harga jual bawang putih bonggol ukuran sedang hari ini? | Harga | per kg / per ons |
| 16 | *(disusun)* Berapa harga jual cabai merah besar segar hari ini? | Harga | per kg / per ons |
| 17 | *(disusun)* Berapa harga jual cabai merah keriting segar hari ini? | Harga | per kg / per ons |
| 18 | *(disusun)* Berapa harga jual cabai rawit hijau segar hari ini? | Harga | per kg / per ons |
| 19 | *(disusun)* Berapa harga jual cabai rawit merah segar hari ini? | Harga | per kg / per ons |
| 20 | *(disusun)* Berapa harga jual minyak goreng curah hari ini? | Harga | per liter |
| 21 | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 1 hari ini? | Harga | per liter |
| 22 | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 2 hari ini? | Harga | per liter |
| 23 | *(disusun)* Berapa harga jual gula pasir lokal hari ini? | Harga | per kg / per ons |
| 24 | *(disusun)* Berapa harga jual gula pasir kualitas premium hari ini? | Harga | per kg / per ons |

---

## 2. PIHPS Pedagang Besar

**Sumber:** TOR PIHPS-Pedagang Besar, Lampiran II.

**Responden:** Pedagang besar atau grosir di pasar induk · **Frekuensi:** Mingguan · **Periode:** minggu ini (dibandingkan minggu lalu)

Identitas dan kategori pedagang besar, lalu semua 21 baris komoditas (harga grosir).

| No | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- |
| 1 | Nama pasar | Teks |  |
| 2 | Nama pedagang besar | Teks |  |
| 3 | Alamat pedagang besar (los/kios/toko) | Teks |  |
| 4 | Kategori Pedagang Besar (pilih salah satu yang menggambarkan) | Pilihan | Pedagang campuran / Distributor / Subdistributor / Agen / Sub agen / Perkulakan / Eksportir / Importir |
| 5 | *(disusun)* Berapa harga jual grosir beras kualitas medium I minggu ini? | Harga | per kg / per kuintal |
| 6 | *(disusun)* Berapa harga jual grosir beras kualitas medium II minggu ini? | Harga | per kg / per kuintal |
| 7 | *(disusun)* Berapa harga jual grosir beras kualitas super I minggu ini? | Harga | per kg / per kuintal |
| 8 | *(disusun)* Berapa harga jual grosir beras kualitas super II minggu ini? | Harga | per kg / per kuintal |
| 9 | *(disusun)* Berapa harga jual grosir beras kualitas bawah I minggu ini? | Harga | per kg / per kuintal |
| 10 | *(disusun)* Berapa harga jual grosir beras kualitas bawah II minggu ini? | Harga | per kg / per kuintal |
| 11 | *(disusun)* Berapa harga jual grosir daging sapi kualitas 1 (has dalam) minggu ini? | Harga | per kg / per kuintal |
| 12 | *(disusun)* Berapa harga jual grosir daging sapi kualitas 2 (has luar) minggu ini? | Harga | per kg / per kuintal |
| 13 | *(disusun)* Berapa harga jual grosir daging ayam ras segar tanpa jeroan minggu ini? | Harga | per kg / per kuintal |
| 14 | *(disusun)* Berapa harga jual grosir telur ayam ras segar minggu ini? | Harga | per kg / per ons |
| 15 | *(disusun)* Berapa harga jual grosir bawang merah lokal ukuran sedang minggu ini? | Harga | per kg / per kuintal |
| 16 | *(disusun)* Berapa harga jual grosir bawang putih bonggol ukuran sedang minggu ini? | Harga | per kg / per kuintal |
| 17 | *(disusun)* Berapa harga jual grosir cabai merah besar segar minggu ini? | Harga | per kg / per kuintal |
| 18 | *(disusun)* Berapa harga jual grosir cabai merah keriting segar minggu ini? | Harga | per kg / per kuintal |
| 19 | *(disusun)* Berapa harga jual grosir cabai rawit hijau segar minggu ini? | Harga | per kg / per kuintal |
| 20 | *(disusun)* Berapa harga jual grosir cabai rawit merah segar minggu ini? | Harga | per kg / per kuintal |
| 21 | *(disusun)* Berapa harga jual grosir minyak goreng curah minggu ini? | Harga | per liter |
| 22 | *(disusun)* Berapa harga jual grosir minyak goreng kemasan bermerk 1 minggu ini? | Harga | per liter |
| 23 | *(disusun)* Berapa harga jual grosir minyak goreng kemasan bermerk 2 minggu ini? | Harga | per liter |
| 24 | *(disusun)* Berapa harga jual grosir gula pasir lokal minggu ini? | Harga | per kg / per kuintal |
| 25 | *(disusun)* Berapa harga jual grosir gula pasir kualitas premium minggu ini? | Harga | per kg / per kuintal |

---

## 3. PIHPS Data Pasokan

**Sumber:** TOR PIHPS Pasokan, Lampiran 1.

**Responden:** Pengelola pasar induk atau distributor · **Frekuensi:** Mingguan · **Periode:** minggu ini (dibandingkan minggu lalu)

Pasokan = barang masuk dari Kamis minggu lalu sampai Rabu. Pertanyaan penyebab naik/turunnya pasokan ditambahkan karena TOR mewajibkan penggalian informasinya.

| No | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- |
| 1 | Nama pasar | Teks |  |
| 2 | Nama pedagang | Teks |  |
| 3 | Alamat pedagang (los/kios/toko) | Teks |  |
| 4 | Lokasi pedagang (gudang/toko) | Teks |  |
| 5 | *(disusun)* Berapa jumlah pasokan beras kualitas bawah I yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 6 | *(disusun)* Berapa jumlah pasokan beras kualitas bawah II yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 7 | *(disusun)* Berapa jumlah pasokan beras kualitas medium I yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 8 | *(disusun)* Berapa jumlah pasokan beras kualitas medium II yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 9 | *(disusun)* Berapa jumlah pasokan beras kualitas super I yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 10 | *(disusun)* Berapa jumlah pasokan beras kualitas super II yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 11 | *(disusun)* Berapa jumlah pasokan daging sapi segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 12 | *(disusun)* Berapa jumlah pasokan daging ayam ras segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 13 | *(disusun)* Berapa jumlah pasokan telur ayam ras ukuran sedang yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 14 | *(disusun)* Berapa jumlah pasokan bawang merah lokal yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 15 | *(disusun)* Berapa jumlah pasokan bawang putih ukuran sedang yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 16 | *(disusun)* Berapa jumlah pasokan cabai merah besar segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 17 | *(disusun)* Berapa jumlah pasokan cabai merah keriting segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 18 | *(disusun)* Berapa jumlah pasokan cabai rawit hijau segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 19 | *(disusun)* Berapa jumlah pasokan cabai rawit merah segar yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 20 | *(disusun)* Berapa jumlah pasokan minyak goreng merk kemasan 1 yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kiloliter / liter |
| 21 | *(disusun)* Berapa jumlah pasokan minyak goreng merk kemasan 2 yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kiloliter / liter |
| 22 | *(disusun)* Berapa jumlah pasokan gula pasir lokal yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 23 | *(disusun)* Berapa jumlah pasokan gula pasir premium yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin? | Angka | kuintal / ton / kg |
| 24 | Apa penyebab utama naik/turunnya pasokan minggu ini? | Teks |  |

---

## 4. PIHPS Harga Produsen

**Sumber:** TOR PIHPS Harga Produsen 2025 (KPw BI Riau), Lampiran 1.

**Responden:** Produsen: penggilingan beras, petani/gapoktan, peternak, rumah potong hewan, atau pabrik · **Frekuensi:** Bulanan · **Periode:** bulan ini (dibandingkan bulan lalu)

Identitas produsen, lalu 20 baris komoditas (bawang putih tidak dipantau di tingkat produsen). Dicacah bulanan tanggal 15-20; komoditas yang tidak diproduksi diisi "tidak tersedia".

| No | Pertanyaan | Jawaban | Pilihan / satuan |
| --- | --- | --- | --- |
| 1 | Kota/kabupaten | Teks |  |
| 2 | Nama produsen (perusahaan, petani, atau gapoktan) | Teks |  |
| 3 | Alamat produsen | Teks |  |
| 4 | *(disusun)* Berapa harga jual beras kualitas medium I dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 5 | *(disusun)* Berapa harga jual beras kualitas medium II dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 6 | *(disusun)* Berapa harga jual beras kualitas super I dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 7 | *(disusun)* Berapa harga jual beras kualitas super II dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 8 | *(disusun)* Berapa harga jual beras kualitas bawah I dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 9 | *(disusun)* Berapa harga jual beras kualitas bawah II dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 10 | *(disusun)* Berapa harga jual daging sapi kualitas 1 (has dalam) dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 11 | *(disusun)* Berapa harga jual daging sapi kualitas 2 (has luar) dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 12 | *(disusun)* Berapa harga jual daging ayam ras segar tanpa jeroan dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 13 | *(disusun)* Berapa harga jual telur ayam ras segar dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 14 | *(disusun)* Berapa harga jual bawang merah lokal ukuran sedang dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 15 | *(disusun)* Berapa harga jual cabai merah besar segar dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 16 | *(disusun)* Berapa harga jual cabai merah keriting segar dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 17 | *(disusun)* Berapa harga jual cabai rawit hijau segar dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 18 | *(disusun)* Berapa harga jual cabai rawit merah segar dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 19 | *(disusun)* Berapa harga jual minyak goreng curah dari tempat produksi bulan ini? | Harga | per liter |
| 20 | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 1 dari tempat produksi bulan ini? | Harga | per liter |
| 21 | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 2 dari tempat produksi bulan ini? | Harga | per liter |
| 22 | *(disusun)* Berapa harga jual gula pasir lokal dari tempat produksi bulan ini? | Harga | per kg / per ons |
| 23 | *(disusun)* Berapa harga jual gula pasir kualitas premium dari tempat produksi bulan ini? | Harga | per kg / per ons |

---

## 5. Survei Pemantauan Harga

**Sumber:** TOR SPH 2026, Lampiran 2 Formulir I.

**Responden:** Pedagang eceran di beberapa kota · **Frekuensi:** Mingguan · **Periode:** minggu ini (dibandingkan minggu lalu)

Seluruh 58 kelompok komoditas. Pertanyaan pembuka menanyakan kelompok yang dijual; hanya baris kelompok itu yang muncul. Setiap perubahan harga wajib alasan.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama pasar | Teks |  |  |
| 2 | Nama pedagang/penyedia | Teks |  |  |
| 3 | Alamat pedagang/penyedia (los/kios/toko) | Teks |  |  |
| 4 | *(disusun)* Komoditas apa saja yang Bapak/Ibu jual atau sediakan? (jawaban boleh lebih dari 1; hanya komoditas ini yang ditanyakan harganya) | Pilihan ganda | Beras / Minyak goreng / Mie kering instan / Susu bubuk / Daging sapi / Daging ayam ras / Telur ayam ras / Cabe merah / Cabe rawit / Bawang merah / Bawang putih / Tomat / Wortel / Kentang / Kacang panjang / Kangkung / Bayam / Sawi hijau / Tempe / Tahu mentah / Kelapa / Jeruk / Ikan bandeng / Ikan kembung/gembung / Ikan mas / Ikan tongkol / Udang basah / Nasi / Mie / Ayam goreng / Gula pasir / Emas perhiasan / Roti manis / Kue basah / Air kemasan / Sabun detergen bubuk / Shampo / Popok bayi sekali pakai / Kopi bubuk / Pasta gigi / Sabun cair/cuci piring / Pengharum cucian/pelembut / Sabun mandi cair / Biskuit / Pembalut wanita / Pasir / Batu bata/batu tela / Besi beton / Semen / Cat tembok / Angkutan antar kota / Bahan bakar rumah tangga / Rokok kretek / Rokok kretek filter / Bensin / Tarip air minum PAM / Angkutan dalam kota / Angkutan udara |  |
| 5 | *(disusun)* Berapa harga jual beras kualitas medium I saat ini? | Harga | per kg / per ons | no. 4 = Beras |
| 6 | *(disusun)* Berapa harga jual beras kualitas medium II saat ini? | Harga | per kg / per ons | no. 4 = Beras |
| 7 | *(disusun)* Berapa harga jual beras kualitas super I saat ini? | Harga | per kg / per ons | no. 4 = Beras |
| 8 | *(disusun)* Berapa harga jual beras kualitas super II saat ini? | Harga | per kg / per ons | no. 4 = Beras |
| 9 | *(disusun)* Berapa harga jual beras kualitas bawah I saat ini? | Harga | per kg / per ons | no. 4 = Beras |
| 10 | *(disusun)* Berapa harga jual beras kualitas bawah II saat ini? | Harga | per kg / per ons | no. 4 = Beras |
| 11 | *(disusun)* Berapa harga jual minyak goreng curah saat ini? | Harga | per liter | no. 4 = Minyak goreng |
| 12 | *(disusun)* Merek minyak goreng kemasan bermerk 1 yang dicatat | Teks |  | no. 4 = Minyak goreng |
| 13 | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 1 saat ini? | Harga | per liter | no. 4 = Minyak goreng |
| 14 | *(disusun)* Merek minyak goreng kemasan bermerk 2 yang dicatat | Teks |  | no. 4 = Minyak goreng |
| 15 | *(disusun)* Berapa harga jual minyak goreng kemasan bermerk 2 saat ini? | Harga | per liter | no. 4 = Minyak goreng |
| 16 | *(disusun)* Merek mie instan 1 yang dicatat | Teks |  | no. 4 = Mie kering instan |
| 17 | *(disusun)* Berapa harga jual mie instan 1 saat ini? | Harga | per bungkus | no. 4 = Mie kering instan |
| 18 | *(disusun)* Merek mie instan 2 yang dicatat | Teks |  | no. 4 = Mie kering instan |
| 19 | *(disusun)* Berapa harga jual mie instan 2 saat ini? | Harga | per bungkus | no. 4 = Mie kering instan |
| 20 | *(disusun)* Merek susu bubuk instan 1 yang dicatat | Teks |  | no. 4 = Susu bubuk |
| 21 | *(disusun)* Berapa harga jual susu bubuk instan 1 saat ini? | Harga | per pack | no. 4 = Susu bubuk |
| 22 | *(disusun)* Merek susu bubuk instan 2 yang dicatat | Teks |  | no. 4 = Susu bubuk |
| 23 | *(disusun)* Berapa harga jual susu bubuk instan 2 saat ini? | Harga | per pack | no. 4 = Susu bubuk |
| 24 | *(disusun)* Berapa harga jual daging sapi kualitas 1 saat ini? | Harga | per kg / per ons | no. 4 = Daging sapi |
| 25 | *(disusun)* Berapa harga jual daging sapi kualitas 2 saat ini? | Harga | per kg / per ons | no. 4 = Daging sapi |
| 26 | *(disusun)* Berapa harga jual daging ayam ras segar saat ini? | Harga | per kg / per ons | no. 4 = Daging ayam ras |
| 27 | *(disusun)* Berapa harga jual telur ayam ras segar saat ini? | Harga | per kg / per ons | no. 4 = Telur ayam ras |
| 28 | *(disusun)* Berapa harga jual cabe merah besar segar saat ini? | Harga | per kg / per ons | no. 4 = Cabe merah |
| 29 | *(disusun)* Berapa harga jual cabe merah keriting segar saat ini? | Harga | per kg / per ons | no. 4 = Cabe merah |
| 30 | *(disusun)* Berapa harga jual cabe rawit hijau segar saat ini? | Harga | per kg / per ons | no. 4 = Cabe rawit |
| 31 | *(disusun)* Berapa harga jual cabe rawit merah segar saat ini? | Harga | per kg / per ons | no. 4 = Cabe rawit |
| 32 | *(disusun)* Berapa harga jual bawang merah ukuran sedang saat ini? | Harga | per kg / per ons | no. 4 = Bawang merah |
| 33 | *(disusun)* Berapa harga jual bawang putih ukuran sedang saat ini? | Harga | per kg / per ons | no. 4 = Bawang putih |
| 34 | *(disusun)* Berapa harga jual tomat segar saat ini? | Harga | per kg / per ons | no. 4 = Tomat |
| 35 | *(disusun)* Berapa harga jual wortel segar saat ini? | Harga | per kg / per ons | no. 4 = Wortel |
| 36 | *(disusun)* Berapa harga jual kentang segar saat ini? | Harga | per kg / per ons | no. 4 = Kentang |
| 37 | *(disusun)* Berapa harga jual kacang panjang segar saat ini? | Harga | per kg / per ons | no. 4 = Kacang panjang |
| 38 | *(disusun)* Berapa harga jual kangkung segar saat ini? | Harga | per kg / per ons | no. 4 = Kangkung |
| 39 | *(disusun)* Berapa harga jual bayam segar saat ini? | Harga | per kg / per ons | no. 4 = Bayam |
| 40 | *(disusun)* Berapa harga jual sawi hijau segar saat ini? | Harga | per kg / per ons | no. 4 = Sawi hijau |
| 41 | *(disusun)* Berapa harga jual tempe kuning bersih saat ini? | Harga | per kg / per ons | no. 4 = Tempe |
| 42 | *(disusun)* Berapa harga jual tahu mentah putih bersih saat ini? | Harga | per kg / per ons | no. 4 = Tahu mentah |
| 43 | *(disusun)* Berapa harga jual tahu mentah kuning bersih saat ini? | Harga | per kg / per ons | no. 4 = Tahu mentah |
| 44 | *(disusun)* Berapa harga jual kelapa sedang siap parut saat ini? | Harga | per butir | no. 4 = Kelapa |
| 45 | *(disusun)* Berapa harga jual jeruk lokal saat ini? | Harga | per kg / per ons | no. 4 = Jeruk |
| 46 | *(disusun)* Berapa harga jual jeruk impor saat ini? | Harga | per kg / per ons | no. 4 = Jeruk |
| 47 | *(disusun)* Berapa harga jual ikan bandeng sedang segar saat ini? | Harga | per kg / per ons | no. 4 = Ikan bandeng |
| 48 | *(disusun)* Berapa harga jual ikan kembung sedang segar saat ini? | Harga | per kg / per ons | no. 4 = Ikan kembung/gembung |
| 49 | *(disusun)* Berapa harga jual ikan mas sedang segar saat ini? | Harga | per kg / per ons | no. 4 = Ikan mas |
| 50 | *(disusun)* Berapa harga jual ikan tongkol sedang segar saat ini? | Harga | per kg / per ons | no. 4 = Ikan tongkol |
| 51 | *(disusun)* Berapa harga jual udang basah sedang segar saat ini? | Harga | per kg / per ons | no. 4 = Udang basah |
| 52 | *(disusun)* Berapa harga jual nasi rames saat ini? | Harga | porsi | no. 4 = Nasi |
| 53 | *(disusun)* Berapa harga jual nasi goreng biasa saat ini? | Harga | porsi | no. 4 = Nasi |
| 54 | *(disusun)* Berapa harga jual nasi goreng spesial saat ini? | Harga | porsi | no. 4 = Nasi |
| 55 | *(disusun)* Berapa harga jual mie rebus saat ini? | Harga | porsi | no. 4 = Mie |
| 56 | *(disusun)* Berapa harga jual mie bakso saat ini? | Harga | porsi | no. 4 = Mie |
| 57 | *(disusun)* Berapa harga jual mie ayam pangsit saat ini? | Harga | porsi | no. 4 = Mie |
| 58 | *(disusun)* Berapa harga jual ayam goreng paha ukuran sedang saat ini? | Harga | buah | no. 4 = Ayam goreng |
| 59 | *(disusun)* Berapa harga jual ayam goreng dada ukuran sedang saat ini? | Harga | buah | no. 4 = Ayam goreng |
| 60 | *(disusun)* Berapa harga jual gula pasir lokal saat ini? | Harga | per kg / per ons | no. 4 = Gula pasir |
| 61 | *(disusun)* Berapa harga jual gula pasir kualitas premium saat ini? | Harga | per kg / per ons | no. 4 = Gula pasir |
| 62 | *(disusun)* Berapa harga jual emas perhiasan 22 karat saat ini? | Harga | gram | no. 4 = Emas perhiasan |
| 63 | *(disusun)* Berapa harga jual emas perhiasan 24 karat saat ini? | Harga | gram | no. 4 = Emas perhiasan |
| 64 | *(disusun)* Merek roti manis 1 yang dicatat | Teks |  | no. 4 = Roti manis |
| 65 | *(disusun)* Berapa harga jual roti manis 1 saat ini? | Harga | buah | no. 4 = Roti manis |
| 66 | *(disusun)* Merek roti manis 2 yang dicatat | Teks |  | no. 4 = Roti manis |
| 67 | *(disusun)* Berapa harga jual roti manis 2 saat ini? | Harga | buah | no. 4 = Roti manis |
| 68 | *(disusun)* Merek kue basah 1 yang dicatat | Teks |  | no. 4 = Kue basah |
| 69 | *(disusun)* Berapa harga jual kue basah 1 saat ini? | Harga | buah | no. 4 = Kue basah |
| 70 | *(disusun)* Merek kue basah 2 yang dicatat | Teks |  | no. 4 = Kue basah |
| 71 | *(disusun)* Berapa harga jual kue basah 2 saat ini? | Harga | buah | no. 4 = Kue basah |
| 72 | *(disusun)* Merek air minum kemasan 1 yang dicatat | Teks |  | no. 4 = Air kemasan |
| 73 | *(disusun)* Berapa harga jual air minum kemasan 1 saat ini? | Harga | botol | no. 4 = Air kemasan |
| 74 | *(disusun)* Merek air minum kemasan 2 yang dicatat | Teks |  | no. 4 = Air kemasan |
| 75 | *(disusun)* Berapa harga jual air minum kemasan 2 saat ini? | Harga | botol | no. 4 = Air kemasan |
| 76 | *(disusun)* Merek detergen 1 yang dicatat | Teks |  | no. 4 = Sabun detergen bubuk |
| 77 | *(disusun)* Berapa harga jual detergen 1 saat ini? | Harga | per pack | no. 4 = Sabun detergen bubuk |
| 78 | *(disusun)* Merek detergen 2 yang dicatat | Teks |  | no. 4 = Sabun detergen bubuk |
| 79 | *(disusun)* Berapa harga jual detergen 2 saat ini? | Harga | per pack | no. 4 = Sabun detergen bubuk |
| 80 | *(disusun)* Merek shampo 1 yang dicatat | Teks |  | no. 4 = Shampo |
| 81 | *(disusun)* Berapa harga jual shampo 1 saat ini? | Harga | botol | no. 4 = Shampo |
| 82 | *(disusun)* Merek shampo 2 yang dicatat | Teks |  | no. 4 = Shampo |
| 83 | *(disusun)* Berapa harga jual shampo 2 saat ini? | Harga | botol | no. 4 = Shampo |
| 84 | *(disusun)* Merek popok bayi 1 yang dicatat | Teks |  | no. 4 = Popok bayi sekali pakai |
| 85 | *(disusun)* Berapa harga jual popok bayi 1 saat ini? | Harga | per pack | no. 4 = Popok bayi sekali pakai |
| 86 | *(disusun)* Merek popok bayi 2 yang dicatat | Teks |  | no. 4 = Popok bayi sekali pakai |
| 87 | *(disusun)* Berapa harga jual popok bayi 2 saat ini? | Harga | per pack | no. 4 = Popok bayi sekali pakai |
| 88 | *(disusun)* Merek kopi bubuk 1 yang dicatat | Teks |  | no. 4 = Kopi bubuk |
| 89 | *(disusun)* Berapa harga jual kopi bubuk 1 saat ini? | Harga | per pack | no. 4 = Kopi bubuk |
| 90 | *(disusun)* Merek kopi bubuk 2 yang dicatat | Teks |  | no. 4 = Kopi bubuk |
| 91 | *(disusun)* Berapa harga jual kopi bubuk 2 saat ini? | Harga | per pack | no. 4 = Kopi bubuk |
| 92 | *(disusun)* Merek pasta gigi 1 yang dicatat | Teks |  | no. 4 = Pasta gigi |
| 93 | *(disusun)* Berapa harga jual pasta gigi 1 saat ini? | Harga | buah | no. 4 = Pasta gigi |
| 94 | *(disusun)* Merek pasta gigi 2 yang dicatat | Teks |  | no. 4 = Pasta gigi |
| 95 | *(disusun)* Berapa harga jual pasta gigi 2 saat ini? | Harga | buah | no. 4 = Pasta gigi |
| 96 | *(disusun)* Merek sabun piring 1 yang dicatat | Teks |  | no. 4 = Sabun cair/cuci piring |
| 97 | *(disusun)* Berapa harga jual sabun piring 1 saat ini? | Harga | per pack | no. 4 = Sabun cair/cuci piring |
| 98 | *(disusun)* Merek sabun piring 2 yang dicatat | Teks |  | no. 4 = Sabun cair/cuci piring |
| 99 | *(disusun)* Berapa harga jual sabun piring 2 saat ini? | Harga | per pack | no. 4 = Sabun cair/cuci piring |
| 100 | *(disusun)* Merek pengharum cucian 1 yang dicatat | Teks |  | no. 4 = Pengharum cucian/pelembut |
| 101 | *(disusun)* Berapa harga jual pengharum cucian 1 saat ini? | Harga | per pack | no. 4 = Pengharum cucian/pelembut |
| 102 | *(disusun)* Merek pengharum cucian 2 yang dicatat | Teks |  | no. 4 = Pengharum cucian/pelembut |
| 103 | *(disusun)* Berapa harga jual pengharum cucian 2 saat ini? | Harga | per pack | no. 4 = Pengharum cucian/pelembut |
| 104 | *(disusun)* Merek sabun mandi 1 yang dicatat | Teks |  | no. 4 = Sabun mandi cair |
| 105 | *(disusun)* Berapa harga jual sabun mandi 1 saat ini? | Harga | botol | no. 4 = Sabun mandi cair |
| 106 | *(disusun)* Merek sabun mandi 2 yang dicatat | Teks |  | no. 4 = Sabun mandi cair |
| 107 | *(disusun)* Berapa harga jual sabun mandi 2 saat ini? | Harga | botol | no. 4 = Sabun mandi cair |
| 108 | *(disusun)* Merek biskuit 1 yang dicatat | Teks |  | no. 4 = Biskuit |
| 109 | *(disusun)* Berapa harga jual biskuit 1 saat ini? | Harga | per bungkus | no. 4 = Biskuit |
| 110 | *(disusun)* Merek biskuit 2 yang dicatat | Teks |  | no. 4 = Biskuit |
| 111 | *(disusun)* Berapa harga jual biskuit 2 saat ini? | Harga | per bungkus | no. 4 = Biskuit |
| 112 | *(disusun)* Merek pembalut 1 yang dicatat | Teks |  | no. 4 = Pembalut wanita |
| 113 | *(disusun)* Berapa harga jual pembalut 1 saat ini? | Harga | per pack | no. 4 = Pembalut wanita |
| 114 | *(disusun)* Merek pembalut 2 yang dicatat | Teks |  | no. 4 = Pembalut wanita |
| 115 | *(disusun)* Berapa harga jual pembalut 2 saat ini? | Harga | per pack | no. 4 = Pembalut wanita |
| 116 | *(disusun)* Berapa harga jual pasir beton saat ini? | Harga | m3 | no. 4 = Pasir |
| 117 | *(disusun)* Berapa harga jual pasir pasang saat ini? | Harga | m3 | no. 4 = Pasir |
| 118 | *(disusun)* Berapa harga jual batu bata ukuran sedang saat ini? | Harga | biji | no. 4 = Batu bata/batu tela |
| 119 | *(disusun)* Berapa harga jual besi beton ukuran 12 mm saat ini? | Harga | batang | no. 4 = Besi beton |
| 120 | *(disusun)* Berapa harga jual besi beton ukuran 8 mm saat ini? | Harga | batang | no. 4 = Besi beton |
| 121 | *(disusun)* Merek semen lokal yang dicatat | Teks |  | no. 4 = Semen |
| 122 | *(disusun)* Berapa harga jual semen lokal saat ini? | Harga | sak | no. 4 = Semen |
| 123 | *(disusun)* Merek cat tembok kualitas interior yang dicatat | Teks |  | no. 4 = Cat tembok |
| 124 | *(disusun)* Berapa harga jual cat tembok kualitas interior saat ini? | Harga | kaleng | no. 4 = Cat tembok |
| 125 | *(disusun)* Merek cat tembok kualitas eksterior yang dicatat | Teks |  | no. 4 = Cat tembok |
| 126 | *(disusun)* Berapa harga jual cat tembok kualitas eksterior saat ini? | Harga | kaleng | no. 4 = Cat tembok |
| 127 | *(disusun)* Berapa harga jual angkutan antar kota trayek 1 saat ini? | Harga | tiket | no. 4 = Angkutan antar kota |
| 128 | *(disusun)* Berapa harga jual angkutan antar kota trayek 2 saat ini? | Harga | tiket | no. 4 = Angkutan antar kota |
| 129 | *(disusun)* Berapa harga jual angkutan antar kota trayek 3 saat ini? | Harga | tiket | no. 4 = Angkutan antar kota |
| 130 | *(disusun)* Berapa harga jual angkutan antar kota trayek 4 saat ini? | Harga | tiket | no. 4 = Angkutan antar kota |
| 131 | *(disusun)* Berapa harga jual angkutan antar kota trayek 5 saat ini? | Harga | tiket | no. 4 = Angkutan antar kota |
| 132 | *(disusun)* Berapa harga jual minyak tanah saat ini? | Harga | per liter | no. 4 = Bahan bakar rumah tangga |
| 133 | *(disusun)* Berapa harga jual gas elpiji ukuran 12 kg saat ini? | Harga | per tabung | no. 4 = Bahan bakar rumah tangga |
| 134 | *(disusun)* Berapa harga jual gas elpiji ukuran 3 kg saat ini? | Harga | per tabung | no. 4 = Bahan bakar rumah tangga |
| 135 | *(disusun)* Merek rokok kretek 1 yang dicatat | Teks |  | no. 4 = Rokok kretek |
| 136 | *(disusun)* Berapa harga jual rokok kretek 1 saat ini? | Harga | per bungkus | no. 4 = Rokok kretek |
| 137 | *(disusun)* Merek rokok kretek 2 yang dicatat | Teks |  | no. 4 = Rokok kretek |
| 138 | *(disusun)* Berapa harga jual rokok kretek 2 saat ini? | Harga | per bungkus | no. 4 = Rokok kretek |
| 139 | *(disusun)* Merek rokok kretek filter 1 yang dicatat | Teks |  | no. 4 = Rokok kretek filter |
| 140 | *(disusun)* Berapa harga jual rokok kretek filter 1 saat ini? | Harga | per bungkus | no. 4 = Rokok kretek filter |
| 141 | *(disusun)* Merek rokok kretek filter 2 yang dicatat | Teks |  | no. 4 = Rokok kretek filter |
| 142 | *(disusun)* Berapa harga jual rokok kretek filter 2 saat ini? | Harga | per bungkus | no. 4 = Rokok kretek filter |
| 143 | *(disusun)* Berapa harga jual bensin Pertamax saat ini? | Harga | per liter | no. 4 = Bensin |
| 144 | *(disusun)* Berapa harga jual bensin Pertalite saat ini? | Harga | per liter | no. 4 = Bensin |
| 145 | *(disusun)* Berapa harga jual tarif air PAM rumah tangga Gol. A.III (>20 m³) saat ini? | Harga | m3air | no. 4 = Tarip air minum PAM |
| 146 | *(disusun)* Berapa harga jual tarif air PAM rumah tangga Gol. A.III (11-20 m³) saat ini? | Harga | m3air | no. 4 = Tarip air minum PAM |
| 147 | *(disusun)* Berapa harga jual angkutan dalam kota trayek 1 saat ini? | Harga | tiket | no. 4 = Angkutan dalam kota |
| 148 | *(disusun)* Berapa harga jual angkutan dalam kota trayek 2 saat ini? | Harga | tiket | no. 4 = Angkutan dalam kota |
| 149 | *(disusun)* Berapa harga jual angkutan dalam kota trayek 3 saat ini? | Harga | tiket | no. 4 = Angkutan dalam kota |
| 150 | *(disusun)* Berapa harga jual angkutan dalam kota trayek 4 saat ini? | Harga | tiket | no. 4 = Angkutan dalam kota |
| 151 | *(disusun)* Berapa harga jual angkutan dalam kota trayek 5 saat ini? | Harga | tiket | no. 4 = Angkutan dalam kota |
| 152 | *(disusun)* Berapa harga jual angkutan udara rute 1 saat ini? | Harga | tiket | no. 4 = Angkutan udara |
| 153 | *(disusun)* Berapa harga jual angkutan udara rute 2 saat ini? | Harga | tiket | no. 4 = Angkutan udara |
| 154 | *(disusun)* Berapa harga jual angkutan udara rute 3 saat ini? | Harga | tiket | no. 4 = Angkutan udara |
| 155 | *(disusun)* Berapa harga jual angkutan udara rute 4 saat ini? | Harga | tiket | no. 4 = Angkutan udara |
| 156 | *(disusun)* Berapa harga jual angkutan udara rute 5 saat ini? | Harga | tiket | no. 4 = Angkutan udara |
| 157 | *(disusun)* Berapa harga jual angkutan udara rute 6 saat ini? | Harga | tiket | no. 4 = Angkutan udara |

---

## 6. Survei Penjualan Eceran

**Sumber:** Kuesioner SPE 2026.

**Responden:** Pengecer (supermarket, minimarket, toko) · **Frekuensi:** Bulanan · **Periode:** November 2026 (dibandingkan Oktober 2026)

Seluruh pertanyaan. Bulan pada kuesioner (Januari/Februari 2026) disesuaikan ke periode simulasi: realisasi November 2026, perkiraan Desember 2026. Perincian penjualan hanya untuk kelompok barang yang dijual responden.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama Perusahaan | Teks |  |  |
| 2 | Alamat (dan kode pos) | Teks |  |  |
| 3 | Nama Pejabat yang Menjawab | Teks |  |  |
| 4 | Jabatan | Teks |  |  |
| 5 | Nomor Telepon | Teks |  |  |
| 6 | Nomor Faksimili | Teks |  |  |
| 7 | Alamat Email | Teks |  |  |
| 8 | No. NPWP (opsional) | Teks |  |  |
| 9 | Berapakah Total Omset Penjualan Perusahaan Saudara? (November 2026, juta Rupiah) | Angka | Rp juta |  |
| 10 | Berapakah Total Omset Penjualan Perusahaan Saudara? (Desember 2026, angka perkiraan, juta Rupiah) | Angka | Rp juta |  |
| 11 | *(disusun)* Perincian total penjualan: kelompok barang apa saja yang dijual perusahaan Saudara? (hanya kelompok ini yang dirinci) | Pilihan ganda | Kendaraan / Suku cadang dan aksesori / Makanan, minuman, dan tembakau / Bahan bakar kendaraan bermotor / Peralatan informasi dan komunikasi / Perlengkapan rumah tangga lainnya / Barang budaya dan rekreasi / Sandang / Barang lainnya |  |
| 12 | *(disusun)* Perincian total penjualan mobil November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Kendaraan |
| 13 | *(disusun)* Alasan kenaikan/penurunan penjualan mobil November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Kendaraan |
| 14 | *(disusun)* Perincian total penjualan mobil Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Kendaraan |
| 15 | *(disusun)* Alasan kenaikan/penurunan penjualan mobil Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Kendaraan |
| 16 | *(disusun)* Perincian total penjualan motor November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Kendaraan |
| 17 | *(disusun)* Alasan kenaikan/penurunan penjualan motor November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Kendaraan |
| 18 | *(disusun)* Perincian total penjualan motor Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Kendaraan |
| 19 | *(disusun)* Alasan kenaikan/penurunan penjualan motor Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Kendaraan |
| 20 | *(disusun)* Perincian total penjualan suku cadang dan aksesori mobil November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Suku cadang dan aksesori |
| 21 | *(disusun)* Alasan kenaikan/penurunan penjualan suku cadang dan aksesori mobil November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Suku cadang dan aksesori |
| 22 | *(disusun)* Perincian total penjualan suku cadang dan aksesori mobil Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Suku cadang dan aksesori |
| 23 | *(disusun)* Alasan kenaikan/penurunan penjualan suku cadang dan aksesori mobil Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Suku cadang dan aksesori |
| 24 | *(disusun)* Perincian total penjualan suku cadang dan aksesori motor November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Suku cadang dan aksesori |
| 25 | *(disusun)* Alasan kenaikan/penurunan penjualan suku cadang dan aksesori motor November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Suku cadang dan aksesori |
| 26 | *(disusun)* Perincian total penjualan suku cadang dan aksesori motor Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Suku cadang dan aksesori |
| 27 | *(disusun)* Alasan kenaikan/penurunan penjualan suku cadang dan aksesori motor Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Suku cadang dan aksesori |
| 28 | *(disusun)* Perincian total penjualan bahan makanan November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Makanan, minuman, dan tembakau |
| 29 | *(disusun)* Alasan kenaikan/penurunan penjualan bahan makanan November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Makanan, minuman, dan tembakau |
| 30 | *(disusun)* Perincian total penjualan bahan makanan Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Makanan, minuman, dan tembakau |
| 31 | *(disusun)* Alasan kenaikan/penurunan penjualan bahan makanan Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Makanan, minuman, dan tembakau |
| 32 | *(disusun)* Perincian total penjualan makanan jadi November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Makanan, minuman, dan tembakau |
| 33 | *(disusun)* Alasan kenaikan/penurunan penjualan makanan jadi November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Makanan, minuman, dan tembakau |
| 34 | *(disusun)* Perincian total penjualan makanan jadi Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Makanan, minuman, dan tembakau |
| 35 | *(disusun)* Alasan kenaikan/penurunan penjualan makanan jadi Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Makanan, minuman, dan tembakau |
| 36 | *(disusun)* Perincian total penjualan minuman November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Makanan, minuman, dan tembakau |
| 37 | *(disusun)* Alasan kenaikan/penurunan penjualan minuman November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Makanan, minuman, dan tembakau |
| 38 | *(disusun)* Perincian total penjualan minuman Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Makanan, minuman, dan tembakau |
| 39 | *(disusun)* Alasan kenaikan/penurunan penjualan minuman Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Makanan, minuman, dan tembakau |
| 40 | *(disusun)* Perincian total penjualan tembakau November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Makanan, minuman, dan tembakau |
| 41 | *(disusun)* Alasan kenaikan/penurunan penjualan tembakau November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Makanan, minuman, dan tembakau |
| 42 | *(disusun)* Perincian total penjualan tembakau Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Makanan, minuman, dan tembakau |
| 43 | *(disusun)* Alasan kenaikan/penurunan penjualan tembakau Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Makanan, minuman, dan tembakau |
| 44 | *(disusun)* Perincian total penjualan bbm: dexlite dan pertamina dex November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 45 | *(disusun)* Alasan kenaikan/penurunan penjualan bbm: dexlite dan pertamina dex November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 46 | *(disusun)* Perincian total penjualan bbm: dexlite dan pertamina dex Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 47 | *(disusun)* Alasan kenaikan/penurunan penjualan bbm: dexlite dan pertamina dex Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 48 | *(disusun)* Perincian total penjualan bbm: pertamax (termasuk pertamax turbo dan green) November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 49 | *(disusun)* Alasan kenaikan/penurunan penjualan bbm: pertamax (termasuk pertamax turbo dan green) November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 50 | *(disusun)* Perincian total penjualan bbm: pertamax (termasuk pertamax turbo dan green) Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 51 | *(disusun)* Alasan kenaikan/penurunan penjualan bbm: pertamax (termasuk pertamax turbo dan green) Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 52 | *(disusun)* Perincian total penjualan bbm: solar November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 53 | *(disusun)* Alasan kenaikan/penurunan penjualan bbm: solar November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 54 | *(disusun)* Perincian total penjualan bbm: solar Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 55 | *(disusun)* Alasan kenaikan/penurunan penjualan bbm: solar Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 56 | *(disusun)* Perincian total penjualan bbm: pertalite November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 57 | *(disusun)* Alasan kenaikan/penurunan penjualan bbm: pertalite November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 58 | *(disusun)* Perincian total penjualan bbm: pertalite Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 59 | *(disusun)* Alasan kenaikan/penurunan penjualan bbm: pertalite Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 60 | *(disusun)* Perincian total penjualan minyak pelumas November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 61 | *(disusun)* Alasan kenaikan/penurunan penjualan minyak pelumas November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 62 | *(disusun)* Perincian total penjualan minyak pelumas Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Bahan bakar kendaraan bermotor |
| 63 | *(disusun)* Alasan kenaikan/penurunan penjualan minyak pelumas Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Bahan bakar kendaraan bermotor |
| 64 | *(disusun)* Perincian total penjualan elektronik (audio/video) November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Peralatan informasi dan komunikasi |
| 65 | *(disusun)* Alasan kenaikan/penurunan penjualan elektronik (audio/video) November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Peralatan informasi dan komunikasi |
| 66 | *(disusun)* Perincian total penjualan elektronik (audio/video) Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Peralatan informasi dan komunikasi |
| 67 | *(disusun)* Alasan kenaikan/penurunan penjualan elektronik (audio/video) Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Peralatan informasi dan komunikasi |
| 68 | *(disusun)* Perincian total penjualan komputer dan perlengkapannya November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Peralatan informasi dan komunikasi |
| 69 | *(disusun)* Alasan kenaikan/penurunan penjualan komputer dan perlengkapannya November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Peralatan informasi dan komunikasi |
| 70 | *(disusun)* Perincian total penjualan komputer dan perlengkapannya Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Peralatan informasi dan komunikasi |
| 71 | *(disusun)* Alasan kenaikan/penurunan penjualan komputer dan perlengkapannya Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Peralatan informasi dan komunikasi |
| 72 | *(disusun)* Perincian total penjualan perlengkapan telekomunikasi November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Peralatan informasi dan komunikasi |
| 73 | *(disusun)* Alasan kenaikan/penurunan penjualan perlengkapan telekomunikasi November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Peralatan informasi dan komunikasi |
| 74 | *(disusun)* Perincian total penjualan perlengkapan telekomunikasi Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Peralatan informasi dan komunikasi |
| 75 | *(disusun)* Alasan kenaikan/penurunan penjualan perlengkapan telekomunikasi Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Peralatan informasi dan komunikasi |
| 76 | *(disusun)* Perincian total penjualan penjualan voucher dan paket data November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Peralatan informasi dan komunikasi |
| 77 | *(disusun)* Alasan kenaikan/penurunan penjualan penjualan voucher dan paket data November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Peralatan informasi dan komunikasi |
| 78 | *(disusun)* Perincian total penjualan penjualan voucher dan paket data Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Peralatan informasi dan komunikasi |
| 79 | *(disusun)* Alasan kenaikan/penurunan penjualan penjualan voucher dan paket data Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Peralatan informasi dan komunikasi |
| 80 | *(disusun)* Perincian total penjualan semen November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 81 | *(disusun)* Alasan kenaikan/penurunan penjualan semen November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 82 | *(disusun)* Perincian total penjualan semen Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 83 | *(disusun)* Alasan kenaikan/penurunan penjualan semen Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 84 | *(disusun)* Perincian total penjualan pasir November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 85 | *(disusun)* Alasan kenaikan/penurunan penjualan pasir November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 86 | *(disusun)* Perincian total penjualan pasir Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 87 | *(disusun)* Alasan kenaikan/penurunan penjualan pasir Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 88 | *(disusun)* Perincian total penjualan bahan konstruksi dari logam November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 89 | *(disusun)* Alasan kenaikan/penurunan penjualan bahan konstruksi dari logam November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 90 | *(disusun)* Perincian total penjualan bahan konstruksi dari logam Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 91 | *(disusun)* Alasan kenaikan/penurunan penjualan bahan konstruksi dari logam Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 92 | *(disusun)* Perincian total penjualan bahan konstruksi dari kayu November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 93 | *(disusun)* Alasan kenaikan/penurunan penjualan bahan konstruksi dari kayu November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 94 | *(disusun)* Perincian total penjualan bahan konstruksi dari kayu Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 95 | *(disusun)* Alasan kenaikan/penurunan penjualan bahan konstruksi dari kayu Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 96 | *(disusun)* Perincian total penjualan bahan konstruksi dari tanah liat, semen, pasir, dan kapur November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 97 | *(disusun)* Alasan kenaikan/penurunan penjualan bahan konstruksi dari tanah liat, semen, pasir, dan kapur November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 98 | *(disusun)* Perincian total penjualan bahan konstruksi dari tanah liat, semen, pasir, dan kapur Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 99 | *(disusun)* Alasan kenaikan/penurunan penjualan bahan konstruksi dari tanah liat, semen, pasir, dan kapur Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 100 | *(disusun)* Perincian total penjualan perlengkapan konstruksi November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 101 | *(disusun)* Alasan kenaikan/penurunan penjualan perlengkapan konstruksi November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 102 | *(disusun)* Perincian total penjualan perlengkapan konstruksi Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 103 | *(disusun)* Alasan kenaikan/penurunan penjualan perlengkapan konstruksi Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 104 | *(disusun)* Perincian total penjualan meubel November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 105 | *(disusun)* Alasan kenaikan/penurunan penjualan meubel November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 106 | *(disusun)* Perincian total penjualan meubel Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 107 | *(disusun)* Alasan kenaikan/penurunan penjualan meubel Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 108 | *(disusun)* Perincian total penjualan elektronik (selain audio/video) November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 109 | *(disusun)* Alasan kenaikan/penurunan penjualan elektronik (selain audio/video) November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 110 | *(disusun)* Perincian total penjualan elektronik (selain audio/video) Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 111 | *(disusun)* Alasan kenaikan/penurunan penjualan elektronik (selain audio/video) Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 112 | *(disusun)* Perincian total penjualan perabot rumah tangga November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 113 | *(disusun)* Alasan kenaikan/penurunan penjualan perabot rumah tangga November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 114 | *(disusun)* Perincian total penjualan perabot rumah tangga Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 115 | *(disusun)* Alasan kenaikan/penurunan penjualan perabot rumah tangga Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 116 | *(disusun)* Perincian total penjualan tekstil November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 117 | *(disusun)* Alasan kenaikan/penurunan penjualan tekstil November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 118 | *(disusun)* Perincian total penjualan tekstil Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Perlengkapan rumah tangga lainnya |
| 119 | *(disusun)* Alasan kenaikan/penurunan penjualan tekstil Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Perlengkapan rumah tangga lainnya |
| 120 | *(disusun)* Perincian total penjualan mainan anak-anak November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Barang budaya dan rekreasi |
| 121 | *(disusun)* Alasan kenaikan/penurunan penjualan mainan anak-anak November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang budaya dan rekreasi |
| 122 | *(disusun)* Perincian total penjualan mainan anak-anak Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Barang budaya dan rekreasi |
| 123 | *(disusun)* Alasan kenaikan/penurunan penjualan mainan anak-anak Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang budaya dan rekreasi |
| 124 | *(disusun)* Perincian total penjualan kertas, karton, cetakan (termasuk majalah) November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Barang budaya dan rekreasi |
| 125 | *(disusun)* Alasan kenaikan/penurunan penjualan kertas, karton, cetakan (termasuk majalah) November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang budaya dan rekreasi |
| 126 | *(disusun)* Perincian total penjualan kertas, karton, cetakan (termasuk majalah) Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Barang budaya dan rekreasi |
| 127 | *(disusun)* Alasan kenaikan/penurunan penjualan kertas, karton, cetakan (termasuk majalah) Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang budaya dan rekreasi |
| 128 | *(disusun)* Perincian total penjualan alat tulis November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Barang budaya dan rekreasi |
| 129 | *(disusun)* Alasan kenaikan/penurunan penjualan alat tulis November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang budaya dan rekreasi |
| 130 | *(disusun)* Perincian total penjualan alat tulis Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Barang budaya dan rekreasi |
| 131 | *(disusun)* Alasan kenaikan/penurunan penjualan alat tulis Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang budaya dan rekreasi |
| 132 | *(disusun)* Perincian total penjualan alat olahraga November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Barang budaya dan rekreasi |
| 133 | *(disusun)* Alasan kenaikan/penurunan penjualan alat olahraga November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang budaya dan rekreasi |
| 134 | *(disusun)* Perincian total penjualan alat olahraga Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Barang budaya dan rekreasi |
| 135 | *(disusun)* Alasan kenaikan/penurunan penjualan alat olahraga Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang budaya dan rekreasi |
| 136 | *(disusun)* Perincian total penjualan pakaian jadi November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Sandang |
| 137 | *(disusun)* Alasan kenaikan/penurunan penjualan pakaian jadi November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Sandang |
| 138 | *(disusun)* Perincian total penjualan pakaian jadi Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Sandang |
| 139 | *(disusun)* Alasan kenaikan/penurunan penjualan pakaian jadi Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Sandang |
| 140 | *(disusun)* Perincian total penjualan alas kaki dan perlengkapannya November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Sandang |
| 141 | *(disusun)* Alasan kenaikan/penurunan penjualan alas kaki dan perlengkapannya November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Sandang |
| 142 | *(disusun)* Perincian total penjualan alas kaki dan perlengkapannya Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Sandang |
| 143 | *(disusun)* Alasan kenaikan/penurunan penjualan alas kaki dan perlengkapannya Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Sandang |
| 144 | *(disusun)* Perincian total penjualan kacamata, perhiasan, jam November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Sandang |
| 145 | *(disusun)* Alasan kenaikan/penurunan penjualan kacamata, perhiasan, jam November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Sandang |
| 146 | *(disusun)* Perincian total penjualan kacamata, perhiasan, jam Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Sandang |
| 147 | *(disusun)* Alasan kenaikan/penurunan penjualan kacamata, perhiasan, jam Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Sandang |
| 148 | *(disusun)* Perincian total penjualan tas, dompet, koper, ransel November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Sandang |
| 149 | *(disusun)* Alasan kenaikan/penurunan penjualan tas, dompet, koper, ransel November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Sandang |
| 150 | *(disusun)* Perincian total penjualan tas, dompet, koper, ransel Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Sandang |
| 151 | *(disusun)* Alasan kenaikan/penurunan penjualan tas, dompet, koper, ransel Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Sandang |
| 152 | *(disusun)* Perincian total penjualan farmasi November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Barang lainnya |
| 153 | *(disusun)* Alasan kenaikan/penurunan penjualan farmasi November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang lainnya |
| 154 | *(disusun)* Perincian total penjualan farmasi Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Barang lainnya |
| 155 | *(disusun)* Alasan kenaikan/penurunan penjualan farmasi Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang lainnya |
| 156 | *(disusun)* Perincian total penjualan kosmetik November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Barang lainnya |
| 157 | *(disusun)* Alasan kenaikan/penurunan penjualan kosmetik November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang lainnya |
| 158 | *(disusun)* Perincian total penjualan kosmetik Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Barang lainnya |
| 159 | *(disusun)* Alasan kenaikan/penurunan penjualan kosmetik Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang lainnya |
| 160 | *(disusun)* Perincian total penjualan elpiji untuk rumah tangga November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Barang lainnya |
| 161 | *(disusun)* Alasan kenaikan/penurunan penjualan elpiji untuk rumah tangga November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang lainnya |
| 162 | *(disusun)* Perincian total penjualan elpiji untuk rumah tangga Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Barang lainnya |
| 163 | *(disusun)* Alasan kenaikan/penurunan penjualan elpiji untuk rumah tangga Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang lainnya |
| 164 | *(disusun)* Perincian total penjualan barang kimia untuk rumah tangga November 2026 (juta Rupiah) | Angka | Rp juta | no. 11 = Barang lainnya |
| 165 | *(disusun)* Alasan kenaikan/penurunan penjualan barang kimia untuk rumah tangga November 2026 | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang lainnya |
| 166 | *(disusun)* Perincian total penjualan barang kimia untuk rumah tangga Desember 2026 (angka perkiraan, juta Rupiah) | Angka | Rp juta | no. 11 = Barang lainnya |
| 167 | *(disusun)* Alasan kenaikan/penurunan penjualan barang kimia untuk rumah tangga Desember 2026 (perkiraan) | Pilihan | Tidak ada perubahan / Naik: Permintaan luar negeri meningkat / Naik: Permintaan dalam negeri meningkat / Naik: Musim liburan sekolah / Naik: Musim puasa dan persiapan lebaran / Naik: Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Naik: Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Naik: Banyaknya program diskon / Naik: Keadaan musim/cuaca yang mendukung / Naik: Distribusi lancar / Naik: Lain-lain sebutkan / Turun: Permintaan luar negeri menurun / Turun: Permintaan dalam negeri menurun / Turun: Musim ujian sekolah / Turun: Berakhirnya program diskon / Turun: Keadaan musim/cuaca yang tidak mendukung / Turun: Distribusi kurang lancar / Turun: Persaingan dengan produk lain / Turun: Kekurangan pasokan / Turun: Lain-lain sebutkan | no. 11 = Barang lainnya |
| 168 | Bagaimana ekspektasi Saudara mengenai rata-rata Total Penjualan Saudara dalam 3 bulan mendatang (bulan Februari 2027 dibandingkan dengan bulan November 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 169 | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini / Rata-rata Total Penjualan tidak mengalami perubahan/tetap / Rata-rata Total Penjualan menurun sama dengan penurunan saat ini | no. 168 = Tetap |
| 170 | *(disusun)* Berapa persen kenaikan/penurunan rata-rata Total Penjualan tersebut? | Persen | % | no. 168 = Naik / Turun atau no. 169 = Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini / Rata-rata Total Penjualan menurun sama dengan penurunan saat ini |
| 171 | Apabila jawaban Saudara naik, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Permintaan luar negeri meningkat / Permintaan dalam negeri meningkat / Musim liburan sekolah / Musim puasa dan persiapan lebaran / Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Banyaknya program diskon / Keadaan musim/cuaca yang mendukung / Distribusi lancar / Lain-lain sebutkan | no. 168 = Naik atau no. 169 = Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini |
| 172 | Apabila jawaban Saudara turun, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Permintaan luar negeri menurun / Permintaan dalam negeri menurun / Musim ujian sekolah / Berakhirnya program diskon / Keadaan musim/cuaca yang tidak mendukung / Distribusi kurang lancar / Persaingan dengan produk lain / Kekurangan pasokan / Lain-lain sebutkan | no. 168 = Turun atau no. 169 = Rata-rata Total Penjualan menurun sama dengan penurunan saat ini |
| 173 | Bagaimana ekspektasi Saudara mengenai rata-rata Total Penjualan Saudara dalam 6 bulan mendatang (bulan Mei 2027 dibandingkan dengan bulan November 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 174 | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini / Rata-rata Total Penjualan tidak mengalami perubahan/tetap / Rata-rata Total Penjualan menurun sama dengan penurunan saat ini | no. 173 = Tetap |
| 175 | *(disusun)* Berapa persen kenaikan/penurunan rata-rata Total Penjualan tersebut? | Persen | % | no. 173 = Naik / Turun atau no. 174 = Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini / Rata-rata Total Penjualan menurun sama dengan penurunan saat ini |
| 176 | Apabila jawaban Saudara naik, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Permintaan luar negeri meningkat / Permintaan dalam negeri meningkat / Musim liburan sekolah / Musim puasa dan persiapan lebaran / Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll / Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll) / Banyaknya program diskon / Keadaan musim/cuaca yang mendukung / Distribusi lancar / Lain-lain sebutkan | no. 173 = Naik atau no. 174 = Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini |
| 177 | Apabila jawaban Saudara turun, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Permintaan luar negeri menurun / Permintaan dalam negeri menurun / Musim ujian sekolah / Berakhirnya program diskon / Keadaan musim/cuaca yang tidak mendukung / Distribusi kurang lancar / Persaingan dengan produk lain / Kekurangan pasokan / Lain-lain sebutkan | no. 173 = Turun atau no. 174 = Rata-rata Total Penjualan menurun sama dengan penurunan saat ini |
| 178 | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 3 bulan mendatang (bulan Februari 2027 dibandingkan dengan bulan November 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 179 | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tidak ada perubahan harga (inflasi/deflasi) / Tingkat deflasi sama dengan penurunan saat ini | no. 178 = Tetap |
| 180 | *(disusun)* Berapa persen inflasi/deflasi tersebut? | Persen | % | no. 178 = Naik / Turun atau no. 179 = Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tingkat deflasi sama dengan penurunan saat ini |
| 181 | Apabila jawaban Saudara naik, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Ketersediaan barang/jasa akan berkurang / Dampak kenaikan harga BBM / Dampak kenaikan TTL (Tarif Tenaga Listrik) / Dampak kenaikan LPG / Distribusi barang terganggu / Suku bunga akan meningkat / Kurs Rupiah akan melemah (Dollar akan meningkat) / Pengaruh hari raya keagamaan, tahun baru / Pengaruh tahun ajaran baru / Lain-lain sebutkan | no. 178 = Naik atau no. 179 = Tingkat inflasi meningkat sama dengan kenaikan saat ini |
| 182 | Apabila jawaban Saudara turun, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Barang/jasa akan tersedia secara cukup / Dampak penurunan harga BBM / Dampak penurunan TTL (Tarif Tenaga Listrik) / Dampak penurunan LPG / Distribusi barang semakin lancar / Suku bunga akan menurun / Kurs Rupiah akan meningkat (Dollar akan melemah) / Telah berlalunya hari raya keagamaan, tahun baru / Lain-lain sebutkan | no. 178 = Turun atau no. 179 = Tingkat deflasi sama dengan penurunan saat ini |
| 183 | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 6 bulan mendatang (bulan Mei 2027 dibandingkan dengan bulan November 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 184 | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tidak ada perubahan harga (inflasi/deflasi) / Tingkat deflasi sama dengan penurunan saat ini | no. 183 = Tetap |
| 185 | *(disusun)* Berapa persen inflasi/deflasi tersebut? | Persen | % | no. 183 = Naik / Turun atau no. 184 = Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tingkat deflasi sama dengan penurunan saat ini |
| 186 | Apabila jawaban Saudara naik, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Ketersediaan barang/jasa akan berkurang / Dampak kenaikan harga BBM / Dampak kenaikan TTL (Tarif Tenaga Listrik) / Dampak kenaikan LPG / Distribusi barang terganggu / Suku bunga akan meningkat / Kurs Rupiah akan melemah (Dollar akan meningkat) / Pengaruh hari raya keagamaan, tahun baru / Pengaruh tahun ajaran baru / Lain-lain sebutkan | no. 183 = Naik atau no. 184 = Tingkat inflasi meningkat sama dengan kenaikan saat ini |
| 187 | Apabila jawaban Saudara turun, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Barang/jasa akan tersedia secara cukup / Dampak penurunan harga BBM / Dampak penurunan TTL (Tarif Tenaga Listrik) / Dampak penurunan LPG / Distribusi barang semakin lancar / Suku bunga akan menurun / Kurs Rupiah akan meningkat (Dollar akan melemah) / Telah berlalunya hari raya keagamaan, tahun baru / Lain-lain sebutkan | no. 183 = Turun atau no. 184 = Tingkat deflasi sama dengan penurunan saat ini |
| 188 | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 12 bulan mendatang (bulan November 2027 dibandingkan dengan bulan November 2026)? | Pilihan | Naik / Tetap / Turun |  |
| 189 | Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja) | Pilihan | Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tidak ada perubahan harga (inflasi/deflasi) / Tingkat deflasi sama dengan penurunan saat ini | no. 188 = Tetap |
| 190 | *(disusun)* Berapa persen inflasi/deflasi tersebut? | Persen | % | no. 188 = Naik / Turun atau no. 189 = Tingkat inflasi meningkat sama dengan kenaikan saat ini / Tingkat deflasi sama dengan penurunan saat ini |
| 191 | Apabila jawaban Saudara naik, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Ketersediaan barang/jasa akan berkurang / Dampak kenaikan harga BBM / Dampak kenaikan TTL (Tarif Tenaga Listrik) / Dampak kenaikan LPG / Distribusi barang terganggu / Suku bunga akan meningkat / Kurs Rupiah akan melemah (Dollar akan meningkat) / Pengaruh hari raya keagamaan, tahun baru / Pengaruh tahun ajaran baru / Lain-lain sebutkan | no. 188 = Naik atau no. 189 = Tingkat inflasi meningkat sama dengan kenaikan saat ini |
| 192 | Apabila jawaban Saudara turun, sebutkan alasannya (jawaban dapat lebih dari satu) | Pilihan ganda | Barang/jasa akan tersedia secara cukup / Dampak penurunan harga BBM / Dampak penurunan TTL (Tarif Tenaga Listrik) / Dampak penurunan LPG / Distribusi barang semakin lancar / Suku bunga akan menurun / Kurs Rupiah akan meningkat (Dollar akan melemah) / Telah berlalunya hari raya keagamaan, tahun baru / Lain-lain sebutkan | no. 188 = Turun atau no. 189 = Tingkat deflasi sama dengan penurunan saat ini |
| 193 | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum selama setahun yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK)? Akhir tahun 2025 (Keterangan: inflasi nasional 2023 2,61% yoy, 2024 1,57% yoy, dan 2025 target 2,5% ±1 yoy) | Persen | % |  |
| 194 | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum selama setahun yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK)? Akhir tahun 2026 (Keterangan: inflasi nasional 2023 2,61% yoy, 2024 1,57% yoy, dan 2025 target 2,5% ±1 yoy) | Persen | % |  |
| 195 | Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum selama setahun yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK)? Akhir tahun 2027 (Keterangan: inflasi nasional 2023 2,61% yoy, 2024 1,57% yoy, dan 2025 target 2,5% ±1 yoy) | Persen | % |  |

---

## 7. Survei Konsumen

**Sumber:** Kuesioner SK 2026 (Oktober).

**Responden:** Rumah tangga (berganti tiap periode) · **Frekuensi:** Bulanan · **Periode:** saat ini (dibandingkan bulan lalu)

Seluruh pertanyaan bagian A, B, dan C. Porsi C5 harus berjumlah 100%.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama | Teks |  |  |
| 2 | Alamat | Teks |  |  |
| 3 | Desa/Kelurahan | Teks |  |  |
| 4 | Kecamatan | Teks |  |  |
| 5 | Kabupaten/Kota | Teks |  |  |
| 6 | Jenis Kelamin | Pilihan | Laki-laki / Perempuan |  |
| 7 | No. Telepon / HP | Teks |  |  |
| 8 | No. KTP (16 digit) | Teks |  |  |
| 9 | Pengeluaran rumah tangga/bulan (pengeluaran belanja rutin termasuk pendidikan, listrik, air, telekomunikasi, makan & minum, wisata, transportasi, kesehatan, dan keperluan bayi; di luar cicilan kredit, asuransi) | Pilihan | Rp1,0-2 juta / Rp2,1-3 juta / Rp3,1-4 juta / Rp4,1-5 juta / Rp5,1-6 juta / Rp6,1-7 juta / Rp7,1-8 juta / >Rp8 juta |  |
| 10 | Umur | Pilihan | 20-30 tahun / 31-40 tahun / 41-50 tahun / 51-60 tahun / >60 tahun |  |
| 11 | Pendidikan | Pilihan | SMA / Diploma / Sarjana / S2 / S3 |  |
| 12 | Kategori pekerjaan (Formal: berusaha dibantu pekerja tetap dan dibayar, buruh/karyawan/pegawai. Informal: berusaha sendiri, berusaha dibantu buruh tidak tetap/tak dibayar, pekerja bebas, pekerja keluarga/tak dibayar) | Pilihan | Formal / Informal |  |
| 13 | Bidang pekerjaan (sesuai definisi KBLI dari BPS) | Pilihan | Pertanian, kehutanan, dan perikanan / Pertambangan dan penggalian / Industri pengolahan / Pengadaan listrik dan gas / Pengadaan air, pengelolaan sampah, limbah, dan daur ulang / Konstruksi / Perdagangan besar dan eceran, reparasi mobil dan sepeda motor / Transportasi dan pergudangan / Penyediaan akomodasi dan makan minum / Informasi dan komunikasi / Jasa keuangan dan Asuransi / Real estate / Jasa perusahaan / Administrasi pemerintahan, pertahanan, dan jaminan sosial wajib / Jasa pendidikan / Jasa kesehatan dan kegiatan sosial / Jasa lainnya / Ibu rumah tangga / Pensiunan |  |
| 14 | Jumlah anggota rumah tangga yang tinggal dan makan dari satu dapur (sesuai SUSENAS) | Angka | orang |  |
| 15 | Menurut perkiraan Bapak/Ibu, bagaimana kondisi kegiatan usaha di kota Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini? | Skala 5 | Semakin jauh membaik / Sedikit membaik / Sama / Sedikit memburuk / Semakin jauh memburuk |  |
| 16 | Alasan menjawab membaik (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Subsidi/insentif Pemerintah meningkat / Pembiayaan perbankan semakin mudah / Perbaikan infrastruktur meningkat / Kenaikan harga terkendali / Lainnya, sebutkan | no. 15 = Semakin jauh membaik / Sedikit membaik |
| 17 | Alasan menjawab memburuk (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Proses perizinan semakin sulit / Pembiayaan perbankan semakin susah / Perbaikan infrastruktur menurun / Kenaikan harga tidak terkendali / Lainnya, sebutkan | no. 15 = Sedikit memburuk / Semakin jauh memburuk |
| 18 | Bagaimana perubahan penghasilan Bapak/Ibu saat ini dibandingkan 6 bulan yang lalu? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |  |
| 19 | Alasan menjawab meningkat (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Kenaikan gaji/upah/omzet utama: kenaikan UMP/UMR/adjustment dari perusahaan / Kenaikan gaji/upah/omzet utama: bonus atau insentif tambahan / Kenaikan gaji/upah/omzet utama: promosi jabatan / Kenaikan gaji/upah/omzet utama: peningkatan harga produk/jasa yang dijual / Kenaikan gaji/upah/omzet utama: peningkatan permintaan/volume produk/jasa yang dijual / Kenaikan gaji/upah/omzet utama: peningkatan investasi atau keuntungan dari aset keuangan / Kenaikan gaji/upah/omzet utama: adanya bantuan atau subsidi dari pemerintah / Menambah pekerjaan (termasuk diversifikasi usaha) / Lainnya, sebutkan | no. 18 = Meningkat cukup banyak / Sedikit meningkat |
| 20 | Alasan menjawab menurun (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Penurunan gaji/upah/omzet utama: penurunan permintaan terhadap produk/jasa / Penurunan gaji/upah/omzet utama: persaingan usaha yang semakin ketat / Penurunan gaji/upah/omzet utama: pengurangan jam kerja atau shift kerja / Penurunan gaji/upah/omzet utama: gangguan usaha akibat bencana alam atau faktor eksternal lainnya / Penurunan gaji/upah/omzet utama: penurunan investasi atau keuntungan dari aset keuangan / Penurunan gaji/upah/omzet utama: berkurangnya bantuan atau subsidi dari pemerintah / Hilangnya pekerjaan tambahan / Lainnya, sebutkan | no. 18 = Sedikit menurun / Menurun cukup banyak |
| 21 | Menurut perkiraan Bapak/Ibu, bagaimana perubahan penghasilan Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |  |
| 22 | Alasan menjawab meningkat (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Akan ada kenaikan/tambahan gaji/upah / Akan ada kenaikan omzet / Akan ada kenaikan tambahan pendapatan di luar gaji/upah/omzet / Lainnya, sebutkan | no. 21 = Meningkat cukup banyak / Sedikit meningkat |
| 23 | Alasan menjawab menurun (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Akan ada penurunan gaji/upah / Akan ada penurunan omzet / Akan ada penurunan tambahan pendapatan di luar gaji/upah/omzet / Lainnya, sebutkan | no. 21 = Sedikit menurun / Menurun cukup banyak |
| 24 | Bagaimana ketersediaan lapangan kerja di kota Bapak/Ibu saat ini dibandingkan 6 bulan yang lalu? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |  |
| 25 | Alasan menjawab meningkat (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Kondisi ekonomi membaik / Peningkatan permintaan / Kebijakan pemerintah yang mendukung penciptaan lapangan kerja / Relokasi industri atau perusahaan ke daerah / Investasi baru di daerah / Lainnya, sebutkan | no. 24 = Meningkat cukup banyak / Sedikit meningkat |
| 26 | Alasan menjawab menurun (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Kondisi ekonomi memburuk / Perusahaan/usaha tutup / Pemutusan Hubungan Kerja Massal / Automasi yang menggantikan tenaga kerja manusia / Penurunan investasi atau relokasi industri ke luar daerah / Kesenjangan ketrampilan / Berkurangnya proyek pemerintah atau swasta yang menyerap tenaga kerja / Lainnya, sebutkan | no. 24 = Sedikit menurun / Menurun cukup banyak |
| 27 | Menurut perkiraan Bapak/Ibu, bagaimana ketersediaan lapangan kerja di kota Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |  |
| 28 | Alasan menjawab meningkat (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Kondisi ekonomi membaik / Kegiatan/proyek Pemerintah/Swasta meningkat / Perusahaan asing semakin banyak beroperasi di Indonesia / Akses kredit ke Perbankan semakin mudah / Lainnya, sebutkan | no. 27 = Meningkat cukup banyak / Sedikit meningkat |
| 29 | Alasan menjawab menurun (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Kondisi ekonomi memburuk / Kegiatan/proyek Pemerintah/Swasta menurun / Perusahaan asing semakin sedikit beroperasi di Indonesia / Akses kredit ke Perbankan semakin susah / Lainnya, sebutkan | no. 27 = Sedikit menurun / Menurun cukup banyak |
| 30 | Bagaimana pengeluaran Bapak/Ibu untuk konsumsi barang-barang tahan lama (seperti barang elektronik, furnitur, kendaraan, perhiasan) saat ini dibandingkan 6 bulan yang lalu? | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |  |
| 31 | Alasan menjawab meningkat (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Belanja furnitur dan perabotan rumah tangga meningkat / Belanja kendaraan (sepeda motor, mobil) meningkat / Belanja elektronik (HP, TV, AC, lemari es) meningkat / Belanja perhiasan meningkat / Lainnya, sebutkan | no. 30 = Meningkat cukup banyak / Sedikit meningkat |
| 32 | Alasan menjawab menurun (banyak/sedikit), dapat lebih dari 1 jawaban | Pilihan ganda | Belanja furnitur dan perabotan rumah tangga menurun / Belanja kendaraan (sepeda motor, mobil) menurun / Belanja elektronik (HP, TV, AC, lemari es) menurun / Belanja perhiasan menurun / Lainnya, sebutkan | no. 30 = Sedikit menurun / Menurun cukup banyak |
| 33 | Bagaimana pengeluaran Bapak/Ibu untuk berwisata saat ini baik di dalam maupun di luar negeri, dibandingkan 3 bulan yang lalu? (termasuk juga jalan-jalan ke pusat perbelanjaan/mal, taman rekreasi, makan di rumah makan/restoran, dll) | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |  |
| 34 | Bagaimana perkiraan pengeluaran Bapak/Ibu untuk berwisata, baik di dalam maupun di luar negeri, pada 3 bulan yang akan datang dibandingkan saat ini? (termasuk juga jalan-jalan ke pusat perbelanjaan/mal, taman rekreasi, makan di rumah makan/restoran, dll) | Skala 5 | Meningkat cukup banyak / Sedikit meningkat / Sama / Sedikit menurun / Menurun cukup banyak |  |
| 35 | Apakah Bapak/Ibu atau anggota rumah tangga lain berencana untuk berwisata dalam 3 bulan yang akan datang (yaitu sampai dengan bulan Maret 2027)? Rencana berwisata yang dimaksud adalah rencana yang benar-benar akan dilaksanakan, bukan sekedar harapan atau keinginan. (Jawaban dapat lebih dari satu) | Pilihan ganda | Berwisata di dalam kota/provinsi / Berwisata di luar kota/provinsi / Berwisata ke luar negeri / Belum berencana |  |
| 36 | Dalam 12 bulan yang akan datang, apakah Bapak/Ibu berencana membeli/membangun rumah? | Pilihan | Ya, sangat mungkin / Ya, cukup mungkin / Tidak mungkin / Sama sekali tidak mungkin / Tidak tahu |  |
| 37 | Dalam 12 bulan ke depan, apabila terdapat kelebihan dana (baik yang berasal dari penghasilan rutin maupun penghasilan tambahan), jenis investasi apa yang menjadi pilihan utama Bapak/Ibu? | Pilihan | Tabungan/deposito / Emas/perhiasan / Saham/reksadana / Properti (tanah, rumah, apartemen) / Lainnya |  |
| 38 | Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Konsumsi | Persen | % (total grup = 100%) |  |
| 39 | Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Pembayaran cicilan/pinjaman (pembayaran cicilan rumah, cicilan kendaraan, utang lainnya) | Persen | % (total grup = 100%) |  |
| 40 | Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Tabungan (sisa pendapatan yang tidak habis dikonsumsi). Total 100% | Persen | % (total grup = 100%) |  |
| 41 | Apakah saat ini Bapak/Ibu mengambil/menambah pembiayaan melalui utang pada bulan ini? | Pilihan | Ya / Tidak (Lanjutkan ke C12) |  |
| 42 | Dari mana sumbernya utang yang Bapak/Ibu telah ambil tersebut? Sumber Pembiayaan/Utang (Jawaban boleh lebih dari 1) | Pilihan ganda | Bank Umum / BPR / Perusahaan pembiayaan (Leasing) / Koperasi/Pegadaian/Lembaga Perkreditan Desa/Baitul Maal wa Tamwil (BMT) / Pinjaman online (Fintech) / Toko/Agen/Supplier/Distributor Barang Dagangan / Kantor/Atasan/Majikan/Keluarga/Tetangga/Teman/Arisan / Rentenir | no. 41 = Ya |
| 43 | Dalam bentuk apa utang yang Bapak/Ibu telah ambil tersebut? Jenis Pembiayaan/Utang (Jawaban boleh lebih dari 1) | Pilihan ganda | Kredit Pemilikan Rumah (KPR) / Kredit Kendaraan Bermotor (KKB) / Multiguna, sebutkan (Modal Usaha, Pendidikan, Kesehatan, lainnya) / Peralatan Rumah Tangga / Kartu Kredit / Pembiayaan/Utang Lainnya, sebutkan | no. 41 = Ya |
| 44 | Jika C11 menjawab "Tidak", kapan Bapak/Ibu memiliki rencana mengambil pembiayaan melalui utang/kredit ke depan? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana (Lanjut ke C5a) | no. 41 = Tidak (Lanjutkan ke C12) |
| 45 | Dari mana sumbernya pembiayaan/utang yang Bapak/Ibu akan ambil tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | Bank Umum / BPR / Perusahaan pembiayaan (Leasing) / Koperasi/Pegadaian/Lembaga Perkreditan Desa/Baitul Maal wa Tamwil (BMT) / Pinjaman online (Fintech) / Toko/Agen/Supplier/Distributor Barang Dagangan / Kantor/Atasan/Majikan/Keluarga/Tetangga/Teman/Arisan / Rentenir | no. 44 = 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan |
| 46 | Dalam bentuk apa pembiayaan/utang yang Bapak/Ibu akan ambil tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | Kredit Pemilikan Rumah (KPR) / Kredit Kendaraan Bermotor (KKB) / Multiguna, sebutkan (Modal Usaha, Pendidikan, Kesehatan, lainnya) / Peralatan Rumah Tangga / Kartu Kredit / Pembiayaan/Utang Lainnya, sebutkan | no. 44 = 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan |
| 47 | Bagaimana perubahan jumlah tabungan Bapak/Ibu pada bulan ini dibandingkan dengan bulan sebelumnya? (Cek konsistensi dengan C5: bila porsi tabungan 0%, jawaban hanya tetap/berkurang) | Pilihan | Bertambah / Tetap/Tidak Berubah / Berkurang |  |

---

## 8. SKDU Pertanian, Peternakan, Kehutanan & Perikanan

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Pertanian, Peternakan, Kehutanan & Perikanan · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Produk utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total penjualan selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Persentase nilai ekspor dari total penjualan tahun 2025 | Persen | % |  |
| 16 | Total volume produksi selama tahun 2025 | Angka | ton |  |
| 17 | Satuan volume produksi | Teks |  |  |
| 18 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 19 | Volume total pesanan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 20 | a. Volume pesanan dari dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 21 | b. Volume pesanan dari luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 22 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana kondisi perusahaan Saudara dilihat dari: a. Volume total pesanan. Kondisi normal adalah kondisi ketika tidak terjadi lonjakan dan atau penurunan tajam pada triwulan yang bersangkutan | Pilihan | Di atas Normal / Normal / Di bawah Normal |  |
| 23 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana kondisi perusahaan Saudara dilihat dari: b. Volume pesanan dari luar negeri. Kondisi normal adalah kondisi ketika tidak terjadi lonjakan dan atau penurunan tajam pada triwulan yang bersangkutan | Pilihan | Di atas Normal / Normal / Di bawah Normal |  |
| 24 | Persentase kapasitas produksi terpakai triwulan berjalan. Kapasitas produksi terpakai adalah volume produksi riil dibagi dengan volume produksi maksimum yang mampu dihasilkan pada periode survei (jika data realisasi belum tersedia, silakan diisi dengan data estimasi) | Persen | % |  |
| 25 | Persentase kapasitas produksi terpakai secara normal. Kapasitas produksi terpakai dalam kondisi normal adalah kapasitas rata-rata ketika tidak ada gangguan produksi dan atau lonjakan permintaan | Persen | % |  |
| 26 | Rata-rata jam kerja (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 27 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 28 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 29 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 30 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 31 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 32 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 33 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 34 | Menurut Saudara bagaimanakah akses kredit ke perbankan? | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 35 | Jika No 10 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 34 = Lebih sulit |
| 36 | Volume produksi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 37 | Penyebab utama kenaikan/penurunan volume produksi (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Luas dan produktifitas lahan / Keberhasilan panen / Faktor Musiman / Ketersediaan sarana produksi / Lainnya, sebutkan | no. 36 = Naik / Turun |
| 38 | Volume produksi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 39 | Penyebab utama kenaikan/penurunan volume produksi (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Luas dan produktifitas lahan / Keberhasilan panen / Faktor Musiman / Ketersediaan sarana produksi / Lainnya, sebutkan | no. 38 = Naik / Turun |
| 40 | Total nilai penjualan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 41 | Penyebab utama kenaikan/penurunan total nilai penjualan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Lainnya, sebutkan | no. 40 = Naik / Turun |
| 42 | Total nilai penjualan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Penyebab utama kenaikan/penurunan total nilai penjualan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Lainnya, sebutkan | no. 42 = Naik / Turun |
| 44 | Rata-rata harga jual (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Penyebab utama kenaikan/penurunan rata-rata harga jual (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya promosi/pemasaran / Distribusi / Lainnya, sebutkan | no. 44 = Naik / Turun |
| 46 | Rata-rata harga jual (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Penyebab utama kenaikan/penurunan rata-rata harga jual (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya promosi/pemasaran / Distribusi / Lainnya, sebutkan | no. 46 = Naik / Turun |
| 48 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 49 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 50 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 48 = Naik / Turun |
| 51 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 52 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / Aktivitas produksi / Lahan/usaha / Faktor musiman / Lainnya, sebutkan | no. 51 = Naik / Turun |
| 53 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 54 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / Aktivitas produksi / Lahan/usaha / Faktor musiman / Lainnya, sebutkan | no. 53 = Naik / Turun |
| 55 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Bahan baku (antara lain pupuk dan benih) (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 56 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Bahan baku (antara lain pupuk dan benih) (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 57 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Barang jadi (hasil panen/kebun/hutan/perikanan) (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 58 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Barang jadi (hasil panen/kebun/hutan/perikanan) (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 59 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 60 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 61 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 62 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 63 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 64 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 65 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 66 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 65 = Ada |
| 67 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 68 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 69 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 70 | Apakah perusahaan memiliki sertifikasi halal? | Pilihan | Ya / Tidak |  |
| 71 | Jika ya, pada bagian apa sertifikasi halal yang dimiliki? | Pilihan ganda | Input / Proses / Output | no. 70 = Ya |
| 72 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 73 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 72 = Naik |
| 74 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 72 = Naik |
| 75 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 72 = Naik |
| 76 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 72 = Turun (lanjutkan ke No.5) |
| 77 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 78 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 77 = Naik |
| 79 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 77 = Naik |
| 80 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 77 = Turun (lanjutkan ke No.9) |
| 81 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 77 = Turun (lanjutkan ke No.9) |
| 82 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 9. SKDU Pertambangan & Penggalian

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Pertambangan & Penggalian · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Produk utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total penjualan selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Persentase nilai ekspor dari total penjualan tahun 2025 | Persen | % |  |
| 16 | Total volume produksi selama tahun 2025 | Angka | m³ |  |
| 17 | Satuan volume produksi | Teks |  |  |
| 18 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 19 | Volume total pesanan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 20 | a. Volume pesanan dari dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 21 | b. Volume pesanan dari luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 22 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana kondisi volume pesanan dari luar negeri. Kondisi normal adalah kondisi ketika tidak terjadi lonjakan dan atau penurunan tajam pada triwulan yang bersangkutan | Pilihan | Di atas Normal / Normal / Di bawah Normal |  |
| 23 | Dibandingkan dengan jadwal seharusnya, bagaimana kondisi penerimaan barang input yang Saudara pesan dari supplier? | Pilihan | Lebih Cepat / Normal / Lebih Lambat |  |
| 24 | Persentase kapasitas produksi terpakai triwulan berjalan. Kapasitas produksi terpakai adalah volume produksi riil dibagi dengan volume produksi maksimum yang mampu dihasilkan pada periode survei (jika data realisasi belum tersedia, silakan diisi dengan data estimasi) | Persen | % |  |
| 25 | Persentase kapasitas produksi terpakai secara normal. Kapasitas produksi terpakai dalam kondisi normal adalah kapasitas rata-rata ketika tidak ada gangguan produksi dan atau lonjakan permintaan | Persen | % |  |
| 26 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 27 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 28 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 29 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 30 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 31 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 32 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 33 | Menurut Saudara bagaimanakah akses kredit ke perbankan saat ini dibandingkan triwulan sebelumnya | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 34 | Jika No 10 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 33 = Lebih sulit |
| 35 | Volume produksi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab utama kenaikan/penurunan volume produksi (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Faktor musiman / Biaya produksi / Ketersediaan sarana produksi / Lainnya, sebutkan | no. 35 = Naik / Turun |
| 37 | Volume produksi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 38 | Penyebab utama kenaikan/penurunan volume produksi (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Faktor musiman / Biaya produksi / Ketersediaan sarana produksi / Lainnya, sebutkan | no. 37 = Naik / Turun |
| 39 | Total nilai penjualan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Penyebab utama kenaikan/penurunan total nilai penjualan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Lainnya, sebutkan | no. 39 = Naik / Turun |
| 41 | Total nilai penjualan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 42 | Penyebab utama kenaikan/penurunan total nilai penjualan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Lainnya, sebutkan | no. 41 = Naik / Turun |
| 43 | Rata-rata harga jual (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 44 | Penyebab utama kenaikan/penurunan rata-rata harga jual (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya pemasaran/promosi / Persaingan produk sejenis / Distribusi / Lainnya, sebutkan | no. 43 = Naik / Turun |
| 45 | Rata-rata harga jual (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 46 | Penyebab utama kenaikan/penurunan rata-rata harga jual (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya pemasaran/promosi / Persaingan produk sejenis / Distribusi / Lainnya, sebutkan | no. 45 = Naik / Turun |
| 47 | Volume pesanan barang input dari dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 48 | Volume pesanan barang input dari dalam negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 49 | Volume pesanan barang input dari luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 50 | Volume pesanan barang input dari luar negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 51 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Material (antara lain kabel dan alat ukur) (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 52 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Material (antara lain kabel dan alat ukur) (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 53 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Barang jadi (hasil kegiatan penambangan dan/atau penggalian) (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 54 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Barang jadi (hasil kegiatan penambangan dan/atau penggalian) (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 55 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 56 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 57 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 55 = Naik / Turun |
| 58 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 59 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / perluasan kantor / Aktivitas produksi / Efisiensi proses kerja / Faktor musiman / Lainnya, sebutkan | no. 58 = Naik / Turun |
| 60 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 61 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / perluasan kantor / Aktivitas produksi / Efisiensi proses kerja / Faktor musiman / Lainnya, sebutkan | no. 60 = Naik / Turun |
| 62 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 63 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 64 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 65 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 66 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 67 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 68 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 69 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 68 = Ada |
| 70 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 71 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 72 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 73 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 74 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 73 = Naik |
| 75 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 73 = Naik |
| 76 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 73 = Naik |
| 77 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 73 = Turun (lanjutkan ke No.5) |
| 78 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 79 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 78 = Naik |
| 80 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 78 = Naik |
| 81 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 78 = Turun (lanjutkan ke No.9) |
| 82 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 78 = Turun (lanjutkan ke No.9) |
| 83 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 10. SKDU Industri Pengolahan

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Industri Pengolahan · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Produk utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total penjualan selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Persentase nilai ekspor dari total penjualan tahun 2025 | Persen | % |  |
| 16 | Total volume produksi selama tahun 2025 | Angka | ton |  |
| 17 | Satuan volume produksi | Teks |  |  |
| 18 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 19 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana kondisi volume pesanan dari luar negeri. Kondisi normal adalah kondisi ketika tidak terjadi lonjakan dan atau penurunan tajam pada triwulan yang bersangkutan | Pilihan | Di atas Normal / Normal / Di bawah Normal |  |
| 20 | Persentase kapasitas produksi terpakai triwulan berjalan. Kapasitas produksi terpakai adalah volume produksi riil dibagi dengan volume produksi maksimum yang mampu dihasilkan pada periode survei (jika data realisasi belum tersedia, silakan diisi dengan data estimasi) | Persen | % |  |
| 21 | Persentase kapasitas produksi terpakai secara normal. Kapasitas produksi terpakai dalam kondisi normal adalah kapasitas rata-rata ketika tidak ada gangguan produksi dan atau lonjakan permintaan | Persen | % |  |
| 22 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 23 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 24 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 25 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 26 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 27 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 28 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 29 | Menurut Saudara bagaimanakah akses kredit ke perbankan saat ini dibandingkan triwulan sebelumnya | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 30 | Jika No 8 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 29 = Lebih sulit |
| 31 | Volume produksi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 32 | Penyebab utama kenaikan/penurunan volume produksi (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Faktor musiman / Biaya produksi / Ketersediaan sarana produksi / Lainnya, sebutkan | no. 31 = Naik / Turun |
| 33 | Volume produksi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 34 | Penyebab utama kenaikan/penurunan volume produksi (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Faktor musiman / Biaya produksi / Ketersediaan sarana produksi / Lainnya, sebutkan | no. 33 = Naik / Turun |
| 35 | Total nilai penjualan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab utama kenaikan/penurunan total nilai penjualan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Lainnya, sebutkan | no. 35 = Naik / Turun |
| 37 | Total nilai penjualan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 38 | Penyebab utama kenaikan/penurunan total nilai penjualan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Lainnya, sebutkan | no. 37 = Naik / Turun |
| 39 | Rata-rata harga jual (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Penyebab utama kenaikan/penurunan rata-rata harga jual (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya pemasaran/promosi / Persaingan produk sejenis / Distribusi / Lainnya, sebutkan | no. 39 = Naik / Turun |
| 41 | Rata-rata harga jual (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 42 | Penyebab utama kenaikan/penurunan rata-rata harga jual (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya pemasaran/promosi / Persaingan produk sejenis / Distribusi / Lainnya, sebutkan | no. 41 = Naik / Turun |
| 43 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Bahan baku (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 44 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Bahan baku (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Produk akhir / Barang jadi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 46 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Produk akhir / Barang jadi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 48 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 49 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 47 = Naik / Turun |
| 50 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 51 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / perluasan kantor / Aktivitas produksi / Efisiensi proses kerja / Faktor musiman / Lainnya, sebutkan | no. 50 = Naik / Turun |
| 52 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 53 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / perluasan kantor / Aktivitas produksi / Efisiensi proses kerja / Faktor musiman / Lainnya, sebutkan | no. 52 = Naik / Turun |
| 54 | Volume pesanan total barang output dari dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 55 | Volume pesanan total barang output dari dalam negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 56 | Volume pesanan total barang output dari luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 57 | Volume pesanan total barang output dari luar negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 58 | Volume pesanan barang input dari dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 59 | Volume pesanan barang input dari dalam negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 60 | Volume pesanan barang input dari luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 61 | Volume pesanan barang input dari luar negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 62 | Dibandingkan dengan jadwal seharusnya, bagaimana kondisi penerimaan barang input yang Saudara pesan dari supplier? (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Lebih Cepat / Normal / Lebih Lambat |  |
| 63 | Dibandingkan dengan jadwal seharusnya, bagaimana kondisi penerimaan barang input yang Saudara pesan dari supplier? (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Lebih Cepat / Normal / Lebih Lambat |  |
| 64 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 65 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 66 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 67 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 68 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 69 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 70 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 71 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 70 = Ada |
| 72 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 73 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 74 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 75 | Apakah perusahaan memiliki sertifikasi halal? | Pilihan | Ya / Tidak |  |
| 76 | Jika ya, pada bagian apa sertifikasi halal yang dimiliki? | Pilihan ganda | Input / Proses / Output | no. 75 = Ya |
| 77 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 78 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 77 = Naik |
| 79 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 77 = Naik |
| 80 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 77 = Naik |
| 81 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 77 = Turun (lanjutkan ke No.5) |
| 82 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 83 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 82 = Naik |
| 84 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 82 = Naik |
| 85 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 82 = Turun (lanjutkan ke No.9) |
| 86 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 82 = Turun (lanjutkan ke No.9) |
| 87 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 11. SKDU Listrik, Gas dan Air Bersih

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Listrik, Gas dan Air Bersih · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Produk utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total penjualan selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Total volume produksi selama tahun 2025 | Angka | GWh |  |
| 16 | Satuan volume produksi | Teks |  |  |
| 17 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 18 | Volume total permintaan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 19 | a. Volume permintaan dari dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 20 | b. Volume permintaan dari luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 21 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana kondisi volume permintaan dari luar negeri. Kondisi normal adalah kondisi ketika tidak terjadi lonjakan dan atau penurunan tajam pada triwulan yang bersangkutan | Pilihan | Di atas Normal / Normal / Di bawah Normal |  |
| 22 | Dibandingkan dengan jadwal seharusnya, bagaimana kondisi penerimaan barang input yang Saudara pesan dari supplier? | Pilihan | Lebih Cepat / Normal / Lebih Lambat |  |
| 23 | Persentase kapasitas produksi terpakai triwulan berjalan. Kapasitas produksi terpakai (Sektor Listrik) adalah volume beban yang terhubung dibagi dengan volume kapasitas terpasang tenaga listrik pada periode survei; (Sektor Gas dan Air) volume produksi riil dibagi dengan volume produksi maksimum yang mampu dihasilkan pada periode survei (jika data realisasi belum tersedia, silakan diisi dengan data estimasi) | Persen | % |  |
| 24 | Persentase kapasitas produksi terpakai secara normal. Kapasitas produksi terpakai dalam kondisi normal adalah kapasitas rata-rata ketika tidak ada gangguan produksi dan atau lonjakan permintaan | Persen | % |  |
| 25 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 26 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 27 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 28 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 29 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 30 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 31 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 32 | Menurut Saudara bagaimanakah akses kredit ke perbankan | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 33 | Jika No 10 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 32 = Lebih sulit |
| 34 | Volume produksi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 35 | Penyebab utama kenaikan/penurunan volume produksi (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Faktor musiman / Biaya produksi / Ketersediaan sarana produksi / Lainnya, sebutkan | no. 34 = Naik / Turun |
| 36 | Volume produksi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 37 | Penyebab utama kenaikan/penurunan volume produksi (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Faktor musiman / Biaya produksi / Ketersediaan sarana produksi / Lainnya, sebutkan | no. 36 = Naik / Turun |
| 38 | Total nilai penjualan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 39 | Penyebab utama kenaikan/penurunan total nilai penjualan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Lainnya, sebutkan | no. 38 = Naik / Turun |
| 40 | Total nilai penjualan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 41 | Penyebab utama kenaikan/penurunan total nilai penjualan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Lainnya, sebutkan | no. 40 = Naik / Turun |
| 42 | Rata-rata harga jual (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Penyebab utama kenaikan/penurunan rata-rata harga jual (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya pemasaran/promosi / Persaingan produk sejenis / Distribusi / Lainnya, sebutkan | no. 42 = Naik / Turun |
| 44 | Rata-rata harga jual (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Penyebab utama kenaikan/penurunan rata-rata harga jual (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya pemasaran/promosi / Persaingan produk sejenis / Distribusi / Lainnya, sebutkan | no. 44 = Naik / Turun |
| 46 | Volume pesanan barang input dari dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Volume pesanan barang input dari dalam negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 48 | Volume pesanan barang input dari luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 49 | Volume pesanan barang input dari luar negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 50 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Material (antara lain bahan bakar dan alat ukur) (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 51 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Material (antara lain bahan bakar dan alat ukur) (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 52 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Produk akhir / Barang jadi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 53 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Produk akhir / Barang jadi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 54 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 55 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 56 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 54 = Naik / Turun |
| 57 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 58 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / perluasan kantor / Aktivitas produksi / Efisiensi proses kerja / Faktor musiman / Lainnya, sebutkan | no. 57 = Naik / Turun |
| 59 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 60 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / perluasan kantor / Aktivitas produksi / Efisiensi proses kerja / Faktor musiman / Lainnya, sebutkan | no. 59 = Naik / Turun |
| 61 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 62 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 63 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 64 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 65 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 66 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 67 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 68 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 67 = Ada |
| 69 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 70 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 71 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 72 | Apakah perusahaan memiliki sertifikasi halal? | Pilihan | Ya / Tidak |  |
| 73 | Jika ya, pada bagian apa sertifikasi halal yang dimiliki? | Pilihan ganda | Input / Proses / Output | no. 72 = Ya |
| 74 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 75 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 74 = Naik |
| 76 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 74 = Naik |
| 77 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 74 = Naik |
| 78 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 74 = Turun (lanjutkan ke No.5) |
| 79 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 80 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 79 = Naik |
| 81 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 79 = Naik |
| 82 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 79 = Turun (lanjutkan ke No.9) |
| 83 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 79 = Turun (lanjutkan ke No.9) |
| 84 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 12. SKDU Bangunan

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Bangunan · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Produk utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total penjualan/nilai kontrak selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 16 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana kondisi volume kontrak perusahaan Saudara. Kondisi normal adalah kondisi ketika tidak terjadi lonjakan dan atau penurunan tajam pada triwulan yang bersangkutan | Pilihan | Di atas Normal / Normal / Di bawah Normal |  |
| 17 | Volume pesanan barang input (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 18 | Kapasitas teknis rata-rata. Kapasitas teknis dilihat dari jumlah dan kualitas perlengkapan sehubungan dengan perkiraan permintaan pada 12 bulan mendatang (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 19 | Volume aktivitas bisnis perusahaan Saudara (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 20 | Waktu operasi kerja untuk pekerjaan yang ditangani & kontrak (bulan) | Angka | bulan |  |
| 21 | Rata-rata jam kerja (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 22 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 23 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 24 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 25 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 26 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 27 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 28 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 29 | Menurut Saudara bagaimanakah akses kredit ke perbankan saat ini dibandingkan triwulan sebelumnya | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 30 | Jika No 11 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 29 = Lebih sulit |
| 31 | Nilai kontrak/pendapatan usaha/penjualan bangunan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 32 | Penyebab utama kenaikan/penurunan nilai kontrak/pendapatan usaha/penjualan bangunan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Kualitas barang/jasa / Kegiatan promosi / Lainnya, sebutkan | no. 31 = Naik / Turun |
| 33 | Nilai kontrak/pendapatan usaha/penjualan bangunan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 34 | Penyebab utama kenaikan/penurunan nilai kontrak/pendapatan usaha/penjualan bangunan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Kualitas barang/jasa / Kegiatan promosi / Lainnya, sebutkan | no. 33 = Naik / Turun |
| 35 | Rata-rata harga borongan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab utama kenaikan/penurunan rata-rata harga borongan (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya peralatan / Biaya promosi/pemasaran / Persaingan usaha / Lainnya, sebutkan | no. 35 = Naik / Turun |
| 37 | Rata-rata harga borongan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 38 | Penyebab utama kenaikan/penurunan rata-rata harga borongan (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya peralatan / Biaya promosi/pemasaran / Persaingan usaha / Lainnya, sebutkan | no. 37 = Naik / Turun |
| 39 | Volume kontrak/total order (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Volume kontrak/total order (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 41 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Bahan baku (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 42 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Bahan baku (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Produk akhir / Barang jadi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 44 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Produk akhir / Barang jadi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 46 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 45 = Naik / Turun |
| 48 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 49 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / Aktivitas proyek konstruksi / Faktor musiman (tibanya masa pensiun) / Efisiensi proses kerja / Lainnya, sebutkan | no. 48 = Naik / Turun |
| 50 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 51 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / Aktivitas proyek konstruksi / Faktor musiman (tibanya masa pensiun) / Efisiensi proses kerja / Lainnya, sebutkan | no. 50 = Naik / Turun |
| 52 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 53 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 54 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 55 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 56 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 57 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 58 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 59 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 58 = Ada |
| 60 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 61 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 62 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 63 | Apakah perusahaan memiliki sertifikasi halal? | Pilihan | Ya / Tidak |  |
| 64 | Jika ya, pada bagian apa sertifikasi halal yang dimiliki? | Pilihan ganda | Input / Proses / Output | no. 63 = Ya |
| 65 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 66 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 65 = Naik |
| 67 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 65 = Naik |
| 68 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 65 = Naik |
| 69 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 65 = Turun (lanjutkan ke No.5) |
| 70 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 71 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 70 = Naik |
| 72 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 70 = Naik |
| 73 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 70 = Turun (lanjutkan ke No.9) |
| 74 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 70 = Turun (lanjutkan ke No.9) |
| 75 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 13. SKDU Perdagangan Besar & Eceran dan Reparasi Mobil & Motor

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Perdagangan Besar & Eceran dan Reparasi Mobil & Motor · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Produk utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total penjualan selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 16 | Volume total pesanan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 17 | a. Volume pesanan dari dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 18 | b. Volume pesanan dari luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 19 | Kapasitas usaha. Kapasitas usaha adalah skala usaha/jaringan/distribusi/layanan perusahaan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 20 | Daya saing (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 21 | Rata-rata jam kerja (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 22 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 23 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 24 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 25 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 26 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 27 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 28 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 29 | Menurut Saudara bagaimanakah akses kredit ke perbankan | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 30 | Jika No 9 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 29 = Lebih sulit |
| 31 | Volume penjualan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 32 | Penyebab utama kenaikan/penurunan volume penjualan (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Faktor musiman / Harga pembelian barang/jasa / Jenis barang/jasa / Ketersediaan bahan baku/antara / Lainnya, sebutkan | no. 31 = Naik / Turun |
| 33 | Volume penjualan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 34 | Penyebab utama kenaikan/penurunan volume penjualan (pilih salah satu jawaban) | Pilihan | Kapasitas penyimpanan / Faktor musiman / Harga pembelian barang/jasa / Jenis barang/jasa / Ketersediaan bahan baku/antara / Lainnya, sebutkan | no. 33 = Naik / Turun |
| 35 | Total nilai penjualan/permintaan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab utama kenaikan/penurunan total nilai penjualan/permintaan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Pemasaran/promosi / Lainnya, sebutkan | no. 35 = Naik / Turun |
| 37 | Total nilai penjualan/permintaan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 38 | Penyebab utama kenaikan/penurunan total nilai penjualan/permintaan (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga barang / Pemasaran/promosi / Lainnya, sebutkan | no. 37 = Naik / Turun |
| 39 | Rata-rata harga jual produk (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Penyebab utama kenaikan/penurunan rata-rata harga jual produk (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya promosi / pemasaran / Persaingan produk sejenis / Distribusi / Lainnya, sebutkan | no. 39 = Naik / Turun |
| 41 | Rata-rata harga jual produk (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 42 | Penyebab utama kenaikan/penurunan rata-rata harga jual produk (pilih salah satu jawaban) | Pilihan | Biaya bahan baku/material / Biaya tenaga kerja / Biaya promosi / pemasaran / Persaingan produk sejenis / Distribusi / Lainnya, sebutkan | no. 41 = Naik / Turun |
| 43 | Volume pesanan dari pemasok: a. Dalam negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 44 | Volume pesanan dari pemasok: a. Dalam negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Volume pesanan dari pemasok: b. Luar negeri (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 46 | Volume pesanan dari pemasok: b. Luar negeri (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Bahan baku (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 48 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: a. Bahan baku (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 49 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Produk akhir / Barang jadi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 50 | Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan: b. Produk akhir / Barang jadi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 51 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 52 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 53 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 51 = Naik / Turun |
| 54 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 55 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / Aktivitas produksi / Jumlah cabang/outlet/toko / Efisiensi proses kerja / Lainnya | no. 54 = Naik / Turun |
| 56 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 57 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan / Aktivitas produksi / Jumlah cabang/outlet/toko / Efisiensi proses kerja / Lainnya | no. 56 = Naik / Turun |
| 58 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 59 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 60 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 61 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 62 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 63 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 64 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 65 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 64 = Ada |
| 66 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 67 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 68 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 69 | Apakah perusahaan memiliki sertifikasi halal? | Pilihan | Ya / Tidak |  |
| 70 | Jika ya, pada bagian apa sertifikasi halal yang dimiliki? | Pilihan ganda | Input / Proses / Output | no. 69 = Ya |
| 71 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 72 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 71 = Naik |
| 73 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 71 = Naik |
| 74 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 71 = Naik |
| 75 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 71 = Turun (lanjutkan ke No.5) |
| 76 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 77 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 76 = Naik |
| 78 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 76 = Naik |
| 79 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 76 = Turun (lanjutkan ke No.9) |
| 80 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 76 = Turun (lanjutkan ke No.9) |
| 81 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 14. SKDU Hotel, Restoran, Transportasi-Komunikasi dan Jasa

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Hotel, Restoran, Transportasi-Komunikasi dan Jasa · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Barang / jasa utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total pendapatan operasional selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 16 | Persentase kapasitas usaha terpakai. Kapasitas usaha adalah skala usaha/jaringan/distribusi/layanan perusahaan | Persen | % |  |
| 17 | Rata-rata jam kerja (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 18 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 19 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 20 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 21 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 22 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 23 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 24 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 25 | Menurut Saudara bagaimanakah akses terhadap pembiayaan dari perbankan | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 26 | Jika No 7 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 25 = Lebih sulit |
| 27 | Volume penjualan / permintaan produk / jasa (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 28 | Penyebab utama kenaikan/penurunan volume permintaan produk/jasa (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Faktor musiman / Persaingan produk / jasa sejenis / Kualitas produk / jasa / Kegiatan promosi | no. 27 = Naik / Turun |
| 29 | Volume penjualan / permintaan produk / jasa (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 30 | Penyebab utama kenaikan/penurunan volume permintaan produk/jasa (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Faktor musiman / Persaingan produk / jasa sejenis / Kualitas produk / jasa / Kegiatan promosi | no. 29 = Naik / Turun |
| 31 | Nilai pendapatan operasional / penjualan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 32 | Penyebab utama kenaikan/penurunan nilai pendapatan operasional/pendapatan usaha (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga / tarif jasa / suku bunga | no. 31 = Naik / Turun |
| 33 | Nilai pendapatan operasional / penjualan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 34 | Penyebab utama kenaikan/penurunan nilai pendapatan operasional/pendapatan usaha (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga / tarif jasa / suku bunga | no. 33 = Naik / Turun |
| 35 | Rata-rata tarif jasa/suku bunga kredit (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab utama kenaikan/penurunan rata-rata tarif/suku bunga kredit (pilih salah satu jawaban) | Pilihan | Biaya tenaga kerja / Biaya operasional / Biaya promosi / pemasaran / Persaingan produk sejenis / Tingkat suku bunga tabungan / deposito / Lainnya, sebutkan | no. 35 = Naik / Turun |
| 37 | Rata-rata tarif jasa/suku bunga kredit (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 38 | Penyebab utama kenaikan/penurunan rata-rata tarif/suku bunga kredit (pilih salah satu jawaban) | Pilihan | Biaya tenaga kerja / Biaya operasional / Biaya promosi / pemasaran / Persaingan produk sejenis / Tingkat suku bunga tabungan / deposito / Lainnya, sebutkan | no. 37 = Naik / Turun |
| 39 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 41 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 39 = Naik / Turun |
| 42 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan/teknologi baru / Jenis produk meningkat / Jumlah kantor cabang / Faktor musiman / Efisiensi proses kerja / Lainnya, sebutkan | no. 42 = Naik / Turun |
| 44 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan/teknologi baru / Jenis produk meningkat / Jumlah kantor cabang / Faktor musiman / Efisiensi proses kerja / Lainnya, sebutkan | no. 44 = Naik / Turun |
| 46 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 48 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 49 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 50 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 51 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 52 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 53 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 52 = Ada |
| 54 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 55 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 56 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 57 | Apakah perusahaan memiliki sertifikasi halal? | Pilihan | Ya / Tidak |  |
| 58 | Jika ya, pada bagian apa sertifikasi halal yang dimiliki? | Pilihan ganda | Input / Proses / Output | no. 57 = Ya |
| 59 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 60 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 59 = Naik |
| 61 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 59 = Naik |
| 62 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 59 = Naik |
| 63 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 59 = Turun (lanjutkan ke No.5) |
| 64 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 65 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 64 = Naik |
| 66 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 64 = Naik |
| 67 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 64 = Turun (lanjutkan ke No.9) |
| 68 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 64 = Turun (lanjutkan ke No.9) |
| 69 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 15. SKDU Administrasi Pemerintahan

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Instansi pemerintah · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama Instansi/Lembaga | Teks |  |  |
| 2 | NPWP Instansi/Lembaga | Teks |  |  |
| 3 | Alamat Instansi/Lembaga | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% (diisi 100% domestik) | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Bidang kegiatan utama Instansi/Lembaga | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total realisasi belanja selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Kondisi belanja secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 16 | Persentase kapasitas usaha terpakai (diisi tetap). Kapasitas usaha adalah skala usaha/jaringan/distribusi/layanan Instansi/Lembaga | Persen | % |  |
| 17 | Rata-rata jam kerja (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 18 | Kondisi keuangan Instansi/Lembaga berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan Instansi/Lembaga untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Baik / Tetap / Buruk |  |
| 19 | Kondisi keuangan Instansi/Lembaga berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan Instansi/Lembaga menghasilkan keuntungan dari kegiatan operasional (Diisi tetap, karena tidak menghasilkan keuntungan) | Pilihan | Baik / Tetap / Buruk |  |
| 20 | Pembiayaan Instansi/Lembaga pada periode ini bersumber dari: a. Dana internal Instansi/Lembaga …% | Persen | % (total grup = 100%) |  |
| 21 | Pembiayaan Instansi/Lembaga pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 22 | Pembiayaan Instansi/Lembaga pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 23 | Pembiayaan Instansi/Lembaga pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 24 | Pembiayaan Instansi/Lembaga pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 25 | Menurut Saudara bagaimanakah akses terhadap pembiayaan dari perbankan (diisi normal, jika tidak terdapat pembiayaan dari perbankan) | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 26 | Jika No 7 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 25 = Lebih sulit |
| 27 | Volume penjualan / permintaan produk / jasa (diisi tetap) (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 28 | Penyebab utama kenaikan/penurunan volume permintaan produk/jasa (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Faktor musiman / Persaingan produk / jasa sejenis / Kualitas produk / jasa / Kegiatan promosi | no. 27 = Naik / Turun |
| 29 | Volume penjualan / permintaan produk / jasa (diisi tetap) (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 30 | Penyebab utama kenaikan/penurunan volume permintaan produk/jasa (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Faktor musiman / Persaingan produk / jasa sejenis / Kualitas produk / jasa / Kegiatan promosi | no. 29 = Naik / Turun |
| 31 | Nilai belanja Instansi/Lembaga (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 32 | Penyebab utama kenaikan/penurunan nilai pendapatan/belanja (wajib pilih Lainnya dan sebutkan) (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga / tarif jasa / suku bunga / Lainnya, sebutkan | no. 31 = Naik / Turun |
| 33 | Nilai belanja Instansi/Lembaga (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 34 | Penyebab utama kenaikan/penurunan nilai pendapatan/belanja (wajib pilih Lainnya dan sebutkan) (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga / tarif jasa / suku bunga / Lainnya, sebutkan | no. 33 = Naik / Turun |
| 35 | Rata-rata tarif/cukai/pajak (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab utama kenaikan/penurunan rata-rata tarif/cukai/pajak (pilih salah satu jawaban) | Pilihan | Biaya tenaga kerja / Biaya operasional / Biaya promosi / pemasaran / Persaingan produk sejenis / Tingkat suku bunga tabungan / deposito / Lainnya, sebutkan | no. 35 = Naik / Turun |
| 37 | Rata-rata tarif/cukai/pajak (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 38 | Penyebab utama kenaikan/penurunan rata-rata tarif/cukai/pajak (pilih salah satu jawaban) | Pilihan | Biaya tenaga kerja / Biaya operasional / Biaya promosi / pemasaran / Persaingan produk sejenis / Tingkat suku bunga tabungan / deposito / Lainnya, sebutkan | no. 37 = Naik / Turun |
| 39 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 41 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 39 = Naik / Turun |
| 42 | Total Jumlah Pegawai (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan/teknologi baru / Jenis produk meningkat / Jumlah kantor cabang / Faktor musiman / Efisiensi proses kerja / Lainnya, sebutkan | no. 42 = Naik / Turun |
| 44 | Total Jumlah Pegawai (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan/teknologi baru / Jenis produk meningkat / Jumlah kantor cabang / Faktor musiman / Efisiensi proses kerja / Lainnya, sebutkan | no. 44 = Naik / Turun |
| 46 | Kondisi belanja secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 48 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 49 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 50 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 51 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 52 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 53 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 52 = Ada |
| 54 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di Instansi/Lembaga Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 55 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 56 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 57 | Apakah Instansi/Lembaga memiliki sertifikasi halal? (Diisi Tidak Terkategori) | Pilihan | Ya / Tidak / Tidak Terkategori |  |
| 58 | Jika ya, pada bagian apa sertifikasi halal yang dimiliki? | Pilihan ganda | Input / Proses / Output | no. 57 = Ya |
| 59 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total belanja tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 16. SKDU Real Estate dan Jasa Perusahaan

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Real Estate dan Jasa Perusahaan · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Produk utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total penjualan selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 16 | Persentase kapasitas usaha terpakai. Kapasitas usaha adalah skala usaha/jaringan/distribusi/layanan perusahaan | Persen | % |  |
| 17 | Rata-rata jam kerja (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 18 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 19 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 20 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 21 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 22 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 23 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 24 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 25 | Untuk responden selain sektor perbankan, menurut Saudara bagaimanakah akses terhadap pembiayaan dari perbankan | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 26 | Jika No 7 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 25 = Lebih sulit |
| 27 | Volume permintaan produk / jasa (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 28 | Penyebab utama kenaikan/penurunan volume permintaan produk/jasa (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk / jasa sejenis / Kualitas produk / jasa / Kegiatan promosi | no. 27 = Naik / Turun |
| 29 | Volume permintaan produk / jasa (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 30 | Penyebab utama kenaikan/penurunan volume permintaan produk/jasa (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk / jasa sejenis / Kualitas produk / jasa / Kegiatan promosi | no. 29 = Naik / Turun |
| 31 | Nilai pendapatan operasional / pendapatan usaha (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 32 | Penyebab utama kenaikan/penurunan nilai pendapatan operasional/pendapatan usaha (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga / tarif jasa / suku bunga | no. 31 = Naik / Turun |
| 33 | Nilai pendapatan operasional / pendapatan usaha (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 34 | Penyebab utama kenaikan/penurunan nilai pendapatan operasional/pendapatan usaha (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga / tarif jasa / suku bunga | no. 33 = Naik / Turun |
| 35 | Rata-rata tarif jasa/suku bunga kredit (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab utama kenaikan/penurunan rata-rata tarif/suku bunga kredit (pilih salah satu jawaban) | Pilihan | Biaya tenaga kerja / Biaya operasional / Biaya promosi / pemasaran / Persaingan produk sejenis / Tingkat suku bunga tabungan / deposito / Lainnya, sebutkan | no. 35 = Naik / Turun |
| 37 | Rata-rata tarif jasa/suku bunga kredit (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 38 | Penyebab utama kenaikan/penurunan rata-rata tarif/suku bunga kredit (pilih salah satu jawaban) | Pilihan | Biaya tenaga kerja / Biaya operasional / Biaya promosi / pemasaran / Persaingan produk sejenis / Tingkat suku bunga tabungan / deposito / Lainnya, sebutkan | no. 37 = Naik / Turun |
| 39 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 41 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 39 = Naik / Turun |
| 42 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan/teknologi baru / Jenis produk meningkat / Jumlah kantor cabang / Faktor musiman / Efisiensi proses kerja / Lainnya, sebutkan | no. 42 = Naik / Turun |
| 44 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan/teknologi baru / Jenis produk meningkat / Jumlah kantor cabang / Faktor musiman / Efisiensi proses kerja / Lainnya, sebutkan | no. 44 = Naik / Turun |
| 46 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 48 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 49 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 50 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 51 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 52 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 53 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 52 = Ada |
| 54 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 55 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 56 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 57 | Apakah perusahaan memiliki sertifikasi halal? | Pilihan | Ya / Tidak |  |
| 58 | Jika ya, pada bagian apa sertifikasi halal yang dimiliki? | Pilihan ganda | Input / Proses / Output | no. 57 = Ya |
| 59 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 60 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 59 = Naik |
| 61 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 59 = Naik |
| 62 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 59 = Naik |
| 63 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 59 = Turun (lanjutkan ke No.5) |
| 64 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 65 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 64 = Naik |
| 66 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 64 = Naik |
| 67 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 64 = Turun (lanjutkan ke No.9) |
| 68 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 64 = Turun (lanjutkan ke No.9) |
| 69 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 17. SKDU Bank dan Lembaga Keuangan

**Sumber:** Kuesioner SKDU TW I-2026 per sektor.

**Responden:** Perusahaan sektor Bank dan Lembaga Keuangan · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama perusahaan | Teks |  |  |
| 2 | NPWP perusahaan | Teks |  |  |
| 3 | Alamat perusahaan | Teks |  |  |
| 4 | Komposisi kepemilikan modal/saham: 1. Asing …% | Persen | % (total grup = 100%) |  |
| 5 | Komposisi kepemilikan modal/saham: 2. Domestik …% | Persen | % (total grup = 100%) |  |
| 6 | Nama pejabat yang menjawab | Teks |  |  |
| 7 | Jabatan | Teks |  |  |
| 8 | Nomor telepon | Teks |  |  |
| 9 | Nomor faximili | Teks |  |  |
| 10 | Alamat email | Teks |  |  |
| 11 | Produk utama yang dihasilkan | Teks |  |  |
| 12 | Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll) | Angka | orang |  |
| 13 | Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …% | Persen | % |  |
| 14 | Total pembiayaan yang disalurkan selama tahun 2025 (Juta Rupiah) | Angka | Rp juta |  |
| 15 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 16 | Persentase kapasitas usaha terpakai. Kapasitas usaha adalah skala usaha/jaringan/distribusi/layanan perusahaan | Persen | % |  |
| 17 | Rata-rata jam kerja (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 18 | Kondisi keuangan perusahaan berdasarkan likuiditas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Likuiditas adalah kemampuan perusahaan untuk menyelesaikan kewajiban jangka pendek (<1 tahun) | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 19 | Kondisi keuangan perusahaan berdasarkan rentabilitas (Triwulan IV-2026 dibandingkan Triwulan III-2026). Rentabilitas adalah kemampuan perusahaan menghasilkan keuntungan dari kegiatan operasional | Pilihan | Lebih Baik / Tetap / Lebih Buruk |  |
| 20 | Pembiayaan perusahaan pada periode ini bersumber dari: a. Dana internal perusahaan …% | Persen | % (total grup = 100%) |  |
| 21 | Pembiayaan perusahaan pada periode ini bersumber dari: b. Bank domestik …% | Persen | % (total grup = 100%) |  |
| 22 | Pembiayaan perusahaan pada periode ini bersumber dari: c. Hutang luar negeri …% | Persen | % (total grup = 100%) |  |
| 23 | Pembiayaan perusahaan pada periode ini bersumber dari: d. Saham …% | Persen | % (total grup = 100%) |  |
| 24 | Pembiayaan perusahaan pada periode ini bersumber dari: e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100% | Persen | % (total grup = 100%) |  |
| 25 | Untuk responden selain sektor perbankan, menurut Saudara bagaimanakah akses terhadap pembiayaan dari perbankan | Pilihan | Lebih mudah / Normal / Lebih sulit |  |
| 26 | Jika No 7 dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1) | Pilihan ganda | Syarat rumit / Suku bunga tinggi / Ketersediaan jaminan / Batasan pagu kredit / Lainnya, sebutkan | no. 25 = Lebih sulit |
| 27 | Volume permintaan produk / jasa (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 28 | Penyebab utama kenaikan/penurunan volume permintaan produk/jasa (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk / jasa sejenis / Kualitas produk / jasa / Kegiatan promosi | no. 27 = Naik / Turun |
| 29 | Volume permintaan produk / jasa (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 30 | Penyebab utama kenaikan/penurunan volume permintaan produk/jasa (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk / jasa sejenis / Kualitas produk / jasa / Kegiatan promosi | no. 29 = Naik / Turun |
| 31 | Nilai pendapatan operasional / pendapatan usaha (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 32 | Penyebab utama kenaikan/penurunan nilai pendapatan operasional/pendapatan usaha (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga / tarif jasa / suku bunga | no. 31 = Naik / Turun |
| 33 | Nilai pendapatan operasional / pendapatan usaha (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 34 | Penyebab utama kenaikan/penurunan nilai pendapatan operasional/pendapatan usaha (pilih salah satu jawaban) | Pilihan | Permintaan dalam negeri / Permintaan luar negeri / Pangsa pasar / Persaingan produk sejenis / Harga / tarif jasa / suku bunga | no. 33 = Naik / Turun |
| 35 | Rata-rata tarif jasa/suku bunga kredit (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab utama kenaikan/penurunan rata-rata tarif/suku bunga kredit (pilih salah satu jawaban) | Pilihan | Biaya tenaga kerja / Biaya operasional / Biaya promosi / pemasaran / Persaingan produk sejenis / Tingkat suku bunga tabungan / deposito / Lainnya, sebutkan | no. 35 = Naik / Turun |
| 37 | Rata-rata tarif jasa/suku bunga kredit (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 38 | Penyebab utama kenaikan/penurunan rata-rata tarif/suku bunga kredit (pilih salah satu jawaban) | Pilihan | Biaya tenaga kerja / Biaya operasional / Biaya promosi / pemasaran / Persaingan produk sejenis / Tingkat suku bunga tabungan / deposito / Lainnya, sebutkan | no. 37 = Naik / Turun |
| 39 | Investasi (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Investasi (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 41 | Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc) | Teks |  | no. 39 = Naik / Turun |
| 42 | Total Jumlah Karyawan (Triwulan IV-2026 dibandingkan Triwulan III-2026) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan/teknologi baru / Jenis produk meningkat / Jumlah kantor cabang / Faktor musiman / Efisiensi proses kerja / Lainnya, sebutkan | no. 42 = Naik / Turun |
| 44 | Total Jumlah Karyawan (Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Penyebab utama kenaikan/penurunan jumlah karyawan total (pilih salah satu jawaban) | Pilihan | Investasi mesin/peralatan/teknologi baru / Jenis produk meningkat / Jumlah kantor cabang / Faktor musiman / Efisiensi proses kerja / Lainnya, sebutkan | no. 44 = Naik / Turun |
| 46 | Kondisi kegiatan usaha secara umum (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 47 | Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025) | Pilihan | Naik / Tetap / Turun |  |
| 48 | Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy)) | Persen | % |  |
| 49 | Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025? | Pilihan | Naik / Tetap / Turun |  |
| 50 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 51 | Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan | Angka | Rp/bulan |  |
| 52 | c. Rencana kenaikan upah/gaji semester II-2026? | Pilihan | Tidak Ada / Ada |  |
| 53 | Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … % | Persen | % | no. 52 = Ada |
| 54 | Faktor apa saja yang mempengaruhi kenaikan upah/gaji di perusahaan Saudara? (jawaban boleh lebih dari 1) | Pilihan ganda | Kebijakan UMP / Inflasi periode sebelumnya / Perkiraan inflasi ke depan / Produktivitas pekerja / Kesepakatan dengan karyawan / Prospek kegiatan usaha / Lainnya, sebutkan |  |
| 55 | Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026? | Persen | % |  |
| 56 | Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026? | Persen | % |  |
| 57 | Kategori Operasional Perusahaan? | Pilihan | Prinsip Syariah / Konvensional |  |
| 58 | Jika ya, pada bagian apa prinsip syariah dilakukan? (dapat memilih lebih dari satu) | Pilihan ganda | Penghimpunan Dana / Penyaluran Dana / Produk Jasa Perbankan Lainnya | no. 57 = Prinsip Syariah |
| 59 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026? | Pilihan | Naik / Tetap (lanjutkan ke No.6) / Turun (lanjutkan ke No.5) |  |
| 60 | Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban yang jatuh tempo / Mendukung aktivitas operasional / Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 59 = Naik |
| 61 | Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut? | Pilihan | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 59 = Naik |
| 62 | Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Biaya (suku bunga) yang lebih murah / Kemudahan dan kecepatan perolehan dana / Penurunan rating surat berharga perusahaan karena pandemi / Optimalisasi fasilitas eksisting / Menghindari risiko nilai tukar / Lainnya, yaitu … | no. 59 = Naik |
| 63 | Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Penundaan sejumlah rencana investasi / Penurunan kegiatan operasional karena lemahnya permintaan domestik / Penurunan kegiatan operasional karena lemahnya permintaan ekspor / Penurunan permintaan karena turunnya harga komoditas dan/atau minyak / Efisiensi suku bunga / Lainnya, yaitu … | no. 59 = Turun (lanjutkan ke No.5) |
| 64 | Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026? | Pilihan | Naik / Tetap / Turun (lanjutkan ke No.9) |  |
| 65 | Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Membayar kewajiban jatuh tempo yang tidak bisa di-rollover / Mendukung aktivitas operasional / Mendukung pemulihan permintaan ekspor dari mitra dagang / Mendukung aktivitas investasi / Lainnya, yaitu … | no. 64 = Naik |
| 66 | Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1) | Pilihan ganda | [Internal Financing] Menjual aset tetap non-produktif / [Internal Financing] Menerbitkan saham baru (rights issue) / [Internal Financing] Dana sendiri (menggunakan laba ditahan) / [Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk / [Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki / [Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri / [SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.) / [SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing) / [ULN] Mengajukan/menambah utang luar negeri / Lainnya, yaitu … | no. 64 = Naik |
| 67 | Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1) | Pilihan ganda | Pesimisme akan peningkatan permintaan masyarakat / Masih lemahnya permintaan dari mitra dagang / Masih berlanjutnya penundaan sejumlah rencana investasi / Harga komoditas dunia diperkirakan masih akan terus melemah / Perubahan regulasi dalam mendapatkan dukungan pembiayaan / Efisiensi biaya bunga / Lainnya, yaitu … | no. 64 = Turun (lanjutkan ke No.9) |
| 68 | Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat? | Pilihan | 3 bulan ke depan / 6 bulan ke depan / 12 bulan ke depan / Lebih dari 12 bulan ke depan / Belum ada rencana | no. 64 = Turun (lanjutkan ke No.9) |
| 69 | Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total penjualan tahun 2025 lebih kecil atau sama dengan Rp 15 miliar | Angka | Rp juta |  |

---

## 18. SHPR Primer

**Sumber:** Kuesioner SHPR Primer 2026.

**Responden:** Pengembang perumahan · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tabel rincian diisi per tipe unit (1 sampai 3 tipe, sesuai jawaban pembuka). Bagian V (diisi sendiri oleh petugas survei) tidak dimasukkan karena bukan pertanyaan ke responden. Harga rumah memakai tiga konfirmasi (diskon, bonus, spesifikasi).

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama Perusahaan | Teks |  |  |
| 2 | Alamat Perusahaan (dan kode pos) | Teks |  |  |
| 3 | Status Perusahaan (berdasarkan kepemilikan modal/saham): modal asing (%) | Persen | % |  |
| 4 | I.4 Tahun berdiri | Angka | tahun |  |
| 5 | Nama Pejabat Penanggung Jawab (minimal setingkat Manager) | Teks |  |  |
| 6 | Jabatan Pejabat Penanggung Jawab | Teks |  |  |
| 7 | Email Pejabat Penanggung Jawab | Teks |  |  |
| 8 | Nama PIC (korespondensi) | Teks |  |  |
| 9 | Jabatan PIC (korespondensi) | Teks |  |  |
| 10 | Email PIC (korespondensi) | Teks |  |  |
| 11 | Nomor Telepon | Teks |  |  |
| 12 | Nomor Faksimili | Teks |  |  |
| 13 | Total Nilai Penjualan Tahun 2025 (Rp juta) | Angka | Rp juta |  |
| 14 | *(disusun)* Ada berapa tipe unit/cluster yang dijual pada triwulan ini? (menentukan jumlah baris rincian) | Pilihan | 1 tipe / 2 tipe / 3 tipe |  |
| 15 | *(disusun)* Rincian perkembangan harga dan penjualan properti, baris 1: Nama Proyek | Teks |  |  |
| 16 | *(disusun)* Tipe Unit/Cluster (nama tipe unit pada suatu proyek, seperti alamanda, emerald, dll.; tipe kecil LB s.d. 36 m², menengah >36 s.d. 70 m², besar >70 m²) | Teks |  |  |
| 17 | *(disusun)* Luas Bangunan per unit (m²) | Angka | m² |  |
| 18 | *(disusun)* Luas Tanah per unit (m²) | Angka | m² |  |
| 19 | *(disusun)* Jumlah Kamar Tidur | Angka | kamar |  |
| 20 | *(disusun)* Jumlah Kamar Mandi | Angka | kamar |  |
| 21 | *(disusun)* Perkembangan triwulan periode survei: Harga Tanah (per m²), Rp ribu | Angka | Rp ribu/m² |  |
| 22 | *(disusun)* Jumlah Unit Dibangun | Angka | unit |  |
| 23 | *(disusun)* Penjualan properti per jenis pembayaran: Tunai, jumlah unit terjual (untuk tipe yang sama pada triwulan periode survei) | Angka | unit |  |
| 24 | *(disusun)* Tunai: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit |  |
| 25 | *(disusun)* Tunai Bertahap: jumlah unit terjual | Angka | unit |  |
| 26 | *(disusun)* Tunai Bertahap: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit |  |
| 27 | *(disusun)* KPR: jumlah unit terjual | Angka | unit |  |
| 28 | *(disusun)* KPR: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit |  |
| 29 | *(disusun)* Keterangan perkembangan: penyebab kenaikan harga maupun kondisi penjualan tertentu, termasuk apabila ada kenaikan harga penjualan unit rumah yang melebihi batas kewajaran | Teks |  |  |
| 30 | *(disusun)* Penjualan berdasarkan ketersediaan unit: Presales (Indent), jumlah unit (jumlah penjualan harus sama dengan gabungan jumlah unit per jenis pembayaran) | Angka | unit |  |
| 31 | *(disusun)* Penjualan berdasarkan ketersediaan unit: Ready Stock, jumlah unit | Angka | unit |  |
| 32 | *(disusun)* Rata-rata jangka waktu serah terima (dalam berapa bulan): rata-rata waktu yang dibutuhkan pengembang untuk melakukan serah terima kepada pembeli untuk seluruh unit yang terjual | Angka | bulan |  |
| 33 | *(disusun)* Pembatalan penjualan properti per jenis pembayaran: Tunai, jumlah unit batal terjual | Angka | unit |  |
| 34 | *(disusun)* Pembatalan penjualan: Tunai Bertahap, jumlah unit | Angka | unit |  |
| 35 | *(disusun)* Pembatalan penjualan: KPR, jumlah unit | Angka | unit |  |
| 36 | *(disusun)* Perkiraan triwulan berikutnya: Harga Tanah (per m²), Rp ribu | Angka | Rp ribu/m² |  |
| 37 | *(disusun)* Perkiraan triwulan berikutnya: Jumlah Unit Terjual, total (Tunai + Tunai Bertahap + KPR) | Angka | unit |  |
| 38 | *(disusun)* Perkiraan harga properti per jenis pembayaran: Tunai, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit |  |
| 39 | *(disusun)* Perkiraan harga: Tunai Bertahap, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit |  |
| 40 | *(disusun)* Perkiraan harga: KPR, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit |  |
| 41 | *(disusun)* Keterangan perkiraan: penyebab perkiraan kenaikan harga maupun kondisi penjualan tertentu | Teks |  |  |
| 42 | *(disusun)* Rincian perkembangan harga dan penjualan properti, baris 2: Nama Proyek | Teks |  | no. 14 = 2 tipe / 3 tipe |
| 43 | *(disusun)* Tipe Unit/Cluster (nama tipe unit pada suatu proyek, seperti alamanda, emerald, dll.; tipe kecil LB s.d. 36 m², menengah >36 s.d. 70 m², besar >70 m²) | Teks |  | no. 14 = 2 tipe / 3 tipe |
| 44 | *(disusun)* Luas Bangunan per unit (m²) | Angka | m² | no. 14 = 2 tipe / 3 tipe |
| 45 | *(disusun)* Luas Tanah per unit (m²) | Angka | m² | no. 14 = 2 tipe / 3 tipe |
| 46 | *(disusun)* Jumlah Kamar Tidur | Angka | kamar | no. 14 = 2 tipe / 3 tipe |
| 47 | *(disusun)* Jumlah Kamar Mandi | Angka | kamar | no. 14 = 2 tipe / 3 tipe |
| 48 | *(disusun)* Perkembangan triwulan periode survei: Harga Tanah (per m²), Rp ribu | Angka | Rp ribu/m² | no. 14 = 2 tipe / 3 tipe |
| 49 | *(disusun)* Jumlah Unit Dibangun | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 50 | *(disusun)* Penjualan properti per jenis pembayaran: Tunai, jumlah unit terjual (untuk tipe yang sama pada triwulan periode survei) | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 51 | *(disusun)* Tunai: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 2 tipe / 3 tipe |
| 52 | *(disusun)* Tunai Bertahap: jumlah unit terjual | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 53 | *(disusun)* Tunai Bertahap: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 2 tipe / 3 tipe |
| 54 | *(disusun)* KPR: jumlah unit terjual | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 55 | *(disusun)* KPR: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 2 tipe / 3 tipe |
| 56 | *(disusun)* Keterangan perkembangan: penyebab kenaikan harga maupun kondisi penjualan tertentu, termasuk apabila ada kenaikan harga penjualan unit rumah yang melebihi batas kewajaran | Teks |  | no. 14 = 2 tipe / 3 tipe |
| 57 | *(disusun)* Penjualan berdasarkan ketersediaan unit: Presales (Indent), jumlah unit (jumlah penjualan harus sama dengan gabungan jumlah unit per jenis pembayaran) | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 58 | *(disusun)* Penjualan berdasarkan ketersediaan unit: Ready Stock, jumlah unit | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 59 | *(disusun)* Rata-rata jangka waktu serah terima (dalam berapa bulan): rata-rata waktu yang dibutuhkan pengembang untuk melakukan serah terima kepada pembeli untuk seluruh unit yang terjual | Angka | bulan | no. 14 = 2 tipe / 3 tipe |
| 60 | *(disusun)* Pembatalan penjualan properti per jenis pembayaran: Tunai, jumlah unit batal terjual | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 61 | *(disusun)* Pembatalan penjualan: Tunai Bertahap, jumlah unit | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 62 | *(disusun)* Pembatalan penjualan: KPR, jumlah unit | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 63 | *(disusun)* Perkiraan triwulan berikutnya: Harga Tanah (per m²), Rp ribu | Angka | Rp ribu/m² | no. 14 = 2 tipe / 3 tipe |
| 64 | *(disusun)* Perkiraan triwulan berikutnya: Jumlah Unit Terjual, total (Tunai + Tunai Bertahap + KPR) | Angka | unit | no. 14 = 2 tipe / 3 tipe |
| 65 | *(disusun)* Perkiraan harga properti per jenis pembayaran: Tunai, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 2 tipe / 3 tipe |
| 66 | *(disusun)* Perkiraan harga: Tunai Bertahap, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 2 tipe / 3 tipe |
| 67 | *(disusun)* Perkiraan harga: KPR, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 2 tipe / 3 tipe |
| 68 | *(disusun)* Keterangan perkiraan: penyebab perkiraan kenaikan harga maupun kondisi penjualan tertentu | Teks |  | no. 14 = 2 tipe / 3 tipe |
| 69 | *(disusun)* Rincian perkembangan harga dan penjualan properti, baris 3: Nama Proyek | Teks |  | no. 14 = 3 tipe |
| 70 | *(disusun)* Tipe Unit/Cluster (nama tipe unit pada suatu proyek, seperti alamanda, emerald, dll.; tipe kecil LB s.d. 36 m², menengah >36 s.d. 70 m², besar >70 m²) | Teks |  | no. 14 = 3 tipe |
| 71 | *(disusun)* Luas Bangunan per unit (m²) | Angka | m² | no. 14 = 3 tipe |
| 72 | *(disusun)* Luas Tanah per unit (m²) | Angka | m² | no. 14 = 3 tipe |
| 73 | *(disusun)* Jumlah Kamar Tidur | Angka | kamar | no. 14 = 3 tipe |
| 74 | *(disusun)* Jumlah Kamar Mandi | Angka | kamar | no. 14 = 3 tipe |
| 75 | *(disusun)* Perkembangan triwulan periode survei: Harga Tanah (per m²), Rp ribu | Angka | Rp ribu/m² | no. 14 = 3 tipe |
| 76 | *(disusun)* Jumlah Unit Dibangun | Angka | unit | no. 14 = 3 tipe |
| 77 | *(disusun)* Penjualan properti per jenis pembayaran: Tunai, jumlah unit terjual (untuk tipe yang sama pada triwulan periode survei) | Angka | unit | no. 14 = 3 tipe |
| 78 | *(disusun)* Tunai: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 3 tipe |
| 79 | *(disusun)* Tunai Bertahap: jumlah unit terjual | Angka | unit | no. 14 = 3 tipe |
| 80 | *(disusun)* Tunai Bertahap: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 3 tipe |
| 81 | *(disusun)* KPR: jumlah unit terjual | Angka | unit | no. 14 = 3 tipe |
| 82 | *(disusun)* KPR: rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 3 tipe |
| 83 | *(disusun)* Keterangan perkembangan: penyebab kenaikan harga maupun kondisi penjualan tertentu, termasuk apabila ada kenaikan harga penjualan unit rumah yang melebihi batas kewajaran | Teks |  | no. 14 = 3 tipe |
| 84 | *(disusun)* Penjualan berdasarkan ketersediaan unit: Presales (Indent), jumlah unit (jumlah penjualan harus sama dengan gabungan jumlah unit per jenis pembayaran) | Angka | unit | no. 14 = 3 tipe |
| 85 | *(disusun)* Penjualan berdasarkan ketersediaan unit: Ready Stock, jumlah unit | Angka | unit | no. 14 = 3 tipe |
| 86 | *(disusun)* Rata-rata jangka waktu serah terima (dalam berapa bulan): rata-rata waktu yang dibutuhkan pengembang untuk melakukan serah terima kepada pembeli untuk seluruh unit yang terjual | Angka | bulan | no. 14 = 3 tipe |
| 87 | *(disusun)* Pembatalan penjualan properti per jenis pembayaran: Tunai, jumlah unit batal terjual | Angka | unit | no. 14 = 3 tipe |
| 88 | *(disusun)* Pembatalan penjualan: Tunai Bertahap, jumlah unit | Angka | unit | no. 14 = 3 tipe |
| 89 | *(disusun)* Pembatalan penjualan: KPR, jumlah unit | Angka | unit | no. 14 = 3 tipe |
| 90 | *(disusun)* Perkiraan triwulan berikutnya: Harga Tanah (per m²), Rp ribu | Angka | Rp ribu/m² | no. 14 = 3 tipe |
| 91 | *(disusun)* Perkiraan triwulan berikutnya: Jumlah Unit Terjual, total (Tunai + Tunai Bertahap + KPR) | Angka | unit | no. 14 = 3 tipe |
| 92 | *(disusun)* Perkiraan harga properti per jenis pembayaran: Tunai, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 3 tipe |
| 93 | *(disusun)* Perkiraan harga: Tunai Bertahap, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 3 tipe |
| 94 | *(disusun)* Perkiraan harga: KPR, rata-rata harga per unit (Rp juta) | Angka | Rp juta/unit | no. 14 = 3 tipe |
| 95 | *(disusun)* Keterangan perkiraan: penyebab perkiraan kenaikan harga maupun kondisi penjualan tertentu | Teks |  | no. 14 = 3 tipe |
| 96 | Berapa persen rata-rata kenaikan/penurunan harga rumah selama triwulan laporan? | Pilihan | 1-3% / >3-5% / >5-8% / >8-10% / >10%, sebutkan |  |
| 97 | a. Sebutkan faktor-faktor penyebab kenaikan harga: Realisasi Triwulan Laporan | Pilihan ganda | Kenaikan Bahan Bakar Minyak / Kenaikan Bahan Bangunan / Kenaikan Upah Pekerja / Biaya Perizinan Mahal / Penambahan Fasum/Fasos Perumahan / Lainnya, sebutkan |  |
| 98 | a. Sebutkan faktor-faktor penyebab kenaikan harga: Perkiraan Triwulan Berikutnya | Pilihan ganda | Kenaikan Bahan Bakar Minyak / Kenaikan Bahan Bangunan / Kenaikan Upah Pekerja / Biaya Perizinan Mahal / Penambahan Fasum/Fasos Perumahan / Lainnya, sebutkan |  |
| 99 | b. Jika terjadi penurunan, sebutkan faktor-faktor penyebab penurunan harga: Realisasi Triwulan Laporan | Pilihan ganda | Tidak terjadi penurunan harga / Penurunan Harga Bahan Bakar Minyak / Penurunan Harga Bahan Bangunan / Penurunan Upah Pekerja / Biaya Perizinan / Lainnya, sebutkan |  |
| 100 | b. Jika terjadi penurunan, sebutkan faktor-faktor penyebab penurunan harga: Perkiraan Triwulan Berikutnya | Pilihan ganda | Tidak terjadi penurunan harga / Penurunan Harga Bahan Bakar Minyak / Penurunan Harga Bahan Bangunan / Penurunan Upah Pekerja / Biaya Perizinan / Lainnya, sebutkan |  |
| 101 | Berapa persentase penggunaan bahan impor pada pembangunan properti Saudara? | Persen | % |  |
| 102 | Sebutkan jenis bahan impor terbesar yang digunakan oleh Saudara (maksimal 5 jenis) | Teks |  |  |
| 103 | Berapa rata-rata sumbangan kenaikan harga barang impor terhadap harga jual rumah? | Pilihan | < 5% / 5% - 10% / >10% - 15% / > 15%, sebutkan |  |
| 104 | Menurut Saudara, bagaimana prospek permintaan rumah pada triwulan yang akan datang? | Pilihan | Meningkat / Normal / Turun |  |
| 105 | Tipe rumah apa yang tingkat penjualannya diperkirakan tertinggi pada triwulan yang akan datang? | Pilihan | Kecil / Sedang / Besar |  |
| 106 | Sebutkan faktor utama yang menjadi penghambat bisnis perusahaan Saudara? | Pilihan ganda | Suku Bunga KPR / Uang Muka Rumah / Perijinan/Birokrasi / Kenaikan Harga Bahan Bangunan / Pajak / Keterbatasan Lahan / Penambahan Infrastruktur / Lainnya, sebutkan |  |
| 107 | Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: a. Dana sendiri: laba ditahan (%). Total 100% | Persen | % (total grup = 100%) |  |
| 108 | Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: a. Dana sendiri: modal disetor (%). Total 100% | Persen | % (total grup = 100%) |  |
| 109 | Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: a. Dana sendiri: Joint Venture (Konsorsium), sebutkan (%). Total 100% | Persen | % (total grup = 100%) |  |
| 110 | Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: a. Dana sendiri: lainnya, sebutkan (%). Total 100% | Persen | % (total grup = 100%) |  |
| 111 | Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: b. Pinjaman Bank (%). Total 100% | Persen | % (total grup = 100%) |  |
| 112 | Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: c. Pinjaman Lembaga Keuangan Non Bank (nasional/internasional) (%). Total 100% | Persen | % (total grup = 100%) |  |
| 113 | Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: d. Konsumen (%). Total 100% | Persen | % (total grup = 100%) |  |
| 114 | Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: e. Lainnya (%). Total 100% | Persen | % (total grup = 100%) |  |
| 115 | *(disusun)* Tipe rumah apa saja yang dijual developer Saudara? (menentukan rincian cara pembayaran konsumen) | Pilihan ganda | Tipe kecil / Tipe menengah / Tipe besar |  |
| 116 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe kecil, Cash Keras (%) | Persen | % (total grup = 100%) | no. 115 = Tipe kecil |
| 117 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe kecil, Cash Bertahap (%) | Persen | % (total grup = 100%) | no. 115 = Tipe kecil |
| 118 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe kecil, KPR (%) | Persen | % (total grup = 100%) | no. 115 = Tipe kecil |
| 119 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe kecil, Lainnya, sebutkan (%) | Persen | % (total grup = 100%) | no. 115 = Tipe kecil |
| 120 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe menengah, Cash Keras (%) | Persen | % (total grup = 100%) | no. 115 = Tipe menengah |
| 121 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe menengah, Cash Bertahap (%) | Persen | % (total grup = 100%) | no. 115 = Tipe menengah |
| 122 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe menengah, KPR (%) | Persen | % (total grup = 100%) | no. 115 = Tipe menengah |
| 123 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe menengah, Lainnya, sebutkan (%) | Persen | % (total grup = 100%) | no. 115 = Tipe menengah |
| 124 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe besar, Cash Keras (%) | Persen | % (total grup = 100%) | no. 115 = Tipe besar |
| 125 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe besar, Cash Bertahap (%) | Persen | % (total grup = 100%) | no. 115 = Tipe besar |
| 126 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe besar, KPR (%) | Persen | % (total grup = 100%) | no. 115 = Tipe besar |
| 127 | Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Tipe besar, Lainnya, sebutkan (%) | Persen | % (total grup = 100%) | no. 115 = Tipe besar |
| 128 | Apabila sumber pembiayaannya melalui KPR Bank, tingkat bunga yang dikenakan oleh bank adalah: | Pilihan | <= 12%, sebutkan / 12,1% - 13,0% / 13,1% - 14,0% / 14,1% - 15,0% / 15,1% - 16,0% / > 16,0%, sebutkan |  |

---

## 19. PPKom Apartemen

**Sumber:** Kuesioner PPKom 2026 per jenis properti.

**Responden:** Pengelola apartemen · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tabel C.1 hanya diisi untuk baris (tipe unit, lantai, tipe kamar) yang dimiliki properti. Harga sewa/jual dan service charge memakai tiga konfirmasi.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Segmen properti Apartemen: Sewa atau Jual (pilih salah satu) | Pilihan | Sewa / Jual |  |
| 2 | Nama Gedung/Apartemen | Teks |  |  |
| 3 | Alamat | Teks |  |  |
| 4 | Kabupaten/Kota | Teks |  |  |
| 5 | Provinsi | Teks |  |  |
| 6 | Nama Contact Person (1) | Teks |  |  |
| 7 | Nama Contact Person (2) | Teks |  |  |
| 8 | No. Telepon CP (1) | Teks |  |  |
| 9 | No. Telepon CP (2) | Teks |  |  |
| 10 | No. Faksimili | Teks |  |  |
| 11 | No. Mobile Phone CP (1) | Teks |  |  |
| 12 | No. Mobile Phone CP (2) | Teks |  |  |
| 13 | E-mail CP (1) | Teks |  |  |
| 14 | E-mail CP (2) | Teks |  |  |
| 15 | Developer | Teks |  |  |
| 16 | Penggunaan (pilih salah satu) | Pilihan | Single Used / Mixed used |  |
| 17 | B.3 Tahun launching | Angka | tahun |  |
| 18 | B.3 Tahun pembangunan pertama | Angka | tahun |  |
| 19 | B.3 Tahun operasional | Angka | tahun |  |
| 20 | Jumlah Lantai | Angka | lantai |  |
| 21 | Jumlah Unit | Angka | unit |  |
| 22 | Pembiayaan Proyek (Khusus Apartemen Jual): Dana Sendiri (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 23 | Pembiayaan Proyek (Khusus Apartemen Jual): Perbankan (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 24 | Pembiayaan Proyek (Khusus Apartemen Jual): Uang Muka Konsumen (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 25 | Pembiayaan Proyek (Khusus Apartemen Jual): Lainnya, Sebutkan (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 26 | *(disusun)* Tipe unit apa saja yang ada di properti ini? (hanya baris ini yang dirinci) | Pilihan ganda | Studio (1) / Studio (2) / 1 BR / 2 BR / 3 BR / Penthouse |  |
| 27 | *(disusun)* Studio (1): Luas (m²) per unit (Periode Triwulan Berjalan) | Angka | m² | no. 26 = Studio (1) |
| 28 | *(disusun)* Studio (1): Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | unit | no. 26 = Studio (1) |
| 29 | *(disusun)* Studio (1): Jumlah unit tersewa/terjual (Periode Triwulan Berjalan) | Angka | unit | no. 26 = Studio (1) |
| 30 | *(disusun)* Studio (1): Harga sewa per bulan atau harga jual per unit (achieved price) (Periode Triwulan Berjalan) | Angka | Rp juta | no. 26 = Studio (1) |
| 31 | *(disusun)* Studio (1): Service charge per unit (Periode Triwulan Berjalan) | Angka | Rp ribu/bulan | no. 26 = Studio (1) |
| 32 | *(disusun)* Studio (1): Luas (m²) per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = Studio (1) |
| 33 | *(disusun)* Studio (1): Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = Studio (1) |
| 34 | *(disusun)* Studio (1): Jumlah unit tersewa/terjual (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = Studio (1) |
| 35 | *(disusun)* Studio (1): Harga sewa per bulan atau harga jual per unit (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp juta | no. 26 = Studio (1) |
| 36 | *(disusun)* Studio (1): Service charge per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/bulan | no. 26 = Studio (1) |
| 37 | *(disusun)* Studio (2): Luas (m²) per unit (Periode Triwulan Berjalan) | Angka | m² | no. 26 = Studio (2) |
| 38 | *(disusun)* Studio (2): Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | unit | no. 26 = Studio (2) |
| 39 | *(disusun)* Studio (2): Jumlah unit tersewa/terjual (Periode Triwulan Berjalan) | Angka | unit | no. 26 = Studio (2) |
| 40 | *(disusun)* Studio (2): Harga sewa per bulan atau harga jual per unit (achieved price) (Periode Triwulan Berjalan) | Angka | Rp juta | no. 26 = Studio (2) |
| 41 | *(disusun)* Studio (2): Service charge per unit (Periode Triwulan Berjalan) | Angka | Rp ribu/bulan | no. 26 = Studio (2) |
| 42 | *(disusun)* Studio (2): Luas (m²) per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = Studio (2) |
| 43 | *(disusun)* Studio (2): Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = Studio (2) |
| 44 | *(disusun)* Studio (2): Jumlah unit tersewa/terjual (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = Studio (2) |
| 45 | *(disusun)* Studio (2): Harga sewa per bulan atau harga jual per unit (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp juta | no. 26 = Studio (2) |
| 46 | *(disusun)* Studio (2): Service charge per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/bulan | no. 26 = Studio (2) |
| 47 | *(disusun)* 1 BR: Luas (m²) per unit (Periode Triwulan Berjalan) | Angka | m² | no. 26 = 1 BR |
| 48 | *(disusun)* 1 BR: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | unit | no. 26 = 1 BR |
| 49 | *(disusun)* 1 BR: Jumlah unit tersewa/terjual (Periode Triwulan Berjalan) | Angka | unit | no. 26 = 1 BR |
| 50 | *(disusun)* 1 BR: Harga sewa per bulan atau harga jual per unit (achieved price) (Periode Triwulan Berjalan) | Angka | Rp juta | no. 26 = 1 BR |
| 51 | *(disusun)* 1 BR: Service charge per unit (Periode Triwulan Berjalan) | Angka | Rp ribu/bulan | no. 26 = 1 BR |
| 52 | *(disusun)* 1 BR: Luas (m²) per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = 1 BR |
| 53 | *(disusun)* 1 BR: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = 1 BR |
| 54 | *(disusun)* 1 BR: Jumlah unit tersewa/terjual (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = 1 BR |
| 55 | *(disusun)* 1 BR: Harga sewa per bulan atau harga jual per unit (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp juta | no. 26 = 1 BR |
| 56 | *(disusun)* 1 BR: Service charge per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/bulan | no. 26 = 1 BR |
| 57 | *(disusun)* 2 BR: Luas (m²) per unit (Periode Triwulan Berjalan) | Angka | m² | no. 26 = 2 BR |
| 58 | *(disusun)* 2 BR: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | unit | no. 26 = 2 BR |
| 59 | *(disusun)* 2 BR: Jumlah unit tersewa/terjual (Periode Triwulan Berjalan) | Angka | unit | no. 26 = 2 BR |
| 60 | *(disusun)* 2 BR: Harga sewa per bulan atau harga jual per unit (achieved price) (Periode Triwulan Berjalan) | Angka | Rp juta | no. 26 = 2 BR |
| 61 | *(disusun)* 2 BR: Service charge per unit (Periode Triwulan Berjalan) | Angka | Rp ribu/bulan | no. 26 = 2 BR |
| 62 | *(disusun)* 2 BR: Luas (m²) per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = 2 BR |
| 63 | *(disusun)* 2 BR: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = 2 BR |
| 64 | *(disusun)* 2 BR: Jumlah unit tersewa/terjual (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = 2 BR |
| 65 | *(disusun)* 2 BR: Harga sewa per bulan atau harga jual per unit (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp juta | no. 26 = 2 BR |
| 66 | *(disusun)* 2 BR: Service charge per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/bulan | no. 26 = 2 BR |
| 67 | *(disusun)* 3 BR: Luas (m²) per unit (Periode Triwulan Berjalan) | Angka | m² | no. 26 = 3 BR |
| 68 | *(disusun)* 3 BR: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | unit | no. 26 = 3 BR |
| 69 | *(disusun)* 3 BR: Jumlah unit tersewa/terjual (Periode Triwulan Berjalan) | Angka | unit | no. 26 = 3 BR |
| 70 | *(disusun)* 3 BR: Harga sewa per bulan atau harga jual per unit (achieved price) (Periode Triwulan Berjalan) | Angka | Rp juta | no. 26 = 3 BR |
| 71 | *(disusun)* 3 BR: Service charge per unit (Periode Triwulan Berjalan) | Angka | Rp ribu/bulan | no. 26 = 3 BR |
| 72 | *(disusun)* 3 BR: Luas (m²) per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = 3 BR |
| 73 | *(disusun)* 3 BR: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = 3 BR |
| 74 | *(disusun)* 3 BR: Jumlah unit tersewa/terjual (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = 3 BR |
| 75 | *(disusun)* 3 BR: Harga sewa per bulan atau harga jual per unit (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp juta | no. 26 = 3 BR |
| 76 | *(disusun)* 3 BR: Service charge per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/bulan | no. 26 = 3 BR |
| 77 | *(disusun)* Penthouse: Luas (m²) per unit (Periode Triwulan Berjalan) | Angka | m² | no. 26 = Penthouse |
| 78 | *(disusun)* Penthouse: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | unit | no. 26 = Penthouse |
| 79 | *(disusun)* Penthouse: Jumlah unit tersewa/terjual (Periode Triwulan Berjalan) | Angka | unit | no. 26 = Penthouse |
| 80 | *(disusun)* Penthouse: Harga sewa per bulan atau harga jual per unit (achieved price) (Periode Triwulan Berjalan) | Angka | Rp juta | no. 26 = Penthouse |
| 81 | *(disusun)* Penthouse: Service charge per unit (Periode Triwulan Berjalan) | Angka | Rp ribu/bulan | no. 26 = Penthouse |
| 82 | *(disusun)* Penthouse: Luas (m²) per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = Penthouse |
| 83 | *(disusun)* Penthouse: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = Penthouse |
| 84 | *(disusun)* Penthouse: Jumlah unit tersewa/terjual (Perkiraan Periode 1 Triwulan Ke depan) | Angka | unit | no. 26 = Penthouse |
| 85 | *(disusun)* Penthouse: Harga sewa per bulan atau harga jual per unit (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp juta | no. 26 = Penthouse |
| 86 | *(disusun)* Penthouse: Service charge per unit (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/bulan | no. 26 = Penthouse |
| 87 | Profil Penyewa/Pembeli: Lokal (dari Kota/Provinsi Setempat) (%) | Persen | % (total grup = 100%) |  |
| 88 | Profil Penyewa/Pembeli: Luar Kota/Provinsi (%) | Persen | % (total grup = 100%) |  |
| 89 | Profil Penyewa/Pembeli: Asing/Ekspatriat (%), sebutkan negaranya di bawah. Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 90 | Asing/Mancanegara, mayoritas: a. Negara … | Teks |  |  |
| 91 | Asing/Mancanegara, mayoritas: b. Negara … | Teks |  |  |
| 92 | Asing/Mancanegara, mayoritas: c. Negara … | Teks |  |  |
| 93 | Cara Pembayaran Pembeli (Khusus Apartemen Jual): Kredit Pemilikan Apartemen (KPA) (%) | Persen | % (total grup = 100%) | no. 1 = Jual |
| 94 | Cara Pembayaran Pembeli (Khusus Apartemen Jual): Cash Bertahap (%) | Persen | % (total grup = 100%) | no. 1 = Jual |
| 95 | Cara Pembayaran Pembeli (Khusus Apartemen Jual): Cash Keras (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 96 | Tingkat hunian dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 97 | Penyebab kenaikan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Daya beli meningkat / Suku bunga deposito menurun / Perekonomian membaik / Aktivitas bisnis meningkat / Ekspatriat meningkat / Harga/tarif sewa menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 96 = Naik |
| 98 | Penyebab penurunan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Daya beli menurun / Suku bunga deposito meningkat / Kurs Rupiah melemah/depresiasi / Isu perpajakan / Aktivitas bisnis menurun / Ekspatriat menurun / Persaingan usaha/kompetitor / Harga/tarif sewa meningkat / Lainnya, sebutkan | no. 96 = Turun |
| 99 | Tingkat hunian dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 100 | Penyebab kenaikan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Daya beli meningkat / Suku bunga deposito menurun / Perekonomian membaik / Aktivitas bisnis meningkat / Ekspatriat meningkat / Harga/tarif sewa menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 99 = Naik |
| 101 | Penyebab penurunan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Daya beli menurun / Suku bunga deposito meningkat / Kurs Rupiah melemah/depresiasi / Isu perpajakan / Aktivitas bisnis menurun / Ekspatriat menurun / Persaingan usaha/kompetitor / Harga/tarif sewa meningkat / Lainnya, sebutkan | no. 99 = Turun |
| 102 | Tarif sewa/harga jual dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 103 | Penyebab kenaikan tarif sewa/harga jual (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 102 = Naik |
| 104 | Penyebab penurunan tarif sewa/harga jual (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Pergeseran permintaan ke wil.lain / Lainnya, sebutkan | no. 102 = Turun |
| 105 | Tarif sewa/harga jual dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 106 | Penyebab kenaikan tarif sewa/harga jual (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 105 = Naik |
| 107 | Penyebab penurunan tarif sewa/harga jual (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Pergeseran permintaan ke wil.lain / Lainnya, sebutkan | no. 105 = Turun |
| 108 | Apakah tipe yang paling banyak/paling diminati konsumen? | Pilihan | Studio / 1BR / 2BR / 3BR / Penthouse |  |

---

## 20. PPKom Perkantoran

**Sumber:** Kuesioner PPKom 2026 per jenis properti.

**Responden:** Pengelola perkantoran · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tabel C.1 hanya diisi untuk baris (tipe unit, lantai, tipe kamar) yang dimiliki properti. Harga sewa/jual dan service charge memakai tiga konfirmasi.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Segmen properti Perkantoran: Sewa atau Jual (pilih salah satu) | Pilihan | Sewa / Jual |  |
| 2 | Nama Gedung/Perkantoran | Teks |  |  |
| 3 | Alamat | Teks |  |  |
| 4 | Kabupaten/Kota | Teks |  |  |
| 5 | Provinsi | Teks |  |  |
| 6 | Nama Contact Person (1) | Teks |  |  |
| 7 | Nama Contact Person (2) | Teks |  |  |
| 8 | No. Telepon CP (1) | Teks |  |  |
| 9 | No. Telepon CP (2) | Teks |  |  |
| 10 | No. Faksimili | Teks |  |  |
| 11 | No. Mobile Phone CP (1) | Teks |  |  |
| 12 | No. Mobile Phone CP (2) | Teks |  |  |
| 13 | E-mail CP (1) | Teks |  |  |
| 14 | E-mail CP (2) | Teks |  |  |
| 15 | Developer | Teks |  |  |
| 16 | B.2 Tahun launching | Angka | tahun |  |
| 17 | B.2 Tahun pembangunan pertama | Angka | tahun |  |
| 18 | B.2 Tahun operasional | Angka | tahun |  |
| 19 | Jumlah Lantai | Angka | lantai |  |
| 20 | Pembiayaan Proyek (Khusus Perkantoran Jual): Dana Sendiri (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 21 | Pembiayaan Proyek (Khusus Perkantoran Jual): Perbankan (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 22 | Pembiayaan Proyek (Khusus Perkantoran Jual): Uang Muka Konsumen (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 23 | Pembiayaan Proyek (Khusus Perkantoran Jual): Lainnya, Sebutkan (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 24 | Termin Pembayaran Sewa (Khusus Perkantoran Sewa) | Pilihan | (a) Bulanan / (b) Kuartalan / (c) Semesteran / (d) Tahunan / (e) 2 Tahun sekali / (f) 3 Tahun Sekali / (g) Lebih dari 3 Tahun | no. 1 = Sewa |
| 25 | *(disusun)* Tipe/lantai apa saja yang ada di properti ini? (hanya baris ini yang dirinci) | Pilihan ganda | Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail / Typical Floor (Lantai Tipikal) |  |
| 26 | *(disusun)* Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail: Total luasan (m²) (Periode Triwulan Berjalan) | Angka | m² | no. 25 = Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail |
| 27 | *(disusun)* Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail: Luasan leaseable/saleable (m²) (Periode Triwulan Berjalan) | Angka | m² | no. 25 = Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail |
| 28 | *(disusun)* Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail: Harga sewa/jual per m² (khusus sewa: per bulan) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² | no. 25 = Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail |
| 29 | *(disusun)* Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail: Service charge per unit (termasuk power, lighting, dan AC) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² | no. 25 = Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail |
| 30 | *(disusun)* Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail: Total luasan (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 25 = Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail |
| 31 | *(disusun)* Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail: Luasan leaseable/saleable (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 25 = Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail |
| 32 | *(disusun)* Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail: Harga sewa/jual per m² (khusus sewa: per bulan) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² | no. 25 = Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail |
| 33 | *(disusun)* Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail: Service charge per unit (termasuk power, lighting, dan AC) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² | no. 25 = Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail |
| 34 | *(disusun)* Typical Floor (Lantai Tipikal): Total luasan (m²) (Periode Triwulan Berjalan) | Angka | m² | no. 25 = Typical Floor (Lantai Tipikal) |
| 35 | *(disusun)* Typical Floor (Lantai Tipikal): Luasan leaseable/saleable (m²) (Periode Triwulan Berjalan) | Angka | m² | no. 25 = Typical Floor (Lantai Tipikal) |
| 36 | *(disusun)* Typical Floor (Lantai Tipikal): Harga sewa/jual per m² (khusus sewa: per bulan) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² | no. 25 = Typical Floor (Lantai Tipikal) |
| 37 | *(disusun)* Typical Floor (Lantai Tipikal): Service charge per unit (termasuk power, lighting, dan AC) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² | no. 25 = Typical Floor (Lantai Tipikal) |
| 38 | *(disusun)* Typical Floor (Lantai Tipikal): Total luasan (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 25 = Typical Floor (Lantai Tipikal) |
| 39 | *(disusun)* Typical Floor (Lantai Tipikal): Luasan leaseable/saleable (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 25 = Typical Floor (Lantai Tipikal) |
| 40 | *(disusun)* Typical Floor (Lantai Tipikal): Harga sewa/jual per m² (khusus sewa: per bulan) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² | no. 25 = Typical Floor (Lantai Tipikal) |
| 41 | *(disusun)* Typical Floor (Lantai Tipikal): Service charge per unit (termasuk power, lighting, dan AC) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² | no. 25 = Typical Floor (Lantai Tipikal) |
| 42 | Tingkat Hunian/Tingkat Penjualan (%) | Persen | % |  |
| 43 | Profil penyewa/pembeli mayoritas: a. Bidang Usaha … Negara … | Teks |  |  |
| 44 | Profil penyewa/pembeli mayoritas: b. Bidang Usaha … Negara … | Teks |  |  |
| 45 | Profil penyewa/pembeli mayoritas: c. Bidang Usaha … Negara … | Teks |  |  |
| 46 | Cara Pembayaran Pembeli (Khusus Perkantoran Jual): Kredit Pemilikan Perkantoran (%) | Persen | % (total grup = 100%) | no. 1 = Jual |
| 47 | Cara Pembayaran Pembeli (Khusus Perkantoran Jual): Cash Bertahap (%) | Persen | % (total grup = 100%) | no. 1 = Jual |
| 48 | Cara Pembayaran Pembeli (Khusus Perkantoran Jual): Cash Keras (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 49 | Tingkat hunian dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 50 | Penyebab kenaikan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Daya beli meningkat / Suku bunga deposito menurun / Perekonomian membaik / Aktivitas bisnis meningkat / Terdapat pembeli/penyewa baru / Ekspansi pembeli/penyewa lama / Harga/tarif sewa menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 49 = Naik |
| 51 | Penyebab penurunan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Daya beli menurun / Suku bunga deposito meningkat / Kurs Rupiah melemah/depresiasi / Isu perpajakan / Aktivitas bisnis menurun / Pembeli/Penyewa lama pindah / Pengurangan ruang/luas / Harga/tarif sewa meningkat / Lainnya, sebutkan | no. 49 = Turun |
| 52 | Tingkat hunian dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 53 | Penyebab kenaikan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Daya beli meningkat / Suku bunga deposito menurun / Perekonomian membaik / Aktivitas bisnis meningkat / Terdapat pembeli/penyewa baru / Ekspansi pembeli/penyewa lama / Harga/tarif sewa menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 52 = Naik |
| 54 | Penyebab penurunan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Daya beli menurun / Suku bunga deposito meningkat / Kurs Rupiah melemah/depresiasi / Isu perpajakan / Aktivitas bisnis menurun / Pembeli/Penyewa lama pindah / Pengurangan ruang/luas / Harga/tarif sewa meningkat / Lainnya, sebutkan | no. 52 = Turun |
| 55 | Tarif sewa/harga jual dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 56 | Penyebab kenaikan tarif sewa/harga jual (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah melemah / Tingginya biaya operasional / Lainnya, sebutkan | no. 55 = Naik |
| 57 | Penyebab penurunan tarif sewa/harga jual (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Pergeseran permintaan ke wil.lain / Lainnya, sebutkan | no. 55 = Turun |
| 58 | Tarif sewa/harga jual dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 59 | Penyebab kenaikan tarif sewa/harga jual (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah melemah / Tingginya biaya operasional / Lainnya, sebutkan | no. 58 = Naik |
| 60 | Penyebab penurunan tarif sewa/harga jual (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Pergeseran permintaan ke wil.lain / Lainnya, sebutkan | no. 58 = Turun |
| 61 | Pertimbangan tenant menyewa/membeli di gedung ini: | Pilihan ganda | Lokasi yang strategis / Grup usaha yang sama berada pada perkantoran ini / Gedung/perkantoran dimiliki oleh grup usaha/shareholders / Menghindari kemacetan / Banyak tenant besar yang bergabung di gedung/perkantoran ini / Harga sewa/beli yang relatif murah / Lainnya, sebutkan |  |
| 62 | Tujuan konsumen membeli unit (Khusus Perkantoran Jual): a) Ditempati (%) | Persen | % (total grup = 100%) | no. 1 = Jual |
| 63 | Tujuan konsumen membeli unit (Khusus Perkantoran Jual): b) Disewakan (diinvestasikan) (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |

---

## 21. PPKom Retail

**Sumber:** Kuesioner PPKom 2026 per jenis properti.

**Responden:** Pengelola retail · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tabel C.1 hanya diisi untuk baris (tipe unit, lantai, tipe kamar) yang dimiliki properti. Harga sewa/jual dan service charge memakai tiga konfirmasi.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Segmen properti Retail: Sewa atau Jual (pilih salah satu) | Pilihan | Sewa / Jual |  |
| 2 | Nama Bangunan Retail (inc. Mall) | Teks |  |  |
| 3 | Alamat | Teks |  |  |
| 4 | Kabupaten/Kota | Teks |  |  |
| 5 | Provinsi | Teks |  |  |
| 6 | Nama Contact Person (1) | Teks |  |  |
| 7 | Nama Contact Person (2) | Teks |  |  |
| 8 | No. Telepon CP (1) | Teks |  |  |
| 9 | No. Telepon CP (2) | Teks |  |  |
| 10 | No. Faksimili | Teks |  |  |
| 11 | No. Mobile Phone CP (1) | Teks |  |  |
| 12 | No. Mobile Phone CP (2) | Teks |  |  |
| 13 | E-mail CP (1) | Teks |  |  |
| 14 | E-mail CP (2) | Teks |  |  |
| 15 | Developer | Teks |  |  |
| 16 | B.2 Tahun launching | Angka | tahun |  |
| 17 | B.2 Tahun pembangunan pertama | Angka | tahun |  |
| 18 | B.2 Tahun operasional | Angka | tahun |  |
| 19 | Jumlah Unit Kios/Stan Tetap | Angka | unit |  |
| 20 | Jumlah Lantai | Angka | lantai |  |
| 21 | Pembiayaan Proyek (Khusus Retail Jual): Dana Sendiri (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 22 | Pembiayaan Proyek (Khusus Retail Jual): Perbankan (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 23 | Pembiayaan Proyek (Khusus Retail Jual): Uang Muka Konsumen (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 24 | Pembiayaan Proyek (Khusus Retail Jual): Lainnya, Sebutkan (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 25 | Termin Pembayaran Sewa (Khusus Retail Sewa) | Pilihan | (a) Bulanan / (b) Kuartalan / (c) Semesteran / (d) Tahunan / (e) 2 Tahun sekali / (f) 3 Tahun Sekali / (g) Lebih dari 3 Tahun | no. 1 = Sewa |
| 26 | *(disusun)* Tipe/lantai apa saja yang ada di properti ini? (hanya baris ini yang dirinci) | Pilihan ganda | Ground Floor (Lantai Dasar) / Typical Floor (Lantai Tipikal) |  |
| 27 | *(disusun)* Ground Floor (Lantai Dasar): Total luasan (m²) (Periode Triwulan Berjalan) | Angka | m² | no. 26 = Ground Floor (Lantai Dasar) |
| 28 | *(disusun)* Ground Floor (Lantai Dasar): Luasan leaseable/saleable (m²) (Periode Triwulan Berjalan) | Angka | m² | no. 26 = Ground Floor (Lantai Dasar) |
| 29 | *(disusun)* Ground Floor (Lantai Dasar): Harga sewa/jual per m² (tidak termasuk power, lighting, dan AC) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² | no. 26 = Ground Floor (Lantai Dasar) |
| 30 | *(disusun)* Ground Floor (Lantai Dasar): Service charge per m² per bulan (Periode Triwulan Berjalan) | Angka | Rp ribu/m² | no. 26 = Ground Floor (Lantai Dasar) |
| 31 | *(disusun)* Ground Floor (Lantai Dasar): Total luasan (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = Ground Floor (Lantai Dasar) |
| 32 | *(disusun)* Ground Floor (Lantai Dasar): Luasan leaseable/saleable (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = Ground Floor (Lantai Dasar) |
| 33 | *(disusun)* Ground Floor (Lantai Dasar): Harga sewa/jual per m² (tidak termasuk power, lighting, dan AC) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² | no. 26 = Ground Floor (Lantai Dasar) |
| 34 | *(disusun)* Ground Floor (Lantai Dasar): Service charge per m² per bulan (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² | no. 26 = Ground Floor (Lantai Dasar) |
| 35 | *(disusun)* Typical Floor (Lantai Tipikal): Total luasan (m²) (Periode Triwulan Berjalan) | Angka | m² | no. 26 = Typical Floor (Lantai Tipikal) |
| 36 | *(disusun)* Typical Floor (Lantai Tipikal): Luasan leaseable/saleable (m²) (Periode Triwulan Berjalan) | Angka | m² | no. 26 = Typical Floor (Lantai Tipikal) |
| 37 | *(disusun)* Typical Floor (Lantai Tipikal): Harga sewa/jual per m² (tidak termasuk power, lighting, dan AC) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² | no. 26 = Typical Floor (Lantai Tipikal) |
| 38 | *(disusun)* Typical Floor (Lantai Tipikal): Service charge per m² per bulan (Periode Triwulan Berjalan) | Angka | Rp ribu/m² | no. 26 = Typical Floor (Lantai Tipikal) |
| 39 | *(disusun)* Typical Floor (Lantai Tipikal): Total luasan (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = Typical Floor (Lantai Tipikal) |
| 40 | *(disusun)* Typical Floor (Lantai Tipikal): Luasan leaseable/saleable (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² | no. 26 = Typical Floor (Lantai Tipikal) |
| 41 | *(disusun)* Typical Floor (Lantai Tipikal): Harga sewa/jual per m² (tidak termasuk power, lighting, dan AC) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² | no. 26 = Typical Floor (Lantai Tipikal) |
| 42 | *(disusun)* Typical Floor (Lantai Tipikal): Service charge per m² per bulan (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² | no. 26 = Typical Floor (Lantai Tipikal) |
| 43 | Tingkat Hunian/Tingkat Penjualan (%) | Persen | % |  |
| 44 | Profil Penyewa/Pembeli: a. Food and Beverage (inc. foodcourt) (%) | Persen | % (total grup = 100%) |  |
| 45 | Profil Penyewa/Pembeli: b. Specialty Store (inc. fashion, watch, jewelry, shoes & bags, optic) (%) | Persen | % (total grup = 100%) |  |
| 46 | Profil Penyewa/Pembeli: c. Department Store (%) | Persen | % (total grup = 100%) |  |
| 47 | Profil Penyewa/Pembeli: d. Hypermart/Supermarket (%) | Persen | % (total grup = 100%) |  |
| 48 | Profil Penyewa/Pembeli: e. Mini Anchor/Big Tenant (inc. electronic solution, gramedia, ace hardware) (%) | Persen | % (total grup = 100%) |  |
| 49 | Profil Penyewa/Pembeli: f. Entertainment (inc. amazone, timezone, inul vista, dll) (%) | Persen | % (total grup = 100%) |  |
| 50 | Profil Penyewa/Pembeli: g. Cinema (%) | Persen | % (total grup = 100%) |  |
| 51 | Cara Pembayaran Pembeli (Khusus Retail Jual): Kredit Pemilikan Unit/Stan (%) | Persen | % (total grup = 100%) | no. 1 = Jual |
| 52 | Cara Pembayaran Pembeli (Khusus Retail Jual): Cash Bertahap (%) | Persen | % (total grup = 100%) | no. 1 = Jual |
| 53 | Cara Pembayaran Pembeli (Khusus Retail Jual): Cash Keras (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |
| 54 | Tingkat hunian dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 55 | Penyebab kenaikan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Daya beli meningkat / Suku bunga deposito menurun / Perekonomian membaik / Aktivitas bisnis meningkat / Terdapat pembeli/penyewa baru / Ekspansi pembeli/penyewa lama / Harga/tarif sewa menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 54 = Naik |
| 56 | Penyebab penurunan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Daya beli menurun / Suku bunga deposito meningkat / Kurs Rupiah melemah/depresiasi / Isu perpajakan / Aktivitas bisnis menurun / Pembeli/Penyewa lama pindah / Pengurangan ruang/luas / Harga/tarif sewa meningkat / Lainnya, sebutkan | no. 54 = Turun |
| 57 | Tingkat hunian dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 58 | Penyebab kenaikan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Daya beli meningkat / Suku bunga deposito menurun / Perekonomian membaik / Aktivitas bisnis meningkat / Terdapat pembeli/penyewa baru / Ekspansi pembeli/penyewa lama / Harga/tarif sewa menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 57 = Naik |
| 59 | Penyebab penurunan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Daya beli menurun / Suku bunga deposito meningkat / Kurs Rupiah melemah/depresiasi / Isu perpajakan / Aktivitas bisnis menurun / Pembeli/Penyewa lama pindah / Pengurangan ruang/luas / Harga/tarif sewa meningkat / Lainnya, sebutkan | no. 57 = Turun |
| 60 | Tarif sewa/harga jual dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 61 | Penyebab kenaikan tarif sewa/harga jual (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah melemah / Tingginya biaya operasional / Lainnya, sebutkan | no. 60 = Naik |
| 62 | Penyebab penurunan tarif sewa/harga jual (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Pergeseran permintaan ke wil.lain / Lainnya, sebutkan | no. 60 = Turun |
| 63 | Tarif sewa/harga jual dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 64 | Penyebab kenaikan tarif sewa/harga jual (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah melemah / Tingginya biaya operasional / Lainnya, sebutkan | no. 63 = Naik |
| 65 | Penyebab penurunan tarif sewa/harga jual (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Pergeseran permintaan ke wil.lain / Lainnya, sebutkan | no. 63 = Turun |
| 66 | Alasan tenant menyewa/membeli di bangunan retail ini: | Pilihan ganda | Lokasi yang strategis / Grup usaha yang sama berada pada bangunan retail ini / Bangunan retail dimiliki oleh grup usaha/shareholders / Perluasan pasar/market / Banyak tenant besar yang bergabung di bangunan retail ini / Harga sewa/beli yang relatif murah / Lainnya, sebutkan |  |
| 67 | Tujuan konsumen membeli unit (Khusus Retail Jual): a) Ditempati (%) | Persen | % (total grup = 100%) | no. 1 = Jual |
| 68 | Tujuan konsumen membeli unit (Khusus Retail Jual): b) Disewakan (diinvestasikan) (%). Total angka % harus 100% | Persen | % (total grup = 100%) | no. 1 = Jual |

---

## 22. PPKom Lahan Industri

**Sumber:** Kuesioner PPKom 2026 per jenis properti.

**Responden:** Pengelola lahan industri · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tabel C.1 hanya diisi untuk baris (tipe unit, lantai, tipe kamar) yang dimiliki properti. Harga sewa/jual dan service charge memakai tiga konfirmasi.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Segmen properti Lahan Industri: Sewa atau Jual (pilih salah satu) | Pilihan | Sewa / Jual |  |
| 2 | Nama Lahan Industri (Proyek) | Teks |  |  |
| 3 | Alamat | Teks |  |  |
| 4 | Kabupaten/Kota | Teks |  |  |
| 5 | Provinsi | Teks |  |  |
| 6 | Nama Contact Person (1) | Teks |  |  |
| 7 | Nama Contact Person (2) | Teks |  |  |
| 8 | No. Telepon CP (1) | Teks |  |  |
| 9 | No. Telepon CP (2) | Teks |  |  |
| 10 | No. Faksimili | Teks |  |  |
| 11 | No. Mobile Phone CP (1) | Teks |  |  |
| 12 | No. Mobile Phone CP (2) | Teks |  |  |
| 13 | E-mail CP (1) | Teks |  |  |
| 14 | E-mail CP (2) | Teks |  |  |
| 15 | Developer | Teks |  |  |
| 16 | B.2 Tahun launching | Angka | tahun |  |
| 17 | B.2 Tahun pembangunan pertama | Angka | tahun |  |
| 18 | B.2 Tahun operasional | Angka | tahun |  |
| 19 | Pembiayaan Proyek: Dana Sendiri (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 20 | Pembiayaan Proyek: Perbankan (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 21 | Pembiayaan Proyek: Uang Muka Konsumen (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 22 | Pembiayaan Proyek: Lainnya, Sebutkan (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 23 | Termin Pembayaran Sewa (Khusus Lahan Industri Sewa) | Pilihan | (a) Bulanan / (b) Kuartalan / (c) Semesteran / (d) Tahunan / (e) 2 Tahun sekali / (f) 3 Tahun Sekali / (g) Lebih dari 3 Tahun | no. 1 = Sewa |
| 24 | *(disusun)* Lahan Industri: Luas area yang tersedia (m²) (Periode Triwulan Berjalan) | Angka | m² |  |
| 25 | *(disusun)* Lahan Industri: Luas area yang terjual/tersewa (m²) (Periode Triwulan Berjalan) | Angka | m² |  |
| 26 | *(disusun)* Lahan Industri: Harga/tarif sewa per m² per bulan (achieved price, termasuk sinking fund) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² |  |
| 27 | *(disusun)* Lahan Industri: Luas area yang tersedia (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² |  |
| 28 | *(disusun)* Lahan Industri: Luas area yang terjual/tersewa (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² |  |
| 29 | *(disusun)* Lahan Industri: Harga/tarif sewa per m² per bulan (achieved price, termasuk sinking fund) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² |  |
| 30 | Profil pembeli/penyewa: Domestik (%) | Persen | % (total grup = 100%) |  |
| 31 | Profil pembeli/penyewa: Asing/Mancanegara (%), mayoritas dari negara di bawah | Persen | % (total grup = 100%) |  |
| 32 | Profil pembeli/penyewa mayoritas: a. Bidang Usaha … Negara … | Teks |  |  |
| 33 | Profil pembeli/penyewa mayoritas: b. Bidang Usaha … Negara … | Teks |  |  |
| 34 | Profil pembeli/penyewa mayoritas: c. Bidang Usaha … Negara … | Teks |  |  |
| 35 | Tingkat hunian dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 36 | Penyebab kenaikan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Perekonomian membaik / Aktivitas bisnis meningkat / Suku bunga deposito menurun / Terdapat pembeli/penyewa baru / Ekspansi pembeli/penyewa lama / Harga jual/tarif sewa menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 35 = Naik |
| 37 | Penyebab penurunan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Perekonomian memburuk / Aktivitas bisnis menurun / Suku bunga deposito meningkat / Pengurangan ruang/luas / Harga jual/tarif sewa meningkat / Lainnya, sebutkan | no. 35 = Turun |
| 38 | Tingkat hunian dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 39 | Penyebab kenaikan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Perekonomian membaik / Aktivitas bisnis meningkat / Suku bunga deposito menurun / Terdapat pembeli/penyewa baru / Ekspansi pembeli/penyewa lama / Harga jual/tarif sewa menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 38 = Naik |
| 40 | Penyebab penurunan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Perekonomian memburuk / Aktivitas bisnis menurun / Suku bunga deposito meningkat / Pengurangan ruang/luas / Harga jual/tarif sewa meningkat / Lainnya, sebutkan | no. 38 = Turun |
| 41 | Harga/tarif sewa lahan industri dibanding triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 42 | Penyebab kenaikan harga jual/tarif sewa lahan (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 41 = Naik |
| 43 | Penyebab penurunan harga jual/tarif sewa lahan (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Promo rate / Lainnya, sebutkan | no. 41 = Turun |
| 44 | Harga/tarif sewa lahan industri dibanding triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 45 | Penyebab kenaikan harga jual/tarif sewa lahan (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 44 = Naik |
| 46 | Penyebab penurunan harga jual/tarif sewa lahan (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Promo rate / Lainnya, sebutkan | no. 44 = Turun |
| 47 | Tujuan konsumen membeli unit: a) Dipergunakan sendiri (%) | Persen | % (total grup = 100%) |  |
| 48 | Tujuan konsumen membeli unit: b) Disewakan (diinvestasikan) (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |

---

## 23. PPKom Warehouse (Pergudangan)

**Sumber:** Kuesioner PPKom 2026 per jenis properti.

**Responden:** Pengelola warehouse (pergudangan) · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tabel C.1 hanya diisi untuk baris (tipe unit, lantai, tipe kamar) yang dimiliki properti. Harga sewa/jual dan service charge memakai tiga konfirmasi.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama Bangunan Gudang (Project) | Teks |  |  |
| 2 | Alamat | Teks |  |  |
| 3 | Kabupaten/Kota | Teks |  |  |
| 4 | Provinsi | Teks |  |  |
| 5 | Nama Contact Person (1) | Teks |  |  |
| 6 | Nama Contact Person (2) | Teks |  |  |
| 7 | No. Telepon CP (1) | Teks |  |  |
| 8 | No. Telepon CP (2) | Teks |  |  |
| 9 | No. Faksimili | Teks |  |  |
| 10 | No. Mobile Phone CP (1) | Teks |  |  |
| 11 | No. Mobile Phone CP (2) | Teks |  |  |
| 12 | E-mail CP (1) | Teks |  |  |
| 13 | E-mail CP (2) | Teks |  |  |
| 14 | Developer | Teks |  |  |
| 15 | B.2 Tahun launching | Angka | tahun |  |
| 16 | B.2 Tahun pembangunan pertama | Angka | tahun |  |
| 17 | B.2 Tahun operasional | Angka | tahun |  |
| 18 | Pembiayaan Proyek: Dana Sendiri (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 19 | Pembiayaan Proyek: Perbankan (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 20 | Pembiayaan Proyek: Uang Muka Konsumen (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 21 | Pembiayaan Proyek: Lainnya, Sebutkan (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 22 | *(disusun)* Warehouse Complex: Luas area yang tersedia (Ha) (Periode Triwulan Berjalan) | Angka | Ha |  |
| 23 | *(disusun)* Warehouse Complex: Luas area yang terjual (Ha) (Periode Triwulan Berjalan) | Angka | Ha |  |
| 24 | *(disusun)* Warehouse Complex: Harga jual per m² (achieved price) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² |  |
| 25 | *(disusun)* Warehouse Complex: Luas area yang tersedia (Ha) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Ha |  |
| 26 | *(disusun)* Warehouse Complex: Luas area yang terjual (Ha) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Ha |  |
| 27 | *(disusun)* Warehouse Complex: Harga jual per m² (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² |  |
| 28 | Profil pembeli: Domestik (%) | Persen | % (total grup = 100%) |  |
| 29 | Profil pembeli: Asing/Mancanegara (%), mayoritas dari negara di bawah | Persen | % (total grup = 100%) |  |
| 30 | Profil pembeli mayoritas: a. Bidang Usaha … Negara … | Teks |  |  |
| 31 | Profil pembeli mayoritas: b. Bidang Usaha … Negara … | Teks |  |  |
| 32 | Profil pembeli mayoritas: c. Bidang Usaha … Negara … | Teks |  |  |
| 33 | Tingkat hunian dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 34 | Penyebab kenaikan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Perekonomian membaik / Aktivitas bisnis meningkat / Suku bunga deposito menurun / Terdapat pembeli baru / Ekspansi pembeli lama / Harga jual menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 33 = Naik |
| 35 | Penyebab penurunan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Perekonomian memburuk / Aktivitas bisnis menurun / Suku bunga deposito meningkat / Pengurangan ruang/luas / Harga jual meningkat / Lainnya, sebutkan | no. 33 = Turun |
| 36 | Tingkat hunian dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 37 | Penyebab kenaikan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Perekonomian membaik / Aktivitas bisnis meningkat / Suku bunga deposito menurun / Terdapat pembeli baru / Ekspansi pembeli lama / Harga jual menurun / Lokasi yang strategis / Lainnya, sebutkan | no. 36 = Naik |
| 38 | Penyebab penurunan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Perekonomian memburuk / Aktivitas bisnis menurun / Suku bunga deposito meningkat / Pengurangan ruang/luas / Harga jual meningkat / Lainnya, sebutkan | no. 36 = Turun |
| 39 | Harga jual bangunan (gudang) dibanding triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Penyebab kenaikan harga jual bangunan gudang (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 39 = Naik |
| 41 | Penyebab penurunan harga jual bangunan gudang (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Promo rate / Lainnya, sebutkan | no. 39 = Turun |
| 42 | Harga jual bangunan (gudang) dibanding triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Penyebab kenaikan harga jual bangunan gudang (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 42 = Naik |
| 44 | Penyebab penurunan harga jual bangunan gudang (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Promo rate / Lainnya, sebutkan | no. 42 = Turun |
| 45 | Tujuan konsumen membeli bangunan gudang: a) Dipergunakan sendiri (%) | Persen | % (total grup = 100%) |  |
| 46 | Tujuan konsumen membeli bangunan gudang: b) Disewakan (diinvestasikan) (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |

---

## 24. PPKom Convention Hall

**Sumber:** Kuesioner PPKom 2026 per jenis properti.

**Responden:** Pengelola convention hall · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tabel C.1 hanya diisi untuk baris (tipe unit, lantai, tipe kamar) yang dimiliki properti. Harga sewa/jual dan service charge memakai tiga konfirmasi.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama Gedung/Bangunan | Teks |  |  |
| 2 | Alamat | Teks |  |  |
| 3 | Kabupaten/Kota | Teks |  |  |
| 4 | Provinsi | Teks |  |  |
| 5 | Nama Contact Person (1) | Teks |  |  |
| 6 | Nama Contact Person (2) | Teks |  |  |
| 7 | No. Telepon CP (1) | Teks |  |  |
| 8 | No. Telepon CP (2) | Teks |  |  |
| 9 | No. Faksimili | Teks |  |  |
| 10 | No. Mobile Phone CP (1) | Teks |  |  |
| 11 | No. Mobile Phone CP (2) | Teks |  |  |
| 12 | E-mail CP (1) | Teks |  |  |
| 13 | E-mail CP (2) | Teks |  |  |
| 14 | Jenis (pilih salah satu): Stand Alone / Hotel Facility / Office Facility | Pilihan | Stand Alone / Hotel Facility / Office Facility |  |
| 15 | Developer | Teks |  |  |
| 16 | B.2 Tahun launching | Angka | tahun |  |
| 17 | B.2 Tahun pembangunan pertama | Angka | tahun |  |
| 18 | B.2 Tahun operasional | Angka | tahun |  |
| 19 | Kapasitas (orang) | Angka | orang |  |
| 20 | Pembiayaan Proyek: Dana Sendiri (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 21 | Pembiayaan Proyek: Perbankan (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 22 | Pembiayaan Proyek: Lainnya, Sebutkan (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 23 | *(disusun)* Convention Hall: Luas area yang tersedia untuk disewakan (m²) (Periode Triwulan Berjalan) | Angka | m² |  |
| 24 | *(disusun)* Convention Hall: Luas area yang dipergunakan (m²) (Periode Triwulan Berjalan) | Angka | m² |  |
| 25 | *(disusun)* Convention Hall: Harga sewa per m² per bulan (achieved price/rate) (Periode Triwulan Berjalan) | Angka | Rp ribu/m² |  |
| 26 | *(disusun)* Convention Hall: Luas area yang tersedia untuk disewakan (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² |  |
| 27 | *(disusun)* Convention Hall: Luas area yang dipergunakan (m²) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | m² |  |
| 28 | *(disusun)* Convention Hall: Harga sewa per m² per bulan (achieved price/rate) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/m² |  |
| 29 | Profil penyewa: Domestik (%) | Persen | % (total grup = 100%) |  |
| 30 | Profil penyewa: Asing/Mancanegara (%), mayoritas dari negara di bawah | Persen | % (total grup = 100%) |  |
| 31 | Asing/Mancanegara, mayoritas: a. Negara … | Teks |  |  |
| 32 | Asing/Mancanegara, mayoritas: b. Negara … | Teks |  |  |
| 33 | Asing/Mancanegara, mayoritas: c. Negara … | Teks |  |  |
| 34 | Tujuan utama penggunaan convention hall: a) Pernikahan (wedding) (%) | Persen | % (total grup = 100%) |  |
| 35 | Tujuan utama penggunaan convention hall: b) Meeting (%) | Persen | % (total grup = 100%) |  |
| 36 | Tujuan utama penggunaan convention hall: c) Conference (%) | Persen | % (total grup = 100%) |  |
| 37 | Tujuan utama penggunaan convention hall: d) Pameran (exhibition) (%) | Persen | % (total grup = 100%) |  |
| 38 | Tujuan utama penggunaan convention hall: e) Lainnya, sebutkan (%) | Persen | % (total grup = 100%) |  |
| 39 | Tingkat hunian dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 40 | Penyebab kenaikan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Kegiatan MICE meningkat (inc. wedding) / Promo rate / Lainnya, sebutkan | no. 39 = Naik |
| 41 | Penyebab penurunan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Kegiatan MICE turun / Faktor keamanan / Persaingan usaha/kompetitor / Harga/tarif sewa meningkat / Aturan pemerintah / Lainnya, sebutkan | no. 39 = Turun |
| 42 | Tingkat hunian dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 43 | Penyebab kenaikan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Kegiatan MICE meningkat (inc. wedding) / Promo rate / Lainnya, sebutkan | no. 42 = Naik |
| 44 | Penyebab penurunan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Kegiatan MICE turun / Faktor keamanan / Persaingan usaha/kompetitor / Harga/tarif sewa meningkat / Aturan pemerintah / Lainnya, sebutkan | no. 42 = Turun |
| 45 | Tarif sewa gedung/bangunan dibanding triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 46 | Penyebab kenaikan tarif sewa gedung/bangunan (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 45 = Naik |
| 47 | Penyebab penurunan tarif sewa gedung/bangunan (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Promo rate / Lainnya, sebutkan | no. 45 = Turun |
| 48 | Tarif sewa gedung/bangunan dibanding triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 49 | Penyebab kenaikan tarif sewa gedung/bangunan (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 48 = Naik |
| 50 | Penyebab penurunan tarif sewa gedung/bangunan (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Promo rate / Lainnya, sebutkan | no. 48 = Turun |
| 51 | Jenis convention hall mana yang berkinerja lebih baik TW ini? (Periode Triwulan Berjalan) | Pilihan | Stand Alone / Hotel Facility / Office Facility |  |
| 52 | Jenis convention hall mana yang berkinerja lebih baik? (Perkiraan Periode 1 Triwulan Ke depan) | Pilihan | Stand Alone / Hotel Facility / Office Facility |  |

---

## 25. PPKom Hotel

**Sumber:** Kuesioner PPKom 2026 per jenis properti.

**Responden:** Pengelola hotel · **Frekuensi:** Triwulanan · **Periode:** triwulan ini (dibandingkan triwulan lalu)

Tabel C.1 hanya diisi untuk baris (tipe unit, lantai, tipe kamar) yang dimiliki properti. Harga sewa/jual dan service charge memakai tiga konfirmasi.

| No | Pertanyaan | Jawaban | Pilihan / satuan | Muncul bila |
| --- | --- | --- | --- | --- |
| 1 | Nama Hotel | Teks |  |  |
| 2 | Alamat | Teks |  |  |
| 3 | Kabupaten/Kota | Teks |  |  |
| 4 | Provinsi | Teks |  |  |
| 5 | Nama Contact Person (1) | Teks |  |  |
| 6 | Nama Contact Person (2) | Teks |  |  |
| 7 | Jabatan Contact Person (1) | Teks |  |  |
| 8 | Jabatan Contact Person (2) | Teks |  |  |
| 9 | No. Telepon CP (1) | Teks |  |  |
| 10 | No. Telepon CP (2) | Teks |  |  |
| 11 | No. Faksimili | Teks |  |  |
| 12 | No. Mobile Phone CP (1) | Teks |  |  |
| 13 | No. Mobile Phone CP (2) | Teks |  |  |
| 14 | E-mail CP (1) | Teks |  |  |
| 15 | E-mail CP (2) | Teks |  |  |
| 16 | Kelas/Bintang (pilih salah satu) | Pilihan | Bintang 3 / Bintang 4 / Bintang 5 |  |
| 17 | Developer | Teks |  |  |
| 18 | Kategori Hotel | Pilihan | Chain Hotel / Non Chain Hotel |  |
| 19 | B.3 Tahun launching | Angka | tahun |  |
| 20 | B.3 Tahun pembangunan pertama | Angka | tahun |  |
| 21 | B.3 Tahun operasional | Angka | tahun |  |
| 22 | Jumlah Lantai | Angka | lantai |  |
| 23 | Jumlah Unit/Kamar | Angka | kamar |  |
| 24 | Fasilitas Hotel | Pilihan ganda | Ruang Meeting / Ballroom / Kolam Renang / Spa/Sauna/Gym / Tennis Court / Lainnya, sebutkan |  |
| 25 | Ruang Meeting, … buah | Angka | buah | no. 24 = Ruang Meeting |
| 26 | Ruang Meeting, total kapasitas … orang | Angka | orang | no. 24 = Ruang Meeting |
| 27 | Ballroom, … buah | Angka | buah | no. 24 = Ballroom |
| 28 | Ballroom, total kapasitas … orang | Angka | orang | no. 24 = Ballroom |
| 29 | Pembiayaan Proyek: Dana Sendiri (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 30 | Pembiayaan Proyek: Perbankan (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 31 | Pembiayaan Proyek: Lainnya, Sebutkan (%). Total angka % harus 100% | Persen | % (total grup = 100%) |  |
| 32 | *(disusun)* Tipe unit kamar apa saja yang ada di properti ini? (hanya baris ini yang dirinci) | Pilihan ganda | Standard/Superior atau yang setipe / Deluxe atau yang setipe / Grand Deluxe atau yang setipe / Suite atau yang setipe / Presidential Suite atau yang setipe / Lainnya |  |
| 33 | *(disusun)* Standard/Superior atau yang setipe: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Standard/Superior atau yang setipe |
| 34 | *(disusun)* Standard/Superior atau yang setipe: Jumlah unit tersewa/teroccupy (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Standard/Superior atau yang setipe |
| 35 | *(disusun)* Standard/Superior atau yang setipe: Harga sewa per unit/kamar (achieved price) (Periode Triwulan Berjalan) | Angka | Rp ribu/malam | no. 32 = Standard/Superior atau yang setipe |
| 36 | *(disusun)* Standard/Superior atau yang setipe: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Standard/Superior atau yang setipe |
| 37 | *(disusun)* Standard/Superior atau yang setipe: Jumlah unit tersewa/teroccupy (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Standard/Superior atau yang setipe |
| 38 | *(disusun)* Standard/Superior atau yang setipe: Harga sewa per unit/kamar (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/malam | no. 32 = Standard/Superior atau yang setipe |
| 39 | *(disusun)* Deluxe atau yang setipe: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Deluxe atau yang setipe |
| 40 | *(disusun)* Deluxe atau yang setipe: Jumlah unit tersewa/teroccupy (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Deluxe atau yang setipe |
| 41 | *(disusun)* Deluxe atau yang setipe: Harga sewa per unit/kamar (achieved price) (Periode Triwulan Berjalan) | Angka | Rp ribu/malam | no. 32 = Deluxe atau yang setipe |
| 42 | *(disusun)* Deluxe atau yang setipe: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Deluxe atau yang setipe |
| 43 | *(disusun)* Deluxe atau yang setipe: Jumlah unit tersewa/teroccupy (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Deluxe atau yang setipe |
| 44 | *(disusun)* Deluxe atau yang setipe: Harga sewa per unit/kamar (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/malam | no. 32 = Deluxe atau yang setipe |
| 45 | *(disusun)* Grand Deluxe atau yang setipe: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Grand Deluxe atau yang setipe |
| 46 | *(disusun)* Grand Deluxe atau yang setipe: Jumlah unit tersewa/teroccupy (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Grand Deluxe atau yang setipe |
| 47 | *(disusun)* Grand Deluxe atau yang setipe: Harga sewa per unit/kamar (achieved price) (Periode Triwulan Berjalan) | Angka | Rp ribu/malam | no. 32 = Grand Deluxe atau yang setipe |
| 48 | *(disusun)* Grand Deluxe atau yang setipe: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Grand Deluxe atau yang setipe |
| 49 | *(disusun)* Grand Deluxe atau yang setipe: Jumlah unit tersewa/teroccupy (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Grand Deluxe atau yang setipe |
| 50 | *(disusun)* Grand Deluxe atau yang setipe: Harga sewa per unit/kamar (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/malam | no. 32 = Grand Deluxe atau yang setipe |
| 51 | *(disusun)* Suite atau yang setipe: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Suite atau yang setipe |
| 52 | *(disusun)* Suite atau yang setipe: Jumlah unit tersewa/teroccupy (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Suite atau yang setipe |
| 53 | *(disusun)* Suite atau yang setipe: Harga sewa per unit/kamar (achieved price) (Periode Triwulan Berjalan) | Angka | Rp ribu/malam | no. 32 = Suite atau yang setipe |
| 54 | *(disusun)* Suite atau yang setipe: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Suite atau yang setipe |
| 55 | *(disusun)* Suite atau yang setipe: Jumlah unit tersewa/teroccupy (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Suite atau yang setipe |
| 56 | *(disusun)* Suite atau yang setipe: Harga sewa per unit/kamar (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/malam | no. 32 = Suite atau yang setipe |
| 57 | *(disusun)* Presidential Suite atau yang setipe: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Presidential Suite atau yang setipe |
| 58 | *(disusun)* Presidential Suite atau yang setipe: Jumlah unit tersewa/teroccupy (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Presidential Suite atau yang setipe |
| 59 | *(disusun)* Presidential Suite atau yang setipe: Harga sewa per unit/kamar (achieved price) (Periode Triwulan Berjalan) | Angka | Rp ribu/malam | no. 32 = Presidential Suite atau yang setipe |
| 60 | *(disusun)* Presidential Suite atau yang setipe: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Presidential Suite atau yang setipe |
| 61 | *(disusun)* Presidential Suite atau yang setipe: Jumlah unit tersewa/teroccupy (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Presidential Suite atau yang setipe |
| 62 | *(disusun)* Presidential Suite atau yang setipe: Harga sewa per unit/kamar (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/malam | no. 32 = Presidential Suite atau yang setipe |
| 63 | *(disusun)* Lainnya: Jumlah unit tersedia (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Lainnya |
| 64 | *(disusun)* Lainnya: Jumlah unit tersewa/teroccupy (Periode Triwulan Berjalan) | Angka | kamar | no. 32 = Lainnya |
| 65 | *(disusun)* Lainnya: Harga sewa per unit/kamar (achieved price) (Periode Triwulan Berjalan) | Angka | Rp ribu/malam | no. 32 = Lainnya |
| 66 | *(disusun)* Lainnya: Jumlah unit tersedia (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Lainnya |
| 67 | *(disusun)* Lainnya: Jumlah unit tersewa/teroccupy (Perkiraan Periode 1 Triwulan Ke depan) | Angka | kamar | no. 32 = Lainnya |
| 68 | *(disusun)* Lainnya: Harga sewa per unit/kamar (achieved price) (Perkiraan Periode 1 Triwulan Ke depan) | Angka | Rp ribu/malam | no. 32 = Lainnya |
| 69 | Profil penyewa kamar: Domestik (%) | Persen | % (total grup = 100%) |  |
| 70 | Profil penyewa kamar: Asing/Mancanegara (%), mayoritas dari negara di bawah | Persen | % (total grup = 100%) |  |
| 71 | Asing/Mancanegara, mayoritas: a. Negara … | Teks |  |  |
| 72 | Asing/Mancanegara, mayoritas: b. Negara … | Teks |  |  |
| 73 | Asing/Mancanegara, mayoritas: c. Negara … | Teks |  |  |
| 74 | Profil Tamu: Individu (%) | Persen | % (total grup = 100%) |  |
| 75 | Profil Tamu: Keluarga (%) | Persen | % (total grup = 100%) |  |
| 76 | Profil Tamu: Kelompok/Group (inc. Perusahaan) (%) | Persen | % (total grup = 100%) |  |
| 77 | Rata-rata Lama Tinggal (hari) | Angka | hari |  |
| 78 | Rata-rata Tingkat Hunian (%) | Persen | % |  |
| 79 | Tingkat hunian dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 80 | Penyebab kenaikan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Seasonality/musim liburan (peak season) / Kegiatan MICE meningkat / Promo rate / Lainnya, sebutkan | no. 79 = Naik |
| 81 | Penyebab penurunan tingkat hunian (Periode Triwulan Berjalan) | Pilihan ganda | Seasonality (low season) / Kegiatan MICE turun / Faktor keamanan / Persaingan usaha/kompetitor / Harga/tarif sewa meningkat / Aturan pemerintah / Lainnya, sebutkan | no. 79 = Turun |
| 82 | Tingkat hunian dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 83 | Penyebab kenaikan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Seasonality/musim liburan (peak season) / Kegiatan MICE meningkat / Promo rate / Lainnya, sebutkan | no. 82 = Naik |
| 84 | Penyebab penurunan tingkat hunian (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Seasonality (low season) / Kegiatan MICE turun / Faktor keamanan / Persaingan usaha/kompetitor / Harga/tarif sewa meningkat / Aturan pemerintah / Lainnya, sebutkan | no. 82 = Turun |
| 85 | Tarif sewa kamar dibandingkan triwulan sebelumnya (Periode Triwulan Berjalan) | Pilihan | Naik / Tetap / Turun |  |
| 86 | Penyebab kenaikan tarif sewa kamar (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 85 = Naik |
| 87 | Penyebab penurunan tarif sewa kamar (Periode Triwulan Berjalan) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Promo rate / Lainnya, sebutkan | no. 85 = Turun |
| 88 | Tarif sewa kamar dibandingkan triwulan sebelumnya (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan | Naik / Tetap / Turun |  |
| 89 | Penyebab kenaikan tarif sewa kamar (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan meningkat / Tren harga di pasar naik / Inflasi / Kurs Rupiah menguat/apresiasi / Tingginya biaya operasional / Lainnya, sebutkan | no. 88 = Naik |
| 90 | Penyebab penurunan tarif sewa kamar (Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)) | Pilihan ganda | Permintaan menurun / Tren harga di pasar turun / Persaingan pasar/kompetisi / Promo rate / Lainnya, sebutkan | no. 88 = Turun |
| 91 | Tujuan utama menginap di hotel: a) Liburan (%) | Persen | % (total grup = 100%) |  |
| 92 | Tujuan utama menginap di hotel: b) Business trip (%) | Persen | % (total grup = 100%) |  |
| 93 | Tujuan utama menginap di hotel: c) Kedinasan (swasta) (%) | Persen | % (total grup = 100%) |  |
| 94 | Tujuan utama menginap di hotel: d) Kedinasan (pemerintah) (%) | Persen | % (total grup = 100%) |  |
| 95 | Tujuan utama menginap di hotel: e) Transit (%) | Persen | % (total grup = 100%) |  |
| 96 | Hotel bintang berapakah yang berkinerja lebih baik TW ini? | Pilihan | Bintang 3 / Bintang 4 / Bintang 5 |  |

---

## Catatan perubahan

- **28 Okt:** usulan awal, maksimal 11 pertanyaan per survei.
- **3 Nov:** keputusan pemilik produk: SPE memuat semua pertanyaan berbintang; pertanyaan bersyarat (skip logic) ditambahkan; besaran % SPE menjadi pertanyaan yang muncul saat jawaban naik/turun; SHPR Primer dan Sekunder sama-sama dipakai; PIHPS memuat semua komoditas formulir, SPH 20 komoditas.
- **3 Nov:** kunci jawaban persona untuk grup persen (SK C5, SHPR Primer pembiayaan konsumen) dibetulkan agar berjumlah 100%.
- **4 Des:** seluruh pertanyaan kuesioner BI 2026 dipakai (zip "TOR & Kuesioner"); SHPR Sekunder dihapus; SKDU per sektor (10) dan PPKom per jenis properti (7) menjadi survei sendiri; tabel hanya ditanyakan untuk baris milik persona; identitas responden ditanyakan dengan isian rekaan; latar dipindah ke Riau.
