/**
 * POST /api/signup  -> stores a pilot signup in D1.
 *
 * Bindings (Pages project > Settings > Bindings):
 *   DB                D1 database with db/schema.sql applied   (required)
 * Variables and secrets (Pages project > Settings > Variables and Secrets):
 *   TURNSTILE_SECRET  Turnstile secret key                     (optional; when set, a valid token is required)
 */

const GIG_TYPES = ["Club", "Small event", "Private gig", "Other"];
const SCREEN = ["Yes", "No", "Not sure"];

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function onRequestPost({ request, env }) {
  // Same-origin only: blocks other sites from posting into the table.
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json(403, { ok: false, error: "forbidden" });
  }

  if (!env.DB) return json(503, { ok: false, error: "signup storage is not configured" });

  let data;
  try {
    const type = request.headers.get("Content-Type") || "";
    data = type.includes("application/json")
      ? await request.json()
      : Object.fromEntries(await request.formData());
  } catch {
    return json(400, { ok: false, error: "bad request" });
  }

  // Honeypot: bots fill the hidden field. Pretend success, store nothing.
  if (clean(data._gotcha, 200)) return json(200, { ok: true });

  if (env.TURNSTILE_SECRET) {
    const token = clean(data["cf-turnstile-response"], 2048);
    if (!token) return json(400, { ok: false, error: "captcha required" });
    const body = new FormData();
    body.append("secret", env.TURNSTILE_SECRET);
    body.append("response", token);
    const ip = request.headers.get("CF-Connecting-IP");
    if (ip) body.append("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const outcome = await r.json().catch(() => ({}));
    if (!outcome.success) return json(400, { ok: false, error: "captcha failed" });
  }

  const row = {
    name: clean(data.name, 120),
    contact: clean(data.contact, 200),
    city: clean(data.city, 80),
    gig_type: clean(data.gig_type, 40),
    screen_available: clean(data.screen_available, 20),
    upcoming_gig: clean(data.upcoming_gig, 10),
  };

  const missing = ["name", "contact", "city", "gig_type", "screen_available"].filter((k) => !row[k]);
  if (missing.length) return json(400, { ok: false, error: "missing fields", fields: missing });
  if (!GIG_TYPES.includes(row.gig_type) || !SCREEN.includes(row.screen_available)) {
    return json(400, { ok: false, error: "invalid choice" });
  }
  if (row.upcoming_gig && !/^\d{4}-\d{2}-\d{2}$/.test(row.upcoming_gig)) row.upcoming_gig = "";

  const source = clean(request.headers.get("Referer") || "", 300);

  try {
    await env.DB.prepare(
      `INSERT INTO signups (name, contact, city, gig_type, screen_available, upcoming_gig, source)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
    )
      .bind(row.name, row.contact, row.city, row.gig_type, row.screen_available, row.upcoming_gig || null, source)
      .run();
  } catch (e) {
    console.error("D1 insert failed", e);
    return json(500, { ok: false, error: "could not save" });
  }

  return json(201, { ok: true });
}

export function onRequest() {
  return json(405, { ok: false, error: "method not allowed" });
}
