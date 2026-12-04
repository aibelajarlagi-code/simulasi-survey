# Survey Floor: Spesifikasi Aplikasi Simulasi (untuk Claude Code)

Dokumen ini adalah brief lengkap untuk membangun aplikasi simulasi **Survey Floor**, dipakai dalam pelatihan *Capacity Building Surveyor KPw Bank Indonesia Provinsi DKI Jakarta*, Jumat 6 November 2026. Taruh berkas ini di root repo sebagai `SPEC.md` dan ringkasannya di `CLAUDE.md`.

Referensi tampilan (desktop 1280×720, perlu diturunkan ke mobile): https://claude.ai/artifact/CGcYfYaoWEYHEavovt5nSq

---

## 1. Tujuan dan batasan

**Tujuan.** Peserta menjalankan satu siklus survei end-to-end di HP mereka: rencana lapangan, wawancara dan pencatatan, input data, QC, keputusan lapangan, lalu audit riwayat data. Sistem **menyuntikkan kesalahan secara sengaja** pada titik serah terima, dan di akhir tim mengaudit riwayat data untuk menemukannya.

**Konteks pelaksanaan**
- Satu hari, sekitar **70 peserta** dari 6 mitra surveyor, ±14 tim berisi 5 orang. Ditambah sekitar 10 staf (fasilitator, observer, operator).
- 3 klaster: **Pasar dan Harga** (PIHPS, SPH), **Pelaku Usaha dan Konsumen** (SPE, SK, SKDU), **Properti** (SHPR, PPKom).
- Peran per tim: 1 PM/Supervisor, 2 Enumerator, 1 Data Entry, 1 QC Officer. Di TOR BI, QC adalah tugas supervisor; aplikasi tetap memisahkan peran QC agar setiap peserta punya pekerjaan.
- Aturan pencatatan, QC, dan ambang di aplikasi **mengikuti TOR dan kuesioner BI 2026** (lihat bagian 8A), bukan aturan karangan.
- Peserta memakai **HP sendiri** (iOS Safari dan Android Chrome), Wi-Fi hotel. Tidak ada instalasi aplikasi.
- Aplikasi adalah **prototipe alat peraga**: data dummy, bukan data BI. Pertanyaan diambil dari kuesioner BI hanya sebagai contoh bentuk, dan tidak boleh menyimpan data sensitif.

**Bukan lingkup (MVP):** aplikasi native, integrasi sistem BI, responden AI berbasis suara (siapkan feature flag saja), login akun permanen.

**Prinsip utama**
1. Mobile-first, bisa dipakai satu tangan, jaringan boleh jelek.
2. Setiap perubahan data tercatat dengan versi (siapa, peran, kapan, jenis perubahan).
3. Perubahan hasil injeksi **tidak boleh terlihat peserta** sampai fasilitator membuka fase audit.
4. Seluruh teks antarmuka berbahasa Indonesia.

---

## 2. Stack yang disarankan

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Front end | React + Vite + TypeScript, Tailwind, React Router, TanStack Query | Cepat dibangun, mudah diuji |
| Backend | Supabase (Postgres, Auth anonim, Realtime, Storage, Edge Functions) | Realtime dan RLS bawaan, tanpa mengelola server |
| Hosting | Vercel (front end) + Supabase region Singapura | Latensi rendah dari Jakarta |
| PWA | `vite-plugin-pwa` (cache shell, antrean tulis offline) | Tahan koneksi putus-putus |
| Tes | Vitest (unit), Playwright (E2E dan beban), pgTAP atau skrip SQL (RLS) | Lihat bagian 10 |

Logika sensitif (injeksi, skor, pengungkapan) dijalankan **di database** sebagai fungsi RPC (`security definer`) agar atomik dan tidak bisa dimanipulasi klien.

---

## 3. Peran dan hak akses

| Peran | Akses |
| --- | --- |
| `pm_supervisor` | Rencana lapangan, pantau tim, keputusan kartu inject, setujui data akhir |
| `enumerator` | Daftar responden, wawancara, catat jawaban, jawab query QC |
| `data_entry` | Antrean wawancara, tinjau dan input, teruskan ke QC |
| `qc_officer` | Periksa data, buat query, setujui atau tandai, observasi wawancara |
| `facilitator` | Panel fasilitator (semua tim), kontrol fase, injeksi, skor |
| `observer` | Form observasi (netralitas, probing) pada wawancara yang ditugaskan |

