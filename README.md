# Afterglows website (afterglows.eu)

A static landing page with no build step. Everything that gets deployed is in `public/`; deploy that folder as it is.

## Files (in `public/`)

| File | What it is |
| --- | --- |
| `config.js` | **The only file you need to edit:** demo video, signup API or external link, contact email, privacy link |
| `index.html` | Page markup and copy, plus page and social metadata |
| `styles.css` | Design tokens (colors and fonts at the top) and layout |
| `main.js` | Demo player, signup modes, footer links |
| `../src/worker.js` | Worker: serves `public/` and saves signups to D1 |
| `../db/schema.sql` | D1 table definition |
| `assets/` | Logo, City concept still, favicon and icons, social image, self-hosted fonts (Inter and Barlow Condensed, OFL) |
| `_headers` | Security and cache headers for the static files |

## Preview locally

```bash
cd afterglows/public
python3 -m http.server 8080
# open http://localhost:8080
```

Or with Cloudflare's tooling, from `public/`: `npx wrangler pages dev .`

## Swap the demo

In `config.js` set `demo.video` to the MP4 or WebM URL of the cleared City footage (a file in `assets/` works too, such as `/assets/city.mp4`).
The hero then shows a poster with a play button, the secondary CTA becomes **Watch the demo**, and the video plays with controls on click.
Leave it `""` to keep the **City concept preview** still.

## Signups (Worker + Cloudflare D1)

`src/worker.js` is the Worker. It serves everything in `public/` and handles three API routes:

| Route | What it does |
| --- | --- |
| `GET /api/status` | Says which forms have storage ready: `{"newsletter": true, "pilot": true}` |
| `POST /api/newsletter` | Saves an email to the `newsletter` table |
| `POST /api/pilot` | Saves a pilot signup to the `pilot_signups` table |

The page calls `/api/status` on load. Until the D1 database is bound and the schema has run, the pilot section shows "Pilot signup is being set up" and the newsletter box stays hidden, so the live site never shows a form that can't save. The thanks message appears only after the Worker confirms the save.

Spam protection: same-origin check (the browser's `Origin` must be this site), a hidden honeypot field, and strict validation of every field. No IP addresses are stored. A repeat newsletter signup with the same email is ignored.

**One-time setup in the Cloudflare dashboard**
1. Storage & databases > D1 SQL database > Create database. Name `afterglows`. Under Location, pick a hint of Western Europe or Eastern Europe. Create.
2. Open the database > Console. Paste all of `db/schema.sql` and run it. Tables `newsletter` and `pilot_signups` appear under Tables.
3. On the database's overview page, copy the Database ID.
4. Add the binding in `wrangler.jsonc` (already done for the current database) (not in the dashboard: Workers Builds deploys from this file, so a binding added only in the dashboard can be dropped on the next push):
   ```jsonc
   "d1_databases": [{ "binding": "DB", "database_name": "afterglows", "database_id": "<the id>" }]
   ```
   The database ID is not a secret; it only works inside this Cloudflare account.
5. Push to `main`. After the build, `https://afterglows.eu/api/status` should show both as `true`, and the forms appear.

**Reading signups**
- Dashboard: D1 > `afterglows` > Console, then run
  `SELECT * FROM pilot_signups ORDER BY created_at DESC;` or `SELECT * FROM newsletter ORDER BY created_at DESC;`.
  The Tables view also lets you browse rows.
- CLI: `npx wrangler d1 execute afterglows --remote --command "SELECT * FROM pilot_signups ORDER BY created_at DESC"`. Add `--json` for a file you can turn into a spreadsheet.
- Remove someone who asks: `DELETE FROM newsletter WHERE email = 'name@example.com';`

**Local test**
```bash
npm i --no-save wrangler@4
npx wrangler dev                       # no DB bound: forms stay hidden
# with a local DB: copy wrangler.jsonc to wrangler.test.jsonc, add the d1_databases block with any id, then
npx wrangler d1 execute afterglows -c wrangler.test.jsonc --local --file db/schema.sql
npx wrangler dev -c wrangler.test.jsonc
```

## Deploy

A Worker with static assets, deployed by Workers Builds. In the dashboard: Workers & Pages > Create application > From Git repository > `KickstartRomania/afterglows`, build command empty, deploy command `npx wrangler deploy`. `afterglows.eu` is attached under the Worker's Settings > Domains & Routes.

Every push to `main` deploys to afterglows.eu. Other branches get preview URLs.

## Public copy guardrails

Public copy follows the elevator pitch (2026-12-12): a stage that directs itself. It listens to the mixer, picks a new 3D scene per song, cuts and fires effects on the beat, and shows on screens, projected walls (corner pin, grid warp, masks), or both. Runs in the browser on macOS and Linux, Windows on the way. Don't mention in-app AI scene generation or lasers until they are real.
