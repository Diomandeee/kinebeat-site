// POST /api/waitlist: the dancemaxing.com waitlist form.
//
// Body (JSON): { email, handle?, role?, make?, source?, contact_url_2? (honeypot, must be empty), elapsed (ms the page was open) }
// role is one of dancer / fitness / creator / studio / curious; make is free text, at most 280 characters.
// Answers: 200 { ok: true } for a signup, a repeat signup, and for anything that looks like a bot
// (so bots learn nothing); 400 { ok: false, field } for a bad email or handle; 429 when one address
// has tried too often; 503 { error: "busy" } when everyone together passes the flood limit.
//
// Storage: Supabase project "Brews With Beats", table dancemaxing.waitlist, through the one function
// public.dancemaxing_waitlist_join (supabase/waitlist.sql). Rate limits live in the database, keyed
// by a salted hash of the IP (IPv6 by its /64); the IP itself is never stored.
//
// Env (Vercel project "dancemaxing"): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (the project's secret key,
// sb_secret_..., sent as apikey only; the legacy JWT keys are off on that project), WAITLIST_IP_SALT.
// VERCEL_ENV (set by Vercel) decides which list a row goes on: production rows are the real list,
// preview rows are tests and never show up in tools/waitlist.py's default read.

import { createHash } from "node:crypto";

const ALLOWED_HOSTS = new Set(["dancemaxing.com", "www.dancemaxing.com", "dancemaxing.vercel.app"]);
// Preview deployments of this project only: dancemaxing-<hash>-diomandeees-projects.vercel.app
const PREVIEW_HOST = /^dancemaxing-[a-z0-9-]+-diomandeees-projects\.vercel\.app$/;
const MIN_ELAPSED_MS = 1500;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function originAllowed(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  let host;
  try { host = new URL(origin).hostname; } catch { return false; }
  if (ALLOWED_HOSTS.has(host) || PREVIEW_HOST.test(host)) return true;
  return process.env.VERCEL_ENV === "development" && (host === "localhost" || host === "127.0.0.1");
}

// Vercel sets x-real-ip / x-forwarded-for at its edge (a client's own values are replaced).
function clientIP(request) {
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = request.headers.get("x-forwarded-for");
  return fwd ? fwd.split(",")[0].trim() : "unknown";
}

// The address the limit is keyed on. IPv4 as is. IPv6 by its first 64 bits: one home or phone gets a
// whole /64, so keying on the full address would let one person rotate through billions of them.
export function limitKey(ip) {
  if (!ip.includes(":")) return ip;
  let a = ip.replace(/^\[|\]$/g, "").split("%")[0].toLowerCase();
  const v4 = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) return v4[1];
  const [head, tail] = a.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined ? (tail ? tail.split(":") : []) : null;
  const groups = t === null ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  if (groups.length !== 8) return a;
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

export async function POST(request) {
  if (!originAllowed(request)) return json(403, { ok: false, error: "origin" });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const salt = process.env.WAITLIST_IP_SALT;
  if (!url || !key || !salt) return json(503, { ok: false, error: "not_configured" });

  const raw = await request.text();
  if (raw.length > 2000) return json(413, { ok: false, error: "too_large" });
  let body;
  try { body = JSON.parse(raw); } catch { return json(400, { ok: false, error: "bad_json" }); }
  if (typeof body !== "object" || body === null) return json(400, { ok: false, error: "bad_json" });

  // Bots: a filled honeypot or a form sent faster than a person can type. Answer like a success,
  // and leave a line in the function log so a real person caught by this would show up there.
  const elapsed = Number(body.elapsed);
  const trap = body.contact_url_2 ?? body.company;
  if ((trap && String(trap).length > 0) || !Number.isFinite(elapsed) || elapsed < MIN_ELAPSED_MS) {
    console.warn(`waitlist drop: ${trap ? "honeypot" : "too fast"} elapsed=${Number.isFinite(elapsed) ? Math.round(elapsed) : "none"}`);
    return json(200, { ok: true });
  }

  const email = typeof body.email === "string" ? body.email.slice(0, 300) : "";
  const handle = typeof body.handle === "string" ? body.handle.slice(0, 120) : "";
  const source = typeof body.source === "string" ? body.source.slice(0, 60) : "";
  const role = typeof body.role === "string" ? body.role.slice(0, 20) : "";
  const make = typeof body.make === "string" ? body.make.slice(0, 280) : "";
  const ipHash = createHash("sha256").update(`${salt}:${limitKey(clientIP(request))}`).digest("hex");
  const env = process.env.VERCEL_ENV || "development";

  let res;
  try {
    res = await fetch(`${url}/rest/v1/rpc/dancemaxing_waitlist_join`, {
      method: "POST",
      headers: { apikey: key, "content-type": "application/json" },
      body: JSON.stringify({ p_email: email, p_handle: handle, p_source: source, p_ip_hash: ipHash, p_env: env, p_role: role, p_make: make }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return json(502, { ok: false, error: "store_unreachable" });
  }
  if (!res.ok) {
    console.error(`waitlist store ${res.status}`);
    return json(502, { ok: false, error: "store_error" });
  }
  let out;
  try { out = await res.json(); } catch { return json(502, { ok: false, error: "store_error" }); }
  switch (out && out.status) {
    case "joined":
    case "already":
      // Same answer either way, so the form never tells anyone whether an email is on the list.
      return json(200, { ok: true });
    case "rate_limited":
      return json(429, { ok: false, error: "rate_limited" });
    case "busy":
      return json(503, { ok: false, error: "busy" });
    case "invalid":
      return json(400, { ok: false, field: out.field || "email" });
    default:
      return json(502, { ok: false, error: "store_error" });
  }
}

export function GET() {
  return json(405, { ok: false, error: "method" });
}