**Join tanpa kata sandi:** peserta memasukkan kode event, lalu kode tim 6 karakter, lalu memilih namanya dari daftar tim (daftar dimuat fasilitator dari CSV). Supabase Auth anonim menyimpan sesi di perangkat. Fasilitator memakai PIN event (disimpan hash, dibatasi percobaannya).

**RLS wajib:** peserta hanya membaca dan menulis data timnya sendiri. Kolom `is_injected` dan tabel `injection_rules` tidak pernah terbaca peserta sebelum `events.phase = 'audit'`.

---

## 4. Model data (ringkas)

Semua tabel punya `id uuid pk`, `created_at`. Enum ditulis sebagai teks.

```sql
events(id, name, event_date, phase, join_code, facilitator_pin_hash, settings jsonb)
-- phase: setup | preparation | interview | qc | audit | closed
-- settings: { price_anomaly_threshold: 0.20, scoring_weights: {...}, features: { ai_respondent: false } }

clusters(id, event_id, key, name)                 -- pasar_harga | usaha_konsumen | properti
teams(id, event_id, cluster_id, code, name, partner_name)
participants(id, event_id, team_id, auth_uid, display_name, partner_name, role)

instruments(id, cluster_id, survey_key, title)    -- PIHPS, SPH, SPE, SK, SKDU, SHPR, PPKom
questions(id, instrument_id, ord, text_verbatim, answer_type, unit_options text[],
          reference_period, prior_value jsonb, probe_hints jsonb, pitfalls jsonb,
          unit_rule jsonb, percent_group text, skip_logic jsonb, blank_allowed boolean)
-- answer_type: price | number | choice | multi_choice | scale5 | percent | text
-- unit_rule: satuan baku dan konversi, mis. {"std":"kg","convert":{"butir":0.0625,"kemasan_5kg":5}}
-- percent_group: pertanyaan dengan grup sama harus berjumlah 100%
-- skip_logic: mis. {"if":{"q":"1a","eq":"tetap"},"show":["1b"],"else":["1c"]}
-- blank_allowed: komoditas yang tidak tersedia dibiarkan kosong, bukan nol (SPH, PIHPS)
-- prior_value: nilai periode sebelumnya (dummy) untuk perbandingan dan peringatan
-- pitfalls: istilah rancu, mis. "perkiraan vs harapan", "sebut bulan pada pertanyaan ke depan"

personas(id, cluster_id, name, profile, channel, difficulty, behavior jsonb,
         answer_key jsonb, clarifications jsonb)
-- channel: face_to_face | phone | online_self_fill
-- answer_key: { question_id: { value, unit, period, discount_included, bonus_included, size } }
-- clarifications: jawaban skrip saat responden dihubungi ulang, per alasan (unit, period, discount, ...)

interviews(id, team_id, enumerator_id, persona_id, channel, status, quality_flags text[],
           started_at, submitted_at)
-- quality_flags: sinyal_buruk | terburu_buru | istilah_disalahpahami | menolak_sebagian

records(id, interview_id, question_id, current_version_id, state)
-- state: entered | verified | flagged | approved

record_versions(id, record_id, version_no, value jsonb, actor_id, actor_role,
                change_type, note, is_injected boolean default false)
-- change_type: entry | edit | handoff | injected | qc_correction
-- value: { amount, unit, period, discount_included, bonus_included, same_size, confirmed_anomaly }

photos(id, record_id, storage_path)               -- bukti foto harga (Supabase Storage)
queries(id, record_id, from_qc_id, to_enumerator_id, reason, message, status, response, responded_at)
-- reason: unit | period | outlier | missing | definition | other

inject_cards(id, event_id, key, title, body, target_role, choices jsonb)
inject_dispatches(id, card_id, team_id, sent_at, decision_by, decision_choice, decision_note, rating)

injection_rules(id, event_id, cluster_id, trigger, mutation jsonb, target jsonb,
                status, fired_record_id, fired_at)
-- trigger: enumerator_to_data_entry | data_entry_to_qc | qc_to_supervisor
-- mutation: {type:'unit_swap', from:'kg', to:'ons'} | {type:'value_swap', with_question_id}
--           | {type:'drop_value'} | {type:'outlier', factor:3.2}
--           | {type:'period_shift', to:'kemarin'} | {type:'duplicate_record'}
-- target: {selector:'nth_in_team', n:2} | {selector:'by_question', question_id}
-- status: scheduled | fired | revealed

observations(id, interview_id, observer_id, indicator_scores jsonb, leading_questions int,
             notes)
-- indicator_scores memakai indikator witness BI (bagian 7)

qc_rules(id, survey_key, rule_type, params jsonb)
-- rule_type: change_threshold | direction_consistency | format_check | percent_sum | reason_required
-- contoh params SHPR: {"price_qtq_up":0.12,"price_qtq_down":-0.01,"sales_qtq_up":1.0}

evidence(id, interview_id, kind, storage_path, note)
-- kind: hardcopy_stamp | recording | email_archive | routing_slip_qc
-- wajib untuk saluran telepon/online (SPE, SK) dan sebagai bukti pelaksanaan
audit_findings(id, team_id, record_id, suspected_stage, error_type, cause, prevention, submitted_by)
commitments(id, team_id, role, text)
```

