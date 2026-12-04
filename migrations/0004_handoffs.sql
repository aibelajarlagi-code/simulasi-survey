-- tambahan: catatan setiap serah terima (SPEC 5.4: "sistem mencatat apakah centang dilakukan").
CREATE TABLE handoffs (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  trigger TEXT NOT NULL CHECK (trigger IN ('enumerator_to_data_entry', 'data_entry_to_qc', 'qc_to_supervisor')),
  actor_id TEXT NOT NULL REFERENCES participants (id),
  checked INTEGER NOT NULL CHECK (checked IN (0, 1))
);
CREATE INDEX handoffs_interview ON handoffs (interview_id);

-- tambahan: routing slip QC (SPEC 5.5), satu baris per tindakan QC; bisa diekspor.
CREATE TABLE qc_slips (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  interview_id TEXT NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  record_id TEXT REFERENCES records (id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL REFERENCES participants (id),
  action TEXT NOT NULL CHECK (action IN ('verify', 'flag', 'query', 'correction', 'query_answered')),
  note TEXT
);
CREATE INDEX qc_slips_interview ON qc_slips (interview_id);
CREATE INDEX queries_status ON queries (status);
