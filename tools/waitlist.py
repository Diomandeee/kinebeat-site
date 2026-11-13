#!/usr/bin/env python3
"""Read, export and manage the Dancemaxing waitlist.

The list lives in the Supabase project "Brews With Beats" (ref hlwdbwounhtqzpsrcult), table
dancemaxing.waitlist. This tool talks to it through the Supabase Management API with the CLI
token in ~/.supabase/access-token (or $SUPABASE_ACCESS_TOKEN), so no database key is needed on
this Mac. Everything reads production rows unless --env says otherwise.

    tools/waitlist.py count                      how many are waiting, by wave, and who they are
    tools/waitlist.py list [--limit 50]          newest first
    tools/waitlist.py csv [--out list.csv]       full export (stdout without --out)
    tools/waitlist.py wave 1 --first 50          put the 50 earliest waiting people in wave 1
    tools/waitlist.py wave 1 --emails a@x.com,b@y.com
    tools/waitlist.py wave 1 --first 50 --out wave1.txt   also write the wave's emails, one per line
    tools/waitlist.py invited 1 --from wave1.invited.json  mark only the people Apple's group now holds
    tools/waitlist.py invited 1                  mark everyone in wave 1 as invited
    tools/waitlist.py remove someone@x.com       delete them for good (a removal request; the privacy page promises it)
    tools/waitlist.py migrate                    apply supabase/waitlist.sql (idempotent)

Nothing here sends email or shows a link anywhere. Testers get in by email waves (his choice,
2026-11-13): `wave --out` writes the file that the release lane's
`asc_external_beta_dm.py invite <file> --send` takes (on his word, once Apple has approved the beta
build). That writes `<file>.invited.json`, and `invited --from` reads it, so anyone App Store Connect
refused stays waiting in the wave.
"""
import argparse
import csv
import io
import json
import os
import pathlib
import sys
import urllib.request

REF = os.environ.get("DM_WAITLIST_PROJECT", "hlwdbwounhtqzpsrcult")
ROOT = pathlib.Path(__file__).resolve().parent.parent
COLUMNS = ["id", "created_at", "email", "handle", "role", "make", "source", "signups", "wave", "invited_at", "status", "note", "env"]


def token():
    t = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if not t:
        p = pathlib.Path.home() / ".supabase" / "access-token"
        t = p.read_text().strip() if p.exists() else ""
    if not t:
        sys.exit("No Supabase token: set SUPABASE_ACCESS_TOKEN or run `supabase login`.")
    return t