View publik untuk peserta: `record_versions_public` (tanpa `is_injected`, dan tanpa versi `injected` sampai fase `audit`; sebelum itu versi injeksi tampil sebagai `handoff` biasa dengan aktor "sistem" disamarkan).

---

## 5. Alur dan layar

Navigasi bawah (tab) untuk peserta, lebar 360–430 px. Fasilitator memakai tablet atau laptop.

### 5.1 Join dan Beranda Tim
- Layar join: kode event, kode tim, pilih nama.
- Beranda tim: kartu tahap (Rencana, Wawancara, Input, QC, Keputusan, Audit) dengan status (Selesai, Berjalan, Menunggu, Terkunci), anggota tim dan perannya, log aktivitas terbaru. Tahap yang belum dibuka fasilitator berstatus Terkunci.

### 5.2 Rencana Lapangan (Sesi 1, supervisor)
- Misi survei (klaster, survei, instrumen), tujuan, responden simulasi, pembagian tugas, antisipasi risiko (chip pilihan + teks bebas).
- Checklist pencegahan per peran (anggota lain menandai). Tombol Simpan draf dan Konfirmasi rencana. Setelah dikonfirmasi, rencana tampil sebagai acuan di Sesi 3.

### 5.3 Wawancara dan Pencatatan (Sesi 2, enumerator)
- Daftar responden (kartu persona: nama, saluran tatap muka/telepon/online, tingkat kesulitan). Pilih satu, lalu mulai.
- **Pembaca pertanyaan:** teks pertanyaan persis (`text_verbatim`), satu per layar, dengan lencana "Baca apa adanya".
- **Form jawaban:** `amount` (keypad desimal, `inputmode="decimal"`), `unit` (select), `period` (select), kolom catatan lapangan, foto bukti (kamera atau galeri).
- **Pengecekan kepekaan angka:** bila selisih dengan `prior_value` melebihi `settings.price_anomaly_threshold` (default 20%), tampilkan banner dan wajibkan jawaban tiga pertanyaan konfirmasi: *termasuk diskon?*, *termasuk bonus?*, *ukuran atau spesifikasi sama?* plus catatan. Semua tersimpan di `value`.
- **Laci probing:** daftar probe netral dan contoh yang dihindari (dari `probe_hints`), serta `pitfalls` pertanyaan itu.
- **Penanda kualitas wawancara:** sinyal buruk, terburu-buru, istilah disalahpahami (khususnya saluran telepon dan online).
- **Penjaga pertanyaan mengarahkan:** di laci probing tampilkan contoh dari TOR SPH: "apakah harga X masih sama dengan minggu lalu?" sebagai pertanyaan yang tidak boleh dipakai. Bila jawaban "sama", aplikasi mewajibkan isian "sama dengan periode kapan".
- **Alasan wajib:** setiap harga yang berubah dari periode lalu wajib disertai alasan (SPH).
- **Kosong bukan nol:** tombol "tidak tersedia" mengosongkan isian; angka 0 ditolak untuk komoditas harga.
- **Konversi satuan:** helper konversi sesuai `unit_rule` (telur butiran ke kg, beras kemasan ke kg, pasokan ke kuintal).
- **SPE:** isian omzet dalam juta rupiah dengan status final/perkiraan; bila menjawab "tetap", tampilkan pertanyaan klarifikasi makna "tetap".
- **SK:** skala lima tingkat dan alasan boleh lebih dari satu; label jelas apakah pertanyaan tentang kota atau penghasilan sendiri.
- **Bukti:** saluran telepon/online wajib mengunggah atau menandai rekaman sebagai `evidence`.
- **Simpan otomatis** tiap perubahan. Submit membuat `record_versions` bertipe `entry`.
- **Saluran online (SKDU/PPKom):** persona `online_self_fill` sudah mengirim jawaban (diisi skrip, sengaja ambigu). Enumerator dan QC menindaklanjuti lewat "Hubungi responden"; jawaban klarifikasi datang dari `personas.clarifications` setelah jeda 30–90 detik (atau dibalas langsung oleh fasilitator).

