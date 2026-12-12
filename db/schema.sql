-- Afterglows pilot signups (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS signups (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  name             TEXT    NOT NULL,
  contact          TEXT    NOT NULL,  -- email or Instagram handle
  city             TEXT    NOT NULL,
  gig_type         TEXT    NOT NULL,  -- Club | Small event | Private gig | Other
  screen_available TEXT    NOT NULL,  -- Yes | No | Not sure
  upcoming_gig     TEXT,              -- YYYY-MM-DD, optional
  source           TEXT               -- page the form was sent from
);
CREATE INDEX IF NOT EXISTS idx_signups_created_at ON signups (created_at);
