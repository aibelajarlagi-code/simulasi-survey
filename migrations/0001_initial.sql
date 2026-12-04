-- Skema awal Survey Floor (SPEC bagian 4), disesuaikan untuk Cloudflare D1 (SQLite).
-- Enum disimpan sebagai teks dengan CHECK; kolom jsonb disimpan sebagai teks JSON dengan json_valid().
-- Kolom tambahan di luar SPEC ditandai "tambahan:" beserta alasannya.

CREATE TABLE events (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  name TEXT NOT NULL,
  event_date TEXT NOT NULL,
  phase TEXT NOT NULL DEFAULT 'setup' CHECK (phase IN ('setup', 'preparation', 'interview', 'qc', 'audit', 'closed')),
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
  -- tambahan: frekuensi, label periode, alasan, jebakan istilah, risiko; dipakai layar wawancara dan QC.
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
  -- tambahan: instrumen yang dikerjakan tim (SPEC 5.2 "misi survei").
  instrument_id TEXT REFERENCES instruments (id),
  -- tambahan: kapan fasilitator menekan Ungkap untuk tim ini (SPEC 5.7).
  revealed_at TEXT,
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
  role TEXT NOT NULL CHECK (role IN ('pm_supervisor', 'enumerator', 'data_entry', 'qc_officer', 'facilitator', 'observer')),
  CHECK ((role IN ('facilitator', 'observer')) OR team_id IS NOT NULL)
);
CREATE INDEX participants_team ON participants (team_id);
CREATE UNIQUE INDEX participants_auth ON participants (auth_uid) WHERE auth_uid IS NOT NULL;

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  instrument_id TEXT NOT NULL REFERENCES instruments (id) ON DELETE CASCADE,
  ord INTEGER NOT NULL,
  -- tambahan: kode stabil (mis. cabai_rawit) dan label singkat untuk tabel QC dan laporan.
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  text_verbatim TEXT NOT NULL,
  answer_type TEXT NOT NULL CHECK (answer_type IN ('price', 'number', 'choice', 'multi_choice', 'scale5', 'percent', 'text')),
  unit_options TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(unit_options)),
  -- tambahan: pilihan jawaban untuk choice/scale5/multi_choice.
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
  -- tambahan: ambang validasi per pertanyaan (warn, alert, up, down, min, max, ...).
  validation TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(validation)),
  UNIQUE (instrument_id, key),
  UNIQUE (instrument_id, ord)
);

CREATE TABLE personas (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  cluster_id TEXT NOT NULL REFERENCES clusters (id) ON DELETE CASCADE,
  -- tambahan: persona menjawab instrumen tertentu.
  instrument_id TEXT NOT NULL REFERENCES instruments (id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  profile TEXT,
  channel TEXT NOT NULL CHECK (channel IN ('face_to_face', 'phone', 'online_self_fill')),
  difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
  behavior TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(behavior)),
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
  channel TEXT NOT NULL CHECK (channel IN ('face_to_face', 'phone', 'online_self_fill')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_progress', 'submitted', 'nonresponse')),
  -- tambahan: peran yang sedang memegang data (antrean serah terima SPEC 5.4).
  holder TEXT NOT NULL DEFAULT 'enumerator' CHECK (holder IN ('enumerator', 'data_entry', 'qc_officer', 'pm_supervisor')),
  quality_flags TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(quality_flags)),
  started_at TEXT,
  submitted_at TEXT,
  UNIQUE (team_id, persona_id)
);
CREATE INDEX interviews_team ON interviews (team_id);

CREATE TABLE records (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions (id),
  current_version_id TEXT,
  state TEXT NOT NULL DEFAULT 'entered' CHECK (state IN ('entered', 'verified', 'flagged', 'approved')),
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
  change_type TEXT NOT NULL CHECK (change_type IN ('entry', 'edit', 'handoff', 'injected', 'qc_correction')),
  note TEXT,
  is_injected INTEGER NOT NULL DEFAULT 0 CHECK (is_injected IN (0, 1)),
  -- tambahan: peserta yang memicu serah terima tempat injeksi terjadi; dipakai untuk menyamarkan
  -- versi injeksi sebagai serah terima biasa sebelum Ungkap.
  handoff_actor_id TEXT REFERENCES participants (id),
  UNIQUE (record_id, version_no)
);
CREATE INDEX record_versions_record ON record_versions (record_id);