def sql(query):
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=json.dumps({"query": query}).encode(),
        headers={"Authorization": f"Bearer {token()}", "Content-Type": "application/json",
                 "User-Agent": "dancemaxing-waitlist-tool"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            body = r.read().decode()
    except urllib.error.HTTPError as e:
        sys.exit(f"Supabase said {e.code}: {e.read().decode()[:400]}")
    return json.loads(body) if body.strip() else []


def lit(v):
    """A SQL literal. Values are quoted here because the Management API takes one query string."""
    if v is None:
        return "null"
    if isinstance(v, int):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def rows(env, limit=None, order="created_at desc"):
    q = f"select {', '.join(COLUMNS)} from dancemaxing.waitlist where env = {lit(env)} order by {order}"
    if limit:
        q += f" limit {int(limit)}"
    return sql(q)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--env", default="production", choices=["production", "preview", "development"])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("count")
    p = sub.add_parser("list"); p.add_argument("--limit", type=int, default=50)
    p = sub.add_parser("csv"); p.add_argument("--out")
    p = sub.add_parser("wave"); p.add_argument("n", type=int)
    g = p.add_mutually_exclusive_group(required=True)
    g.add_argument("--first", type=int); g.add_argument("--emails")
    p.add_argument("--out", help="also write the wave's emails here, one per line (the invite file)")
    p = sub.add_parser("invited"); p.add_argument("n", type=int)
    p.add_argument("--from", dest="from_file", help="the .invited.json the invite step wrote")
    p = sub.add_parser("remove"); p.add_argument("email")
    sub.add_parser("migrate")
    a = ap.parse_args()
    env = lit(a.env)

    if a.cmd == "migrate":
        sql((ROOT / "supabase" / "waitlist.sql").read_text())
        print("applied supabase/waitlist.sql to", REF)
    elif a.cmd == "count":
        for r in sql(f"select coalesce(wave::text, '-') as wave, status, count(*) as n from dancemaxing.waitlist "
                     f"where env = {env} group by 1, 2 order by 1, 2"):
            print(f"wave {r['wave']:>3}  {r['status']:<8} {r['n']}")
        for r in sql(f"select coalesce(role, '-') as role, count(*) as n from dancemaxing.waitlist "
                     f"where env = {env} and status <> 'removed' group by 1 order by 2 desc"):
            print(f"  {r['role']:<8} {r['n']}")
        total = sql(f"select count(*) as n from dancemaxing.waitlist where env = {env} and status <> 'removed'")[0]["n"]
        print(f"total ({a.env}, not removed): {total}")
    elif a.cmd == "list":
        for r in rows(a.env, a.limit):
            print(f"{r['created_at'][:16]}  {r['email']:<36} @{r['handle'] or '':<20} {r['role'] or '-':<8} wave {r['wave'] or '-':<3} {r['status']}")
            if r.get("make"):
                print(f"{'':18}  makes: {r['make']}")
    elif a.cmd == "csv":
        buf = io.StringIO() if not a.out else open(a.out, "w", newline="")
        w = csv.DictWriter(buf, fieldnames=COLUMNS)
        w.writeheader()
        data = rows(a.env, order="created_at asc")
        for r in data:
            # A cell starting with = + - @ would run as a formula in a spreadsheet: quote it.
            w.writerow({k: ("'" + v if isinstance(v, str) and v[:1] in ("=", "+", "-", "@", "\t", "\r") else v)
                        for k, v in r.items()})
        if a.out:
            buf.close(); print(f"wrote {len(data)} rows to {a.out}", file=sys.stderr)
        else:
            sys.stdout.write(buf.getvalue())
    elif a.cmd == "wave":
        if a.first:
            q = (f"update dancemaxing.waitlist set wave = {a.n}, updated_at = now() where id in ("
                 f"select id from dancemaxing.waitlist where env = {env} and status = 'waiting' and wave is null "
                 f"order by created_at asc limit {int(a.first)}) returning email")
        else:
            emails = ", ".join(lit(e.strip().lower()) for e in a.emails.split(",") if e.strip())
            q = (f"update dancemaxing.waitlist set wave = {a.n}, updated_at = now() where env = {env} "
                 f"and email_norm in ({emails}) and status <> 'removed' returning email")
        got = sql(q)
        print(f"wave {a.n}: {len(got)} people")
        for r in got:
            print(" ", r["email"])
        if a.out:
            # Everyone waiting in this wave, not only the ones just added, so a rerun writes the whole wave.
            members = sql(f"select email from dancemaxing.waitlist where env = {env} and wave = {a.n} "
                          f"and status = 'waiting' order by created_at asc")
            with open(a.out, "w") as f:
                f.write(f"# Dancemaxing wave {a.n}, {len(members)} people, from tools/waitlist.py\n")
                f.writelines(m["email"] + "\n" for m in members)
            print(f"wrote {len(members)} emails to {a.out}", file=sys.stderr)
    elif a.cmd == "invited":
        where = f"env = {env} and wave = {a.n} and status = 'waiting'"
        if a.from_file:
            res = json.load(open(a.from_file)).get("results", [])
            ok = sorted({r["email"].strip().lower() for r in res if r.get("in_group")})
            left = [r["email"] for r in res if not r.get("in_group")]
            if not ok:
                sys.exit(f"nobody in {a.from_file} is in the group; nothing marked")
            where += f" and email_norm in ({', '.join(lit(e) for e in ok)})"
        got = sql(f"update dancemaxing.waitlist set status = 'invited', invited_at = now(), updated_at = now() "
                  f"where {where} returning email")
        print(f"wave {a.n}: {len(got)} marked invited")
        if a.from_file and left:
            print(f"not in the group, still waiting ({len(left)}):")
            for e in left:
                print(" ", e)
    elif a.cmd == "remove":
        # A removal request deletes the row: the privacy page says we remove it, not that we flag it.
        got = sql(f"delete from dancemaxing.waitlist "
                  f"where env = {env} and email_norm = {lit(a.email.strip().lower())} returning email")
        print("deleted" if got else "not on the list", a.email)


if __name__ == "__main__":
    main()
