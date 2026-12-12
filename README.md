# Afterglows website (afterglows.eu)

A static landing page with no build step. Everything that gets deployed is in `public/`; deploy that folder as it is.

## Files (in `public/`)

| File | What it is |
| --- | --- |
| `config.js` | **The only file you need to edit:** demo video, signup link or endpoint, contact email, privacy link |
| `index.html` | Page markup and copy, plus page and social metadata |
| `styles.css` | Design tokens (colors and fonts at the top) and layout |
| `main.js` | Demo player, signup modes, footer links |
| `../functions/api/signup.js` | Pages Function that saves signups to D1 |
| `../db/schema.sql` | D1 table definition |
| `assets/` | Logo, City concept still, favicon and icons, social image, self-hosted fonts (Inter and Barlow Condensed, OFL) |
| `_headers` | Cloudflare Pages security and cache headers |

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

## Pilot signups (Cloudflare D1)

The short form posts to `/api/signup`, a Pages Function in `functions/api/signup.js`. It stores each signup as a row in a D1 database. Until the database is bound, the form shows an error instead of the thanks message, so do the setup below before launch.

Spam protection: a hidden honeypot field, a same-origin check, strict validation of the choices, and optional Cloudflare Turnstile. No IP addresses are stored.

**One-time setup in the Cloudflare dashboard**
1. Storage & Databases > D1 SQL Database > Create database. Name it `afterglows` and pick the EU location hint (Western or Eastern Europe).
2. Open the database > Console. Paste the contents of `db/schema.sql` and run it.
3. Workers & Pages > the `afterglows` Pages project > Settings > Bindings > Add > D1 database. Variable name `DB`, database `afterglows`. Add it for Production (and Preview if you want previews to save too).
4. Redeploy so the binding takes effect: Deployments > latest deployment > Retry deployment, or push a commit.

**Optional Turnstile**
1. Turnstile > Add widget. Domain `afterglows.eu` (add `afterglows.pages.dev` too), mode Managed.
2. Put the site key in `public/config.js` as `turnstileSiteKey`.
3. Pages project > Settings > Variables and Secrets > add secret `TURNSTILE_SECRET` with the secret key. Redeploy.

**Reading signups**
- Dashboard: D1 > `afterglows` > Console, then run `SELECT * FROM signups ORDER BY created_at DESC;`. The Tables view also lets you browse the rows.
- CLI: `npx wrangler d1 execute afterglows --remote --command "SELECT * FROM signups ORDER BY created_at DESC"`. Add `--json` to export.

**Local test of the function**
```bash
npx wrangler pages dev public --d1 DB=afterglows-local
```

## Other signup options

Set one of these in `config.js` instead:

- `signupUrl`: a Google Form (or any signup page). When set, it wins: every **Join the pilot** button opens it in a new tab and the form is hidden.
- `signupEndpoint`: where the short form POSTs (`/api/signup` by default). The page shows the short form (name, email or Instagram, city, type of gig, screen or projector, optional gig date) and shows "Thanks. We'll be in touch about the pilot." only after a 2xx response.

With both empty the page runs in preview mode and shows "Pilot signup is being set up." Don't launch publicly in that state.

## Deploy to Cloudflare Pages

**Current setup: Worker with static assets (Workers Builds).** `wrangler.jsonc` serves `public/` as a static-assets Worker named `afterglows`. In the dashboard: Workers & Pages > Create application > From Git repository > `KickstartRomania/afterglows`, build command empty, deploy command `npx wrangler deploy`. Add `afterglows.eu` under the Worker's Settings > Domains & Routes.

Note: `functions/api/signup.js` is a Pages Function and does not run on a Worker. To turn the D1 form back on, the endpoint has to move into a Worker script (`main` in `wrangler.jsonc`) with a D1 binding.

Every push to `main` then deploys. Other branches get preview URLs.


**Alternative A, dashboard upload (no token needed)**
1. Cloudflare dashboard > Workers & Pages > Create > Pages > Upload assets.
2. Project name `afterglows`, upload the `public` folder (or `afterglows-site-public.zip`). You get `https://afterglows.pages.dev`.
3. Project > Custom domains > Set up a custom domain > `afterglows.eu`. Since the zone is on the same account, Cloudflare adds the DNS record itself.
4. Optional: also add `www.afterglows.eu`, then create a Redirect Rule (Rules > Redirect Rules) from `www.afterglows.eu/*` to `https://afterglows.eu/${1}` with status 301.

**Alternative B, Wrangler**
```bash
export CLOUDFLARE_API_TOKEN=...   # token with Cloudflare Pages: Edit
export CLOUDFLARE_ACCOUNT_ID=...
npx wrangler pages project create afterglows --production-branch main
npx wrangler pages deploy public --project-name afterglows --branch main
```
Custom domains are then added in the dashboard as in step 3 above.

## Public copy guardrails

Afterglows is an early Mac prototype. Public copy sticks to live audio and 3D visuals. Don't mention in-app AI scene generation, lasers, clip switching or projection mapping until they are real.
