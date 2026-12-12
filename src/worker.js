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

const GIG_TYPES = ["Club", "Bar", "Small event", "Private party", "Festival", "Other"];
const MUSIC_STYLES = ["House", "Techno", "Melodic / Progressive", "Drum & Bass", "Hip-hop / R&B", "Open format", "Other"];
const CROWD_SIZES = ["Under 50", "50 to 200", "200 to 500", "500+"];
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
    const form = await request.formData();
    const out = {};
    for (const key of new Set(form.keys())) {
      const all = form.getAll(key).filter((v) => typeof v === "string");
      out[key] = all.length > 1 ? all : all[0];
    }
    return out;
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
  const styles = [].concat(data.music_style || []).map((v) => clean(v, 40));
  const row = {
    name: clean(data.name, 120),
    email: clean(data.email, 254).toLowerCase(),
    social: clean(data.social, 300),
    city: clean(data.city, 80),
    gig_type: clean(data.gig_type, 40),
    music_style: [...new Set(styles)].filter((v) => MUSIC_STYLES.includes(v)).join(", "),
    crowd_size: clean(data.crowd_size, 20),
    visuals_today: clean(data.visuals_today, 500),
  };

  const missing = ["name", "email", "social", "city", "gig_type", "music_style", "crowd_size", "visuals_today"].filter((k) => !row[k]);
  if (data.consent !== "yes") missing.push("consent");
  if (missing.length) return json(400, { ok: false, error: "missing fields", fields: missing });
  if (!EMAIL_RE.test(row.email)) return json(400, { ok: false, error: "invalid email", fields: ["email"] });
  if (!GIG_TYPES.includes(row.gig_type) || !CROWD_SIZES.includes(row.crowd_size)) {
    return json(400, { ok: false, error: "invalid choice" });
  }

  await env.DB.prepare(
    `INSERT INTO pilot_signups (name, email, social, city, gig_type, music_style, crowd_size, visuals_today, source)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`
  )
    .bind(row.name, row.email, row.social, row.city, row.gig_type, row.music_style,
          row.crowd_size, row.visuals_today, source(request))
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

/**
 * Videos need byte-range responses: Safari will not play a <video> whose server answers a
 * Range request with the whole file (200) instead of the slice (206). Static assets ignore
 * Range, so /media/*.mp4|webm come through here and get sliced from the full asset.
 */
async function media(request, env) {
  const range = request.headers.get("Range");
  const res = await env.ASSETS.fetch(request);
  const headers = new Headers(res.headers);
  headers.set("Accept-Ranges", "bytes");
  if (!range || res.status !== 200) return new Response(res.body, { status: res.status, headers });

  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  let start, end;
  if (m && m[1] !== "") {
    start = Number(m[1]);
    end = m[2] !== "" ? Math.min(Number(m[2]), size - 1) : size - 1;
  } else if (m && m[2] !== "") {
    start = Math.max(size - Number(m[2]), 0); // suffix range: last N bytes
    end = size - 1;
  }
  if (start === undefined || start > end || start >= size) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(request.method === "HEAD" ? null : buf.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return api(request, env, url);
    if (url.pathname.startsWith("/media/") && /\.(mp4|webm)$/.test(url.pathname)) return media(request, env);
    return env.ASSETS.fetch(request);
  },
};
