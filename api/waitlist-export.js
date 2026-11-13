// GET /api/waitlist-export: the whole waitlist as CSV, for Mohamed (people who asked off are deleted, not listed).
//
// Off unless WAITLIST_ADMIN_TOKEN is set on the Vercel project (then it answers 404). Send the
// token as "Authorization: Bearer <token>"; /admin/ does that from a form, never from a URL.
// ?env=preview reads the preview test rows instead of the real list.

import { timingSafeEqual, createHash } from "node:crypto";

const COLUMNS = ["id", "created_at", "email", "handle", "role", "make", "source", "signups", "wave", "invited_at", "status", "note"];

function same(a, b) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

function cell(v) {
  if (v === null || v === undefined) return "";
  let s = String(v);
  // Spreadsheet formula injection: a cell that starts with = + - @ is read as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(request) {
  const admin = process.env.WAITLIST_ADMIN_TOKEN;
  if (!admin || admin.length < 24) return new Response("Not found", { status: 404 });
  const auth = request.headers.get("authorization") || "";
  const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!given || !same(given, admin)) {
    return new Response("Unauthorized", { status: 401, headers: { "cache-control": "no-store" } });
  }
  const env = new URL(request.url).searchParams.get("env") === "preview" ? "preview" : "production";
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Page by id: the store answers at most 1000 rows per call.
  const rows = [];
  try {
    for (let after = 0, page = 0; page < 200; page++) {
      const res = await fetch(`${url}/rest/v1/rpc/dancemaxing_waitlist_export`, {
        method: "POST",
        headers: { apikey: key, "content-type": "application/json" },
        body: JSON.stringify({ p_env: env, p_after_id: after, p_limit: 1000 }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) return new Response("Store error", { status: 502, headers: { "cache-control": "no-store" } });
      const got = await res.json();
      rows.push(...got);
      if (got.length < 1000) break;
      after = got[got.length - 1].id;
    }
  } catch {
    return new Response("Store unreachable", { status: 502, headers: { "cache-control": "no-store" } });
  }
  const csv = [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="dancemaxing-waitlist-${env}-${day}.csv"`,
      "cache-control": "no-store",
      "x-waitlist-count": String(rows.length),
    },
  });
}