### 5.4 Input Data (Sesi 3, data entry)
- Antrean wawancara yang sudah dikirim enumerator. Data entry meninjau dan melengkapi (mis. sumber sekunder atau daftar harga), lalu **meneruskan ke QC**. Titik ini adalah serah terima `enumerator_to_data_entry` dan `data_entry_to_qc`, tempat injeksi dapat terjadi.
- Setiap serah terima mewajibkan centang "Data yang saya terima sudah saya periksa", dan sistem mencatat apakah centang dilakukan.

### 5.5 Quality Control (Sesi 3, QC)
- Tabel per responden: catatan enumerator vs data diterima vs hasil cek otomatis (kelengkapan, satuan sama dengan catatan, di luar rentang wajar, selisih periode).
- Aksi: **Setujui**, **Tandai**, **Kirim query ke enumerator** (alasan + pesan). Enumerator menjawab dari aplikasi. QC dapat membuat `qc_correction`.
- Panel khusus survei online dan sumber sekunder: kualitas wawancara, riwayat follow-up.
- **Aturan QC per survei** dari `qc_rules`: ambang perubahan (mis. SHPR harga >12% naik atau >1% turun qtq, penjualan >100%), validasi konsistensi arah (SKDU: kegiatan usaha vs penjualan vs harga, kegiatan usaha vs kapasitas), cek format (ton/kg, rupiah penuh vs juta), jumlah persen 100%.
- **QC dua tingkat SKDU:** "data tidak wajar 1" diselesaikan dengan cek rekaman, "data tidak wajar 2" (tidak lengkap atau tanpa penjelasan) dengan call back.
- **Routing slip QC:** setiap tindakan QC (cek rekaman, call back, witness) tercatat sebagai slip yang bisa diekspor.
- Setelah selesai: "Teruskan ke supervisor".

### 5.6 Keputusan Lapangan (Sesi 3, PM/supervisor)
- Menerima kartu inject dari fasilitator: responden menolak, enumerator berhalangan dan wilayah dialihkan, data duplikat atau tertukar, permintaan data survei lain (kerahasiaan), ajakan "isi saja" (integritas), foto dokumen dikirim lewat chat pribadi (keamanan data).
- Pilih keputusan dari opsi + catatan alasan. Fasilitator menilai (1–4) dari panelnya.

### 5.7 Audit Data (akhir Sesi 3)
Terbuka saat fasilitator mengubah fase ke `audit`.
- Linimasa per record: siapa, peran, kapan, nilai sebelum dan sesudah, penanda perubahan.
- Tim menandai kesalahan yang mereka temukan: record, tahap (wawancara, pencatatan, input, QC, sistem/proses), jenis, akar masalah, pencegahan.
- Setelah tim mengirim temuan, fasilitator menekan **Ungkap**. Sistem menampilkan perubahan yang disuntikkan (`is_injected = true`) dan mencocokkannya dengan temuan tim.
- Form **komitmen perbaikan** per peran (1–3 kalimat).