CREATE TABLE photos (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  record_id TEXT NOT NULL REFERENCES records (id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL
);
CREATE INDEX photos_record ON photos (record_id);

CREATE TABLE queries (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  record_id TEXT NOT NULL REFERENCES records (id) ON DELETE CASCADE,
  from_qc_id TEXT NOT NULL REFERENCES participants (id),
  to_enumerator_id TEXT REFERENCES participants (id),
  reason TEXT NOT NULL CHECK (reason IN ('unit', 'period', 'outlier', 'missing', 'definition', 'other')),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  response TEXT,
  responded_at TEXT
);
CREATE INDEX queries_record ON queries (record_id);

CREATE TABLE inject_cards (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  target_role TEXT NOT NULL,
  choices TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(choices)),
  UNIQUE (event_id, key)
);

CREATE TABLE inject_dispatches (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  card_id TEXT NOT NULL REFERENCES inject_cards (id) ON DELETE CASCADE,
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  sent_at TEXT NOT NULL,
  decision_by TEXT REFERENCES participants (id),
  decision_choice INTEGER,
  decision_note TEXT,
  rating INTEGER CHECK (rating IS NULL OR rating BETWEEN 1 AND 4)
);
CREATE INDEX inject_dispatches_team ON inject_dispatches (team_id);

CREATE TABLE injection_rules (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  cluster_id TEXT NOT NULL REFERENCES clusters (id),
  -- tambahan: NULL = templat klaster; terisi = salinan untuk satu tim (SPEC 6 poin 5).
  team_id TEXT REFERENCES teams (id) ON DELETE CASCADE,
  trigger TEXT NOT NULL CHECK (trigger IN ('enumerator_to_data_entry', 'data_entry_to_qc', 'qc_to_supervisor')),
  mutation TEXT NOT NULL CHECK (json_valid(mutation)),
  target TEXT NOT NULL CHECK (json_valid(target)),
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'fired', 'revealed')),
  fired_record_id TEXT REFERENCES records (id),
  fired_at TEXT
);
CREATE INDEX injection_rules_team ON injection_rules (team_id);

CREATE TABLE observations (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  observer_id TEXT NOT NULL REFERENCES participants (id),
  indicator_scores TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(indicator_scores)),
  leading_questions INTEGER NOT NULL DEFAULT 0,
  -- tambahan: jumlah probe netral (SPEC 5.8 form observer).
  neutral_probes INTEGER NOT NULL DEFAULT 0,
  notes TEXT
);
CREATE INDEX observations_interview ON observations (interview_id);

CREATE TABLE qc_rules (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  survey_key TEXT NOT NULL,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('change_threshold', 'direction_consistency', 'format_check', 'percent_sum', 'reason_required')),
  params TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(params))
);

CREATE TABLE evidence (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('hardcopy_stamp', 'recording', 'email_archive', 'routing_slip_qc')),
  storage_path TEXT,
  note TEXT
);
CREATE INDEX evidence_interview ON evidence (interview_id);

CREATE TABLE audit_findings (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  record_id TEXT REFERENCES records (id),
  suspected_stage TEXT NOT NULL,
  error_type TEXT NOT NULL,
  cause TEXT,
  prevention TEXT,
  submitted_by TEXT REFERENCES participants (id)
);
CREATE INDEX audit_findings_team ON audit_findings (team_id);

CREATE TABLE commitments (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  text TEXT NOT NULL
);
CREATE INDEX commitments_team ON commitments (team_id);

-- tambahan: rencana lapangan tim (SPEC 5.2 tidak menyebut tabel).
CREATE TABLE field_plans (
  team_id TEXT PRIMARY KEY REFERENCES teams (id) ON DELETE CASCADE,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  data TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(data)),
  confirmed_at TEXT,
  confirmed_by TEXT REFERENCES participants (id)
);

-- tambahan: log aktivitas untuk Beranda Tim (SPEC 5.1).
CREATE TABLE activity (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  actor_id TEXT REFERENCES participants (id),
  text TEXT NOT NULL
);
CREATE INDEX activity_team ON activity (team_id, created_at);

-- tambahan: pembatas percobaan PIN fasilitator dan kode join (SPEC 3).
CREATE TABLE login_attempts (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
