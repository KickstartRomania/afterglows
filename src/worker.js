/**
 * Afterglows Worker: serves the static site in ./public and handles the two signup forms.
 *
 *   GET  /api/status      -> { newsletter: bool, pilot: bool }  (is storage ready for each form?)
 *   POST /api/newsletter  -> stores an email in D1 table `newsletter`
 *   POST /api/pilot       -> stores a pilot signup in D1 table `pilot_signups`
 *
 * Binding: DB (D1 database with db/schema.sql applied). Until it exists, /api/status reports
 * false and the page keeps showing "being set up" instead of a form, so nothing breaks.
 *
 * Spam protection: same-origin check (Origin must match this host), hidden honeypot field `_gotcha`,
 * strict validation of every field. No IP addresses are stored.
 */

const GIG_TYPES = ["Club", "Small event", "Private gig", "Other"];
const SCREEN = ["Yes", "No", "Not sure"];
const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return false; // browsers always send Origin on a POST from fetch()
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

async function readBody(request) {
  const type = request.headers.get("Content-Type") || "";
  if (type.includes("application/json")) return await request.json();
  if (type.includes("multipart/form-data") || type.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(await request.formData());
  }
  throw new Error("unsupported content type");
}

async function tableExists(db, name) {
  const row = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?1").bind(name).first();
  return !!row;
}

async function status(env) {
  if (!env.DB) return { newsletter: false, pilot: false };
  try {
    const [newsletter, pilot] = await Promise.all([tableExists(env.DB, "newsletter"), tableExists(env.DB, "pilot_signups")]);
    return { newsletter, pilot };
  } catch (e) {
    console.error("D1 status check failed", e);
    return { newsletter: false, pilot: false };
  }
}

function source(request) {
  // Store only the page path the form was sent from, not the full referrer.
  try { return new URL(request.headers.get("Referer") || "").pathname.slice(0, 200); } catch { return ""; }
}

async function newsletter(data, request, env) {
  const email = clean(data.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) return json(400, { ok: false, error: "invalid email", fields: ["email"] });
  if (data.consent !== "yes") return json(400, { ok: false, error: "consent required", fields: ["consent"] });

  // Signing up twice is fine: keep the first row, answer ok so the address isn't revealed as known.
  await env.DB.prepare("INSERT INTO newsletter (email, source) VALUES (?1, ?2) ON CONFLICT (email) DO NOTHING")
    .bind(email, source(request))
    .run();
  return json(201, { ok: true });
}

async function pilot(data, request, env) {
  const row = {
    name: clean(data.name, 120),
    contact: clean(data.contact, 200),
    city: clean(data.city, 80),
    gig_type: clean(data.gig_type, 40),
    screen_available: clean(data.screen_available, 20),
    upcoming_gig: clean(data.upcoming_gig, 10),
    visuals_today: clean(data.visuals_today, 500),
  };
  const missing = ["name", "contact", "city", "gig_type", "screen_available"].filter((k) => !row[k]);
  if (data.consent !== "yes") missing.push("consent");
  if (missing.length) return json(400, { ok: false, error: "missing fields", fields: missing });
  if (!GIG_TYPES.includes(row.gig_type) || !SCREEN.includes(row.screen_available)) {
    return json(400, { ok: false, error: "invalid choice" });
  }
  if (row.upcoming_gig && !/^\d{4}-\d{2}-\d{2}$/.test(row.upcoming_gig)) row.upcoming_gig = "";

  await env.DB.prepare(
    `INSERT INTO pilot_signups (name, contact, city, gig_type, screen_available, upcoming_gig, visuals_today, source)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
  )
    .bind(row.name, row.contact, row.city, row.gig_type, row.screen_available,
          row.upcoming_gig || null, row.visuals_today || null, source(request))
    .run();
  return json(201, { ok: true });
}

const HANDLERS = { "/api/newsletter": newsletter, "/api/pilot": pilot };

async function api(request, env, url) {
  if (url.pathname === "/api/status") {
    if (request.method !== "GET") return json(405, { ok: false, error: "method not allowed" });
    return json(200, await status(env));
  }

  const handler = HANDLERS[url.pathname];
  if (!handler) return json(404, { ok: false, error: "not found" });
  if (request.method !== "POST") return json(405, { ok: false, error: "method not allowed" });
  if (!sameOrigin(request)) return json(403, { ok: false, error: "forbidden" });

  let data;
  try {
    data = await readBody(request);
    if (!data || typeof data !== "object") throw new Error("empty");
  } catch {
    return json(400, { ok: false, error: "bad request" });
  }

  // Honeypot: bots fill the hidden field. Pretend success, store nothing.
  if (clean(data._gotcha, 200)) return json(200, { ok: true });

  if (!env.DB) return json(503, { ok: false, error: "signup storage is not configured" });

  try {
    return await handler(data, request, env);
  } catch (e) {
    console.error("D1 write failed", url.pathname, e);
    return json(500, { ok: false, error: "could not save" });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return api(request, env, url);
    return env.ASSETS.fetch(request);
  },
};