### 5.8 Panel Fasilitator
- **Setup:** buat event, impor peserta (CSV: nama, mitra, peran, tim), pembagian tim otomatis (1 PM + 2 enum + 1 DE + 1 QC, seimbang antar mitra), penetapan klaster per tim, cetak kode tim.
- **Kontrol fase:** setup → preparation → interview → qc → audit → closed. Tombol menampilkan konsekuensi (tahap apa yang terbuka).
- **Injeksi:** daftar `injection_rules` per klaster, status Terjadwal/Terpicu, tombol picu manual, penyeimbangan agar tiap tim memperoleh jumlah dan jenis kesalahan yang sama.
- **Kartu inject:** kirim per tim atau serentak, lihat keputusan, beri nilai.
- **Pantauan:** progres tiap tim (tahap, jumlah record, query terbuka), layar proyektor sederhana.
- **Observasi:** form cepat untuk observer (jumlah pertanyaan mengarahkan, probe netral, rapport 1–4).
- **Skor:** dasbor skor per tim, per peran, per mitra (lihat bagian 7), pengumuman Data Quality Award, ekspor CSV dan PDF.
- **Mode latihan:** reset data event untuk gladi bersih.

---

## 6. Mesin injeksi

**Prinsip:** peserta yang sudah menginput dengan benar tetap bisa menerima data yang berubah. Itulah yang diuji.

1. Fasilitator mendefinisikan `injection_rules` per klaster (seed bawaan, dapat diedit).
2. Saat fungsi serah terima dipanggil (`forward_to_data_entry`, `forward_to_qc`, `forward_to_supervisor`), database mencari aturan `scheduled` yang cocok `trigger`-nya dan `target`-nya untuk tim itu.
3. Mutasi diterapkan dengan membuat versi baru: `change_type = 'injected'`, `is_injected = true`, `actor_role = 'system'`. Nilai lama tidak dihapus.
4. `fired_record_id` dan waktu dicatat sebagai **kunci jawaban pengungkapan**.
5. Tiap tim mendapat set aturan yang setara (sama jumlah dan jenis, target record berbeda). Gunakan `seed` per tim agar dapat direproduksi di gladi.
6. Peserta tidak melihat penanda injeksi sampai fase `audit` dan fasilitator menekan **Ungkap**.

Jenis mutasi awal (sesuaikan dengan instrumen asli BI setelah diterima):

| Jenis | Contoh |
| --- | --- |
| `unit_swap` | 14.500 per kilogram menjadi per ons |
| `value_swap` | Angka dua komoditas tertukar |
| `drop_value` | Satu jawaban kosong |
| `outlier` | Harga naik 3,2× tanpa penjelasan |
| `period_shift` | Periode referensi berubah |
| `duplicate_record` | Satu record ganda |
| `format_scale` | Omzet juta rupiah berubah jadi rupiah penuh (atau sebaliknya) |
| `zero_fill` | Komoditas yang kosong berubah jadi 0 |
| `promo_price` | Harga pasar modern diganti harga promo, bukan harga normal |
| `direction_flip` | Jawaban arah (naik/turun) dibalik sehingga tidak konsisten dengan nilai penjualan |
| `percent_break` | Komposisi persen tidak lagi berjumlah 100% |

---

## 7. Penilaian

Bobot disimpan di `events.settings.scoring_weights` (ditetapkan bersama BI). Rumus awal:

| Komponen | Definisi |
| --- | --- |
| Akurasi | Persentase record akhir yang sesuai `answer_key` (toleransi nilai ±2%, satuan dan periode harus sama) |
| QC catch rate | Jumlah kesalahan injeksi yang ditandai atau di-query sebelum diteruskan ÷ total kesalahan injeksi tim |
| Netralitas dan probing | Dari form observasi memakai indikator witness BI (gabungan TOR SPH dan PIHPS): teknik wawancara tidak mengarahkan; konfirmasi "sama dengan periode kapan"; pemahaman responden atas pertanyaan; jumlah sampel sesuai; satuan sesuai TOR; data panel konsisten; update database responden. Skala 1–4 per indikator |
| Keputusan inject | Rating fasilitator 1–4 rata-rata |
| Kualitas audit | Presisi dan recall temuan tim terhadap daftar kesalahan sebenarnya |
| Komitmen | Rating fasilitator 1–4 |

