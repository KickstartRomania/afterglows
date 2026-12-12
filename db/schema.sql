-- Afterglows signups (Cloudflare D1 / SQLite). Safe to run more than once.

-- Newsletter: one row per email address.
CREATE TABLE IF NOT EXISTS newsletter (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  email       TEXT    NOT NULL UNIQUE,  -- stored lowercase
  source      TEXT                      -- page path the form was sent from
);

-- Pilot signups from DJs.
CREATE TABLE IF NOT EXISTS pilot_signups (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  name             TEXT    NOT NULL,
  contact          TEXT    NOT NULL,  -- email or Instagram handle
  city             TEXT    NOT NULL,
  gig_type         TEXT    NOT NULL,  -- Club | Small event | Private gig | Other
  screen_available TEXT    NOT NULL,  -- Yes | No | Not sure
  upcoming_gig     TEXT,              -- YYYY-MM-DD, optional
  visuals_today    TEXT,              -- how they handle visuals today, optional
  source           TEXT               -- page path the form was sent from
);
CREATE INDEX IF NOT EXISTS idx_pilot_signups_created_at ON pilot_signups (created_at);
