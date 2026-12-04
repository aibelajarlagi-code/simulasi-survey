-- tambahan: centang checklist pencegahan per peran (SPEC 5.2). Satu baris per item agar centang dari
-- beberapa perangkat tidak saling menimpa draf rencana supervisor di field_plans.data.
CREATE TABLE plan_checks (
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  checked_by TEXT NOT NULL REFERENCES participants (id),
  checked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (team_id, item_id)
);
