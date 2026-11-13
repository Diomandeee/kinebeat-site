// POST /api/waitlist: the dancemaxing.com waitlist form.
//
// Body (JSON): { email, handle?, role?, make?, source?, company? (honeypot, must be empty), elapsed (ms the page was open) }
// role is one of dancer / fitness / creator / studio / curious; make is free text, at most 280 characters.
// Answers: 200 { ok: true } for a signup, a repeat signup, and for anything that looks like a bot
// (so bots learn nothing); 400 { ok: false, field } for a bad email or handle; 429 when rate limited.
//
// Storage: Supabase project "Motion", table dancemaxing.waitlist, through the one function
// public.dancemaxing_waitlist_join (supabase/waitlist.sql). Rate limits live in the database, keyed
// by a salted hash of the IP; the IP itself is never stored.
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

function clientIP(request) {
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = request.headers.get("x-forwarded-for");
  return fwd ? fwd.split(",")[0].trim() : "unknown";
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

  // Bots: a filled honeypot or a form sent faster than a person can type. Answer like a success.
  const elapsed = Number(body.elapsed);
  if ((body.company && String(body.company).length > 0) || !Number.isFinite(elapsed) || elapsed < MIN_ELAPSED_MS) {
    return json(200, { ok: true });
  }

  const email = typeof body.email === "string" ? body.email.slice(0, 300) : "";
  const handle = typeof body.handle === "string" ? body.handle.slice(0, 120) : "";
  const source = typeof body.source === "string" ? body.source.slice(0, 60) : "";
  const role = typeof body.role === "string" ? body.role.slice(0, 20) : "";
  const make = typeof body.make === "string" ? body.make.slice(0, 280) : "";
  const ipHash = createHash("sha256").update(`${salt}:${clientIP(request)}`).digest("hex");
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
  if (!res.ok) return json(502, { ok: false, error: "store_error" });
  const out = await res.json();
  switch (out && out.status) {
    case "joined":
    case "already":
      // Same answer either way, so the form never tells anyone whether an email is on the list.
      return json(200, { ok: true });
    case "rate_limited":
      return json(429, { ok: false, error: "rate_limited" });
    case "invalid":
      return json(400, { ok: false, field: out.field || "email" });
    default:
      return json(502, { ok: false, error: "store_error" });
  }
}

export function GET() {
  return json(405, { ok: false, error: "method" });
}
