-- Skema awal Survey Enumerator, disederhanakan dari Survey Floor (hanya peran enumerator).
-- Cloudflare D1 (SQLite): enum disimpan sebagai teks dengan CHECK; kolom JSON sebagai teks dengan json_valid().

CREATE TABLE events (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  name TEXT NOT NULL,
  event_date TEXT NOT NULL,
  -- Persiapan → Sesi 1 (kertas) → Sesi 2 (aplikasi) → Umpan balik → Selesai.
  phase TEXT NOT NULL DEFAULT 'setup' CHECK (phase IN ('setup', 'session1', 'session2', 'feedback', 'closed')),
  -- Ronde berjalan dalam sesi. Triad memakai ronde 1-3; kelompok berempat sampai ronde 4.
  round INTEGER NOT NULL DEFAULT 1 CHECK (round BETWEEN 1 AND 4),
  join_code TEXT NOT NULL UNIQUE,
  facilitator_pin_hash TEXT NOT NULL,
  settings TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(settings))
);

CREATE TABLE clusters (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  key TEXT NOT NULL CHECK (key IN ('pasar_harga', 'usaha_konsumen', 'properti')),
  name TEXT NOT NULL,
  UNIQUE (event_id, key)
);

CREATE TABLE instruments (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  cluster_id TEXT NOT NULL REFERENCES clusters (id) ON DELETE CASCADE,
  survey_key TEXT NOT NULL,
  title TEXT NOT NULL,
  -- Frekuensi, label periode, alasan, jebakan istilah; dipakai layar wawancara.
  meta TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(meta)),
  UNIQUE (cluster_id, survey_key)
);

CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  cluster_id TEXT NOT NULL REFERENCES clusters (id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  partner_name TEXT,
  -- Survei yang disimulasikan tim.
  instrument_id TEXT REFERENCES instruments (id),
  UNIQUE (event_id, code)
);

CREATE TABLE participants (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  team_id TEXT REFERENCES teams (id) ON DELETE CASCADE,
  -- Sesi aktif di perangkat. Bergabung ulang mengganti nilai ini sehingga sesi lama tidak berlaku.
  auth_uid TEXT,
  display_name TEXT NOT NULL,
  partner_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('enumerator', 'facilitator', 'observer')),
  -- Urutan di kelompok (1-4); menentukan giliran peran tiap ronde.
  seat INTEGER CHECK (seat BETWEEN 1 AND 4),
  -- Persona yang diperankan peserta ini saat menjadi responden di sesi 1 dan sesi 2.
  persona1_id TEXT,
  persona2_id TEXT,
  CHECK ((role IN ('facilitator', 'observer')) OR team_id IS NOT NULL)
);
CREATE INDEX participants_team ON participants (team_id);
CREATE UNIQUE INDEX participants_seat ON participants (team_id, seat) WHERE seat IS NOT NULL;
CREATE UNIQUE INDEX participants_auth ON participants (auth_uid) WHERE auth_uid IS NOT NULL;

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  instrument_id TEXT NOT NULL REFERENCES instruments (id) ON DELETE CASCADE,
  ord INTEGER NOT NULL,
  -- Kode stabil (mis. cabai_rawit) dan label singkat untuk laporan.
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  text_verbatim TEXT NOT NULL,
  answer_type TEXT NOT NULL CHECK (answer_type IN ('price', 'number', 'choice', 'multi_choice', 'scale5', 'percent', 'text')),
  unit_options TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(unit_options)),
  options TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(options)),
  reference_period TEXT,
  -- Riwayat periode sebelumnya per persona: { "<persona key>": [lama, ..., periode lalu] }.
  prior_value TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(prior_value)),
  probe_hints TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(probe_hints)),
  pitfalls TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(pitfalls)),
  unit_rule TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(unit_rule)),
  percent_group TEXT,
  skip_logic TEXT CHECK (skip_logic IS NULL OR json_valid(skip_logic)),
  blank_allowed INTEGER NOT NULL DEFAULT 0 CHECK (blank_allowed IN (0, 1)),
  -- Ambang validasi per pertanyaan (warn, alert, up, down, min, max, ...).
  validation TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(validation)),
  UNIQUE (instrument_id, key),
  UNIQUE (instrument_id, ord)
);

CREATE TABLE personas (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  cluster_id TEXT NOT NULL REFERENCES clusters (id) ON DELETE CASCADE,
  instrument_id TEXT NOT NULL REFERENCES instruments (id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  profile TEXT,
  channel TEXT NOT NULL CHECK (channel IN ('face_to_face', 'phone', 'online_self_fill')),
  difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
  behavior TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(behavior)),
  -- Kunci jawaban: tidak boleh terbaca peserta sebelum fasilitator membukanya.
  answer_key TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(answer_key)),
  clarifications TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(clarifications)),
  UNIQUE (instrument_id, key)
);

CREATE TABLE interviews (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  enumerator_id TEXT REFERENCES participants (id),
  persona_id TEXT NOT NULL REFERENCES personas (id),
  -- Sesi 1: dicatat di kertas lalu diketik; sesi 2: langsung di aplikasi.
  session INTEGER NOT NULL CHECK (session IN (1, 2)),
  round INTEGER NOT NULL CHECK (round BETWEEN 1 AND 4),
  -- Peserta yang memerankan persona.
  respondent_id TEXT REFERENCES participants (id),
  channel TEXT NOT NULL CHECK (channel IN ('face_to_face', 'phone', 'online_self_fill')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_progress', 'submitted', 'nonresponse')),
  quality_flags TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(quality_flags)),
  started_at TEXT,
  submitted_at TEXT,
  -- Draf yang disimpan otomatis. Record dibuat saat wawancara dikirim.
  draft TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(draft)),
  UNIQUE (team_id, session, round)
);
CREATE INDEX interviews_team ON interviews (team_id);

CREATE TABLE records (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions (id),
  current_version_id TEXT,
  UNIQUE (interview_id, question_id)
);
CREATE INDEX records_interview ON records (interview_id);

CREATE TABLE record_versions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  record_id TEXT NOT NULL REFERENCES records (id) ON DELETE CASCADE,
  version_no INTEGER NOT NULL,
  value TEXT NOT NULL CHECK (json_valid(value)),
  actor_id TEXT REFERENCES participants (id),
  actor_role TEXT NOT NULL,
  change_type TEXT NOT NULL CHECK (change_type IN ('entry', 'edit')),
  note TEXT,
  UNIQUE (record_id, version_no)
);
CREATE INDEX record_versions_record ON record_versions (record_id);

-- Foto bukti disimpan di D1 (dikompres di perangkat) karena R2 butuh kartu pembayaran.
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

CREATE TABLE observations (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  observer_id TEXT NOT NULL REFERENCES participants (id),
  indicator_scores TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(indicator_scores)),
  leading_questions INTEGER NOT NULL DEFAULT 0,
  neutral_probes INTEGER NOT NULL DEFAULT 0,
  notes TEXT
);
-- Satu form observasi per observer per wawancara.
CREATE UNIQUE INDEX observations_unique ON observations (interview_id, observer_id);

CREATE TABLE evidence (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('hardcopy_stamp', 'recording', 'email_archive')),
  storage_path TEXT,
  note TEXT
);
CREATE INDEX evidence_interview ON evidence (interview_id);

-- Log aktivitas untuk Beranda.
CREATE TABLE activity (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  actor_id TEXT REFERENCES participants (id),
  text TEXT NOT NULL
);
CREATE INDEX activity_team ON activity (team_id, created_at);

-- Pembatas percobaan PIN fasilitator dan kode join.
CREATE TABLE login_attempts (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
