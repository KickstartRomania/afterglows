/* Afterglows signups (Cloudflare D1 / SQLite). Safe to run more than once. */

/* Newsletter: one row per email address. */
CREATE TABLE IF NOT EXISTS newsletter (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  email       TEXT    NOT NULL UNIQUE,  /* stored lowercase */
  source      TEXT                      /* page path the form was sent from */
);

/* Pilot signups from DJs. At least one of email / social is filled. */
CREATE TABLE IF NOT EXISTS pilot_signups (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  name           TEXT    NOT NULL,  /* name or DJ name */
  email          TEXT,              /* stored lowercase */
  social         TEXT,              /* Instagram handle or SoundCloud / Mixcloud / RA link */
  city           TEXT    NOT NULL,
  gig_type       TEXT    NOT NULL,  /* Club | Bar | Small event | Private party | Festival | Other */
  music_style    TEXT    NOT NULL,  /* comma-separated: House, Techno, Melodic / Progressive, Drum & Bass, Hip-hop / R&B, Open format, Other */
  crowd_size     TEXT,              /* Under 50 | 50 to 200 | 200 to 500 | 500+ */
  visuals_today  TEXT,              /* how they handle visuals today */
  source         TEXT               /* page path the form was sent from */
);
CREATE INDEX IF NOT EXISTS idx_pilot_signups_created_at ON pilot_signups (created_at);
