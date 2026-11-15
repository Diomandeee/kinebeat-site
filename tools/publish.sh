#!/bin/bash
# Publish the Dancemaxing site to Vercel (project "dancemaxing", team diomandeees-projects).
#
#   tools/publish.sh preview [<git ref>]   a preview deployment; prints its URL. Default ref: gate main.
#   tools/publish.sh production            dancemaxing.com. Only on Mohamed's own yes. Gate main only.
#
# What goes out: the public pages (index.html, support/, privacy/, admin/, crate/), assets/, the waitlist
# functions in api/ and package.json. Not store/ (internal notes), tools/, supabase/ or the README.
#
# Binary media (icons, hero film, poster) are not in the Foundry base: the gate keeps text only.
# They live on the origin branch assets/dancemaxing-site-media and are listed with their sha256 in
# assets/MEDIA.txt; this script copies them in and refuses to publish if one is missing or differs.
#
# Static files plus two Node functions; nothing is built here (Vercel runs the functions).
set -euo pipefail
MODE=${1:?usage: publish.sh preview [ref] | production}
REPO=$(cd "$(dirname "$0")/.." && pwd)
GIT="git -C $REPO"
SCOPE=diomandeees-projects
PROJECT_ID=prj_aj2AJQvFON9N08kX7ftix4kRc9yW
ORG_ID=team_UfOOoLKqrVpWCzZUDAfovLBD
MEDIA_REF=refs/remotes/origin/assets/dancemaxing-site-media

~/.config/foundry/bin/foundry-fetch kinebeat-site +refs/heads/main:refs/foundry/kinebeat-site/main >/dev/null
$GIT fetch -q origin "+refs/heads/assets/dancemaxing-site-media:$MEDIA_REF"
case "$MODE" in
  production)
    REF=refs/foundry/kinebeat-site/main
    [ "${2:-}" = "" ] || { echo "production publishes gate main only" >&2; exit 2; }
    ;;
  preview) REF=${2:-refs/foundry/kinebeat-site/main} ;;
  *) echo "usage: publish.sh preview [ref] | production" >&2; exit 2 ;;
esac
SHA=$($GIT rev-parse "$REF^{commit}")
echo "site $MODE from $SHA"

OUT=$(mktemp -d "${TMPDIR:-/tmp}/dancemaxing-site.XXXXXX")
trap 'rm -rf "$OUT"' EXIT
PATHS="index.html support privacy assets"
for p in admin api package.json crate; do $GIT cat-file -e "$SHA:$p" 2>/dev/null && PATHS="$PATHS $p"; done
$GIT archive "$SHA" $PATHS | tar -x -C "$OUT"

# Media: every line of assets/MEDIA.txt is "<path> <sha256> <bytes>".
if [ -f "$OUT/assets/MEDIA.txt" ]; then
  while read -r path sum bytes; do
    case "$path" in ''|'#'*) continue ;; esac
    mkdir -p "$(dirname "$OUT/$path")"
    $GIT show "$MEDIA_REF:$path" > "$OUT/$path"
    got=$(shasum -a 256 "$OUT/$path" | cut -d' ' -f1)
    [ "$got" = "$sum" ] || { echo "media $path: sha256 $got, expected $sum" >&2; exit 3; }
  done < "$OUT/assets/MEDIA.txt"
  rm "$OUT/assets/MEDIA.txt"
fi

# No "trailingSlash": it would 308 the POST to /api/waitlist. Without it /support and /support/ both
# serve, so the store's URLs (with the slash) keep working.
cat > "$OUT/vercel.json" <<'EOF'
{
  "cleanUrls": true,
  "headers": [
    { "source": "/(.*)", "headers": [
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
      { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
      { "key": "Content-Security-Policy", "value": "frame-ancestors 'none'" },
      { "key": "X-Frame-Options", "value": "DENY" }
    ] },
    { "source": "/admin/(.*)", "headers": [ { "key": "X-Robots-Tag", "value": "noindex, nofollow" } ] },
    { "source": "/assets/(.*)\\.(mp4|jpg|png)", "headers": [ { "key": "Cache-Control", "value": "public, max-age=86400" } ] }
  ]
}
EOF
mkdir -p "$OUT/.vercel"
printf '{"projectId":"%s","orgId":"%s","projectName":"dancemaxing"}\n' "$PROJECT_ID" "$ORG_ID" > "$OUT/.vercel/project.json"

find "$OUT" -type f -not -path '*/.vercel/*' | sed "s|$OUT/||" | sort
if grep -rl -i "kinebeat\|body beat\|bodybeat" "$OUT" --include=*.html --include=*.js --include=*.css; then
  echo "an old name is still in the pages" >&2; exit 3
fi
cd "$OUT"
if [ "$MODE" = production ]; then
  vercel deploy --prod --yes --scope "$SCOPE" 2>&1 | tail -6
else
  vercel deploy --yes --scope "$SCOPE" 2>&1 | tail -6
fi