Skor dihitung per tim dan per individu menurut peran, lalu diagregasi per mitra (perbandingan antarmitra hanya untuk laporan BI). Kategori penghargaan: Most Accurate Team, Best QC Catch, Best Probing, Best Problem Solver.

---

## 8. Konten seed

Disediakan sebagai berkas JSON di `seed/`, bukan hard-coded:

- `seed/instruments/<klaster>.json`: 5–8 pertanyaan per survei, `prior_value`, `probe_hints`, `pitfalls`.
- `seed/personas/<klaster>.json`: 6–8 persona per klaster, campuran saluran tatap muka, telepon, online, tingkat kesulitan 1–3.
- `seed/injection_rules/<klaster>.json`.
- `seed/inject_cards.json`.

**Isi awal (dummy, struktur mengikuti kuesioner BI 2026)**
- *Pasar dan Harga:* komoditas PIHPS/SPH (beras 6 kualitas, cabai merah besar/keriting, cabai rawit merah/hijau, bawang merah lokal, telur ayam ras, minyak goreng curah dan kemasan); harga per kg (minyak per liter), pasokan per kuintal; harga modern = harga label tanpa promo.
- *Pelaku Usaha dan Konsumen:* SPE (omzet juta rupiah per subkelompok, final/perkiraan, ekspektasi 3/6 bulan dan inflasi 3/6/12 bulan dengan klarifikasi "tetap"); SK (6 pertanyaan IKK skala lima, alasan multi-pilih); SKDU (naik/tetap/turun qtq dan yoy, "kondisi normal", likuiditas/rentabilitas, komposisi pembiayaan 100%).
- *Properti:* PPKom (achieved price, harga walk-in hotel rata-rata 3 bulan, service charge, sinking fund lahan industri, komposisi 100%); SHPR primer (harga tanpa diskon kecuali berlaku untuk semua pembeli, unit terjual sejak DP); SHPR sekunder (harga penawaran vs transaksi, kecepatan penjualan).

Seluruh angka dummy. Kuesioner asli hanya dipakai sebagai acuan struktur, bukan disalin utuh ke aplikasi.

### 8A. Ketentuan per survei dari TOR BI 2026

| Survei | Metode | Aturan pencatatan kunci | QC (ringkas) |
| --- | --- | --- | --- |
| PIHPS Tradisional | Pencacahan langsung harian 09.00–11.00 | Harga transaksi, satuan baku, 2 pedagang panel per komoditas | Witness pihak ketiga min. 4x/tahun; cek perubahan di atas/bawah normal |
| PIHPS Pasokan | Wawancara mingguan (Kamis) | Akumulasi inflow Kamis–Rabu, satuan kuintal, min. 5 pedagang besar (2 bila >50% volume) | Witness 7 indikator, min. 4x/tahun |
| SPH | Pencacahan mingguan Senin/Selasa 06.00–11.00 | Tradisional: harga transaksi; modern: harga label tanpa promo; ukuran baku; kosong bukan nol; alasan wajib | Witness 8 indikator min. 6x/tahun; cek wtw dan mtm |
| SPE | Tatap muka atau hybrid (telepon/surel wajib direkam/diarsipkan) | Omzet juta rupiah, final vs perkiraan, panel responden dan cakupan toko | Rekaman/call back min. 30% per bulan, witness min. 5% |
| SK | Tatap muka (telepon hanya darurat, direkam) | Responden tidak sama dengan 3 periode sebelumnya; deviasi sebaran ±5 poin | Witness min. 5%, rekaman/call back min. 15% |
| SKDU | Online (aplikasi BI), surat, telepon, atau tatap muka | Responden panel ditetapkan BI; qtq vs yoy; "kondisi normal" | Input vs hardcopy min. 15%, witness 15%/tahun, tidak wajar 1 vs 2 |
| SHPR Primer | Wawancara langsung, boleh isi sendiri dengan QC | Diskon hanya bila berlaku untuk semua pembeli; unit terjual sejak DP | Harga >12% naik atau >1% turun qtq, penjualan >100%; telepon dan witness min. 10% |
| SHPR Sekunder | Appraisal dengan pembanding | Rumah utama + 3 pembanding sebanding; pembanding terjual diganti | Witness min. 10% |
| PPKom | Tatap muka atau telekomunikasi (mystery shopping ≤ tatap muka) | Achieved price, walk-in hotel, service charge, komposisi 100% | Witness + call back min. 10% |

