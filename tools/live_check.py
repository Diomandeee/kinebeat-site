#!/usr/bin/env python3
"""Look at a page on the live site in a real browser, without writing anything to the list.

    <python with playwright> tools/live_check.py --url https://dancemaxing.com/crate/ --out ~/site-shots [--channel chrome]

It takes a desktop and a phone picture, lists every request that failed, and, when the page has the
signup form, fills it in and catches the request the form would send: the request is read and then
dropped, so no row reaches the list. That shows what the page really posts (the email, and the "source"
that says which page the signup came from) without a test row in production.
Run it on a worker, not on Mac1.
"""
import argparse
import json
from pathlib import Path


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--url", required=True)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--channel", default="chrome")
    args = ap.parse_args(argv)
    from playwright.sync_api import sync_playwright

    args.out.mkdir(parents=True, exist_ok=True)
    name = args.url.rstrip("/").split("/")[-1] or "home"
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=args.channel)
        for width, height, scale in ((1440, 900, 1), (390, 844, 2)):
            page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=scale)
            failed = []
            page.on("response", lambda r: failed.append("%d %s" % (r.status, r.url)) if r.status >= 400 else None)
            page.on("requestfailed", lambda r: failed.append("failed %s" % r.url))
            page.goto(args.url, wait_until="networkidle")
            page.wait_for_timeout(1500)
            shot = args.out / ("live-%s-%d.png" % (name, width))
            page.screenshot(path=str(shot))
            row = {"width": width, "shot": str(shot), "title": page.title(), "failed": failed,
                   "scrollsSideways": page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")}
            if width == 1440 and page.locator("#join").count():
                caught = {}

                def catch(route):
                    caught["body"] = json.loads(route.request.post_data or "{}")
                    route.abort()
                page.route("**/api/waitlist", catch)
                page.fill("#join-email", "form-check@example.com")
                page.wait_for_timeout(1700)                      # the form refuses anything sent too fast
                page.click("#join-go")
                page.wait_for_timeout(1200)
                body = caught.get("body", {})
                row["form"] = {"posted": bool(body), "source": body.get("source"), "fields": sorted(body),
                               "reached_the_list": False}
            print(json.dumps(row))
            page.close()
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
