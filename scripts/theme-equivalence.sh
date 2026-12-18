#!/usr/bin/env bash
# Theme equivalence test: installing the `theme` item into a copy of the reference app must
# compile to the same CSS as the app's own globals.css did before the move.
#
# The EXPECTED side is not the app's globals.css verbatim, because the theme deliberately
# changes where the tint comes from. It is the original globals.css with:
#   - --primary, --primary-foreground and --tab-text (light and dark) rewritten to the
#     var(--tint…) forms the theme uses,
#   - --row-lead, the app's only app-specific rule, moved out of the theme's :root into the
#     app's own block, and
#   - the app's own block (tint values plus --row-lead, below) appended.
# Everything else must compile identically. Compiled, minified CSS is compared, so comments
# and formatting in the source may differ.
#
# Usage: scripts/theme-equivalence.sh <reference app git repo> [git ref, default main]
# Build public/r first (npm run build).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP_REPO="${1:?usage: $0 <reference app git repo> [git ref]}"
REF="${2:-main}"
SHADCN="$ROOT/node_modules/.bin/shadcn"
TAILWIND="$ROOT/node_modules/.bin/tailwindcss"
THEME_JSON="$ROOT/public/r/theme.json"

fail() { echo "FAIL: $*" >&2; exit 1; }

[ -f "$THEME_JSON" ] || fail "$THEME_JSON not found (run npm run build)"

WORK="$(mktemp -d "${TMPDIR:-/tmp}/theme-equivalence.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
APP="$WORK/app"
mkdir "$APP"
git -C "$APP_REPO" archive "$REF" | tar -x -C "$APP"
ln -s "$(cd "$APP_REPO" && pwd)/node_modules" "$APP/node_modules"
CSS="$APP/app/globals.css"

# The app's own block: its tint, and the one rule only it uses.
APP_BLOCK='/* App tint, read by the theme. */
:root {
  --tint: oklch(0.52 0.13 150);
  --tint-foreground: oklch(0.99 0.01 150);
  --tint-text: #1a7338;
  /* The date column in a list row. Capped, so large text leaves room for the name beside it. */
  --row-lead: min(2.875rem, 58px);
}

@media (prefers-color-scheme: dark) {
  :root {
    --tint: oklch(0.74 0.15 150);
    --tint-foreground: oklch(0.2 0.04 150);
    --tint-text: var(--tint);
  }
}'

compile() { (cd "$APP" && "$TAILWIND" -i app/globals.css -o "$1" --minify 2>/dev/null); }

# Replaces every line declaring $1 in $CSS with "$1: $2;", and checks it found $3 of them.
rewrite() {
  local count
  count="$(grep -cE "^\s*$1:" "$CSS" || true)"
  [ "$count" = "$3" ] || fail "expected $3 '$1' lines in the original globals.css, found $count"
  PROP="$1" VALUE="$2" perl -pi -e 's/^(\s*)\Q$ENV{PROP}\E:.*$/$1$ENV{PROP}: $ENV{VALUE};/' "$CSS"
}

# EXPECTED: the original, with the tint indirection and the app's block.
rewrite --primary 'var(--tint, #0088ff)' 2
rewrite --primary-foreground 'var(--tint-foreground, #fff)' 2
rewrite --tab-text 'var(--tint-text, var(--primary))' 2
grep -qE '^\s*--row-lead:' "$CSS" || fail "no --row-lead in the original globals.css"
perl -ni -e 'print unless /^\s*--row-lead:/' "$CSS"
printf '\n%s\n' "$APP_BLOCK" >> "$CSS"
compile "$WORK/expected.css"

# ACTUAL: the three imports and the app's block, then the theme installed on top.
{
  grep -E '^@import ' "$CSS"
  printf '\n%s\n' "$APP_BLOCK"
} > "$WORK/start.css"
[ "$(grep -c '^@import ' "$WORK/start.css")" = 3 ] || fail "expected 3 @import lines"
cp "$WORK/start.css" "$CSS"
(cd "$APP" && "$SHADCN" add "$THEME_JSON" --yes --overwrite --silent) || fail "shadcn add failed"
compile "$WORK/actual.css"

# Dark mode follows the system setting, never a .dark class.
if grep -n '\.dark' "$APP"/app/*.css; then fail "theme install wrote a .dark selector or variant"; fi
grep -q 'prefers-color-scheme: dark' "$APP"/app/*.css || fail "no prefers-color-scheme: dark rule"

# The app's block survives the install untouched.
APP_BLOCK="$APP_BLOCK" perl -0ne 'exit(index($_, $ENV{APP_BLOCK}) < 0)' "$CSS" \
  || fail "the app's block was changed by the install"

# Re-running the install (a theme update) changes nothing.
mkdir "$WORK/before"
cp "$APP"/app/*.css "$WORK/before/"
(cd "$APP" && "$SHADCN" add "$THEME_JSON" --yes --overwrite --silent) || fail "second shadcn add failed"
for f in "$APP"/app/*.css; do
  cmp -s "$f" "$WORK/before/$(basename "$f")" || {
    diff -u "$WORK/before/$(basename "$f")" "$f" >&2 || true
    fail "re-running the install changed $(basename "$f")"
  }
done

if ! cmp -s "$WORK/expected.css" "$WORK/actual.css"; then
  diff <(tr '}' '\n' < "$WORK/expected.css") <(tr '}' '\n' < "$WORK/actual.css") | head -40 >&2 || true
  fail "compiled CSS differs from the expected (< expected, > actual)"
fi

echo "PASS: theme compiles identically to the reference app's CSS ($(wc -c < "$WORK/actual.css" | tr -d ' ') bytes)"
