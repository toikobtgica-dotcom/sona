CREATE TABLE IF NOT EXISTS demo_sessions (
  id TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  campus TEXT NOT NULL,
  institute TEXT,
  revision INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS demo_sessions_expires ON demo_sessions (expires);
