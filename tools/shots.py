#!/usr/bin/env python3
"""Full-page pictures of a site page at desktop and phone widths, to look at a layout before it ships.

    <python with playwright> tools/shots.py --path /crate/ --out ~/site-shots [--widths 1440,390] [--channel chrome]

Serves the repo's files on a free local port (the pages use root paths like /assets/site.css), opens the
page in a headless browser, ends the entrance animations so nothing is caught half faded, and writes
<out>/<name>-<width>.png. It also prints, per width, whether the page scrolls sideways and which elements
stick out past the viewport, because that is the usual phone bug and a picture can hide it.

Binary media is not in this repo (see assets/MEDIA.txt), so icons and films show as missing here. Run it
on a worker, not on Mac1.
"""
import argparse
import functools
import http.server
import json
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

SETTLE = """() => {
  document.documentElement.style.scrollBehavior = 'auto';
  for (const a of document.getAnimations()) {
    const timing = a.effect && a.effect.getComputedTiming();
    if (timing && timing.iterations !== Infinity) a.finish();
  }
  const vw = document.documentElement.clientWidth;
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const b = el.getBoundingClientRect();
    if (b.width && (b.right > vw + 1 || b.left < -1)) out.push((el.className || el.tagName) + ' ' + Math.round(b.left) + '..' + Math.round(b.right));
  }
  return {vw, scrollsSideways: document.documentElement.scrollWidth > vw, sticksOut: out.slice(0, 8), height: document.documentElement.scrollHeight};
}"""


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--path", default="/")
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--widths", default="1440,390")
    ap.add_argument("--channel", default="chrome")
    args = ap.parse_args(argv)
    from playwright.sync_api import sync_playwright

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a, **k: None
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:%d" % server.server_address[1]
    name = args.path.strip("/").replace("/", "-") or "home"
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=args.channel)
        for width in [int(w) for w in args.widths.split(",")]:
            phone = width < 600
            page = browser.new_page(viewport={"width": width, "height": 844 if phone else 900},
                                    device_scale_factor=2 if phone else 1)
            page.goto(base + args.path, wait_until="networkidle")
            page.wait_for_timeout(1500)
            facts = page.evaluate(SETTLE)
            shot = args.out / ("%s-%d.png" % (name, width))
            page.screenshot(path=str(shot), full_page=True)
            print(json.dumps({"width": width, "shot": str(shot), **facts}))
            page.close()
        browser.close()
    server.shutdown()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