Angka diambil dari TOR yang dikirim BI (sebagian dibaca lewat OCR, perlu dicek ulang sebelum dipakai sebagai konfigurasi final).

---

## 9. Non-fungsional

- **Performa:** target 80 koneksi aktif bersamaan, respons tulis < 1 detik di Wi-Fi hotel. Indeks pada `team_id`, `interview_id`, `record_id`.
- **Ketahanan:** simpan otomatis per field, antrean tulis offline (IndexedDB), banner status koneksi, pemulihan sesi bila halaman dimuat ulang.
- **Cadangan tanpa jaringan:** halaman cetak (print CSS) untuk kartu persona, lembar catatan, dan checklist agar sesi bisa berjalan bila aplikasi bermasalah. Fasilitator dapat mengunduh seluruh data event sebagai CSV kapan saja.
- **Aksesibilitas:** target sentuh ≥ 44 px, font input ≥ 16 px (cegah zoom iOS), kontras 4,5:1, tidak mengandalkan warna saja (pakai label teks). Kesalahan memakai oranye dan label, bukan merah-hijau.
- **Privasi:** data dummy saja, hanya nama tampilan dan nama mitra sebagai identitas. Hapus otomatis seluruh data event 30 hari setelah acara. Foto bukti hanya foto simulasi.
- **Bahasa:** semua string di `src/i18n/id.ts`.
- **Tema:** warna `#1d345f` (teks), `#30579d` (primer), `#fdc50f` (aksen), font Rubik.

---

## 10. Pengujian

1. **Unit (Vitest):** mesin injeksi (setiap jenis mutasi, keseimbangan antartim, reproduksi dengan seed), rumus skor, deteksi selisih periode.
2. **RLS:** tes SQL bahwa peserta tim A tidak bisa membaca data tim B, dan tidak bisa membaca `is_injected` sebelum fase `audit`.
3. **E2E (Playwright):** skenario lengkap satu tim (5 peran) dari join sampai komitmen, dengan penegasan bahwa kesalahan injeksi muncul sebagai versi `handoff` biasa sebelum diungkap.
4. **Beban:** simulasikan 14 tim × 5 peran + 8 staf secara bersamaan (konteks browser Playwright atau k6). Lulus bila tidak ada tulis yang gagal dan skor akhir konsisten.
5. **Perangkat nyata:** iOS Safari dan Android Chrome, throttling 3G, mode hemat data.
6. **Gladi bersih (H-3):** 14 perangkat dipakai staf Belajarlagi melakukan satu siklus penuh.

---

## 11. Fase pembangunan (urutan kerja untuk Claude Code)

Tiap fase harus lulus kriteria sebelum lanjut. Mintalah Claude Code menjalankan tes di akhir tiap fase dan membuat commit kecil.

| Fase | Isi | Kriteria selesai |
| --- | --- | --- |
| 0 | Bootstrap repo, `CLAUDE.md`, lint, format, CI sederhana, struktur folder, tema dan i18n | `npm run dev` dan `npm test` berjalan |
| 1 | Migrasi skema (bagian 4), RLS, fungsi RPC dasar, skrip seed | Tes RLS lulus, seed termuat |
| 2 | Join, sesi anonim, shell aplikasi, navigasi per peran, Beranda Tim | Satu tim dapat bergabung dan melihat tahap |
| 3 | Rencana Lapangan dan checklist | Rencana tersimpan dan terlihat anggota tim |
| 4 | Wawancara: pembaca pertanyaan, form jawaban, peringatan selisih periode, foto, penanda kualitas, laci probing, form observer | Enumerator menyelesaikan satu wawancara, versi `entry` tercatat |
| 5 | Rantai serah terima: data entry, QC (query dan koreksi), supervisor, kartu inject | Data mengalir dari enumerator ke supervisor dengan log lengkap |
| 6 | Mesin injeksi, view publik tanpa penanda, pengungkapan | Tes injeksi dan RLS lulus, tim tidak melihat penanda sebelum Ungkap |
| 7 | Audit, komitmen, penilaian dan dasbor skor | Skor dihitung benar pada data uji |
| 8 | Panel fasilitator (setup, fase, injeksi, pantauan, ekspor) | Satu event penuh bisa diatur tanpa menyentuh database |
| 9 | PWA dan offline, halaman cetak, E2E dan beban, konten seed dari BI | Tes beban lulus, gladi bersih berhasil |

