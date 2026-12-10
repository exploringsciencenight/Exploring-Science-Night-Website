CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  organization_type TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  read_at TEXT,
  attachment_name TEXT,
  attachment_type TEXT,
  attachment_size INTEGER,
  attachment_data TEXT
);

CREATE INDEX IF NOT EXISTS messages_submitted_at_idx
  ON messages (submitted_at DESC);

CREATE INDEX IF NOT EXISTS messages_read_at_idx
  ON messages (read_at);
