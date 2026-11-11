# Body Beat site

The public website for Body Beat, the single-phone app built from the MotionMixApp repo (target `MotionMix`, `PUBLIC_BUILD`). MotionMix is the studio's own name; Body Beat is what the public sees. (The repo is still named kinebeat-site after the name tried first on 2026-11-11.)

- `index.html`: landing page
- `support/`: support page (the store's Support URL)
- `privacy/`: privacy policy (the store's Privacy Policy URL)
- `store/LISTING.md`: store and beta text, privacy label answers, review notes
- `assets/`: stylesheet and icons (the icon is the app's own AppIcon.png)

Static files, no build step. Serve the folder as is. Domain: `getbodybeat.com` (HTTPS only, as every `.app` domain is).

Preview locally: `python3 -m http.server 8977 --directory .` then open http://127.0.0.1:8977/.

Copy rules: plain words, no em dashes, nothing claimed that the app does not do. Every claim on the support and privacy pages was checked against the code; when the app changes, change the page in the same change.