**Prompt pembuka yang disarankan untuk Claude Code**

> Baca `SPEC.md` dan `CLAUDE.md`. Kerjakan Fase 0 dan Fase 1 saja. Ikuti stack dan skema di spesifikasi. Setelah selesai, jalankan tes, tampilkan ringkasan apa yang dibuat, dan tunggu konfirmasi sebelum Fase 2. Jangan menambah fitur di luar spesifikasi. Jika ada keputusan yang ambigu, tulis di bagian "Keputusan terbuka" pada `NOTES.md`, jangan menebak.

---

## 12. Jadwal (tenggat acara 6 November 2026)

| Tanggal | Target |
| --- | --- |
| 15–17 Okt | Spesifikasi dibekukan, Fase 0–1 |
| 18–22 Okt | Fase 2–4 |
| 23–27 Okt | Fase 5–7 |
| 28–30 Okt | Fase 8 |
| 31 Okt–2 Nov | Fase 9, konten seed dari kuesioner BI, uji beban |
| 3 Nov | Gladi bersih dengan 14 perangkat |
| 4 Nov | Code freeze |
| 5 Nov | Cadangan data, cek akun dan kuota Supabase/Vercel |
| 6 Nov | Hari H: fasilitator dan satu staf teknis siaga |

Jadwal sangat ketat. Bila Fase 5–7 mundur, pangkas lebih dulu: panel pantauan proyektor, ekspor PDF, kategori penghargaan otomatis. Jangan memangkas mesin injeksi, RLS, dan simpan otomatis.

---

## 13. Risiko dan mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Wi-Fi hotel padat untuk ±80 perangkat | Antrean tulis offline, halaman cetak, uji beban, hotspot cadangan di meja fasilitator |
| Bug saat hari H (BI meminta bebas bug) | Code freeze 4 Nov, gladi bersih, tombol "unduh semua data", mode manual berbasis kertas |
| Peserta tidak membawa atau tidak punya HP yang memadai | Siapkan beberapa perangkat pinjaman per klaster |
| Kuesioner BI terlambat | Seed generik sudah cukup untuk jalan, sesuaikan belakangan |
| Peserta merasa dijebak oleh injeksi | Briefing awal menyebut akan ada kesalahan yang disuntikkan, skor memisahkan kesalahan peserta dari kesalahan sistem |
| Kebocoran konten injeksi lewat API | RLS, view publik, tes otomatis |

---

## 14. Keputusan terbuka (jawab sebelum Fase 4)

1. Daftar peserta final (nama, mitra, peran) dan format CSV dari BI.
2. Instrumen dan `prior_value` apa yang boleh dipakai sebagai dummy.
3. Ambang selisih untuk survei yang TOR-nya tidak menyebut angka (PIHPS, SPH, SPE, PPKom): tetapkan bersama BI.
7. Minta ke BI lampiran TOR SKDU (pedoman pengecekan kuesioner dan routing slip QC, Lampiran 3, 4, 6) serta catatan temuan QC nyata untuk skenario injeksi.
8. Konfirmasi versi final kuesioner (beberapa masih berlabel "Need Update" atau periode lama).
4. Siapa yang menyusun persona dan jawaban skrip klarifikasi (tim konten Belajarlagi atau Claude Code dari kuesioner)?
5. Akun hosting dimiliki Belajarlagi atau BI, dan apakah aplikasi dilanjutkan setelah acara (bila ya, perlu rencana hardening dan biaya terpisah)?
6. Responden AI berbasis suara: tetap hanya feature flag, atau dibuat purwarupa kecil?
