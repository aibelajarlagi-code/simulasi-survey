-- Fase 7: audit, komitmen, penilaian (SPEC 5.7, 7).

-- tambahan: kapan tim mengirim temuan audit. Setelah itu temuan terkunci (SPEC 5.7: "setelah tim mengirim temuan").
ALTER TABLE teams ADD COLUMN findings_submitted_at TEXT;

-- tambahan: nilai fasilitator 1-4 per komitmen (SPEC 7 komponen "Komitmen") dan penulisnya.
ALTER TABLE commitments ADD COLUMN rating INTEGER CHECK (rating IS NULL OR rating BETWEEN 1 AND 4);
ALTER TABLE commitments ADD COLUMN author_id TEXT REFERENCES participants (id);
ALTER TABLE commitments ADD COLUMN updated_at TEXT;
CREATE UNIQUE INDEX commitments_team_role ON commitments (team_id, role);

CREATE INDEX audit_findings_record ON audit_findings (record_id);
CREATE INDEX qc_slips_record ON qc_slips (record_id);
