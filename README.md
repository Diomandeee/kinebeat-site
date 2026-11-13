# Dancemaxing site

The public website for Dancemaxing, the single-phone app built from the MotionMixApp repo (target `MotionMix`, `PUBLIC_BUILD`). MotionMix is the studio's own name; Dancemaxing is what the public sees. (The repo is still named kinebeat-site after the first name tried on 2026-11-11.)

- `index.html`: landing page
- `support/`: support page (the store's Support URL)
- `privacy/`: privacy policy (the store's Privacy Policy URL)
- `store/LISTING.md`: store and beta text, privacy label answers, review notes
- `assets/`: `site.css` (support, privacy, admin), the one-screen home's `home.css` and `home.js` (tabs, the phone's glide, the LumeWorld room behind it, the beat read from the take's clock), the waitlist form script (`join.js`) and `MEDIA.txt`, the list of binary media (icons; `take.mp4`, the 11-12 Fluid take with its music; `world.mp4`, his LumeWorld body from 11-13; their posters) kept on the origin branch `assets/dancemaxing-site-media`
- `api/waitlist.js`: the waitlist form's endpoint (Vercel function). `api/waitlist-export.js`: CSV export, off until `WAITLIST_ADMIN_TOKEN` is set; `admin/` is its page
- `supabase/waitlist.sql`: the waitlist store (Supabase project Brews With Beats, schema `dancemaxing`)
- `tools/waitlist.py`: count, list, export CSV, put people in waves (uses the Supabase CLI token, no database key)
- `tools/publish.sh`: `preview [ref]` or `production` (production only on Mohamed's word)

Static files plus two Vercel functions, no build step. Publish with `tools/publish.sh`. Domain: `dancemaxing.com` (Mohamed's, at Squarespace Domains). Serve it over HTTPS.

Preview locally: `python3 -m http.server 8977 --directory .` then open http://127.0.0.1:8977/.

## The waitlist

The landing page form posts to `/api/waitlist`, which calls one database function (`public.dancemaxing_waitlist_join`, service role only). It takes an email, an optional Instagram or TikTok handle, and the `?ref=` of the link that brought the person. A repeat signup adds to a counter instead of a second row and gets the same answer as a new one. Against bots: a hidden honeypot field, a minimum time on the page, an Origin check, and rate limits in the database (6 tries an hour from one address, keyed by a salted hash and never the address itself; 400 every 10 minutes from everyone). Preview deployments write `env = preview` rows, so tests never mix with the real list.

Vercel env (production and preview): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `WAITLIST_IP_SALT`. Optional `WAITLIST_ADMIN_TOKEN` turns the CSV export on.

Waves: `tools/waitlist.py wave 1 --first 50`, send that wave the beta link yourself, then `tools/waitlist.py invited 1`. The site never shows the public beta link; that waits on Mohamed's word.

Copy rules: plain words, no em dashes, nothing claimed that the app does not do. Every claim on the support and privacy pages was checked against the code; when the app changes, change the page in the same change.
