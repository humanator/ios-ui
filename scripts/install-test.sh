#!/usr/bin/env bash
# Installs every registry item from public/r into a blank Next app, the way an app would, then type-checks
# and builds it. Also checks that the README's tint block survives, that dark mode follows the device, and
# that installing again changes nothing. INSTALL_REGISTRY_URL installs from that namespace URL (with {name}) instead
# of serving public/r on this machine, to check the pinned URLs of a release.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP_PARENT="$(mktemp -d)"
APP="$APP_PARENT/blank-app"
SERVER=

cleanup() {
  [ -z "$SERVER" ] || kill "$SERVER" 2>/dev/null || true
  rm -rf "$APP_PARENT"
}
trap cleanup EXIT

fail() {
  echo "FAIL: $1" >&2
  exit 1
}

# Runs a command quietly, showing its output only if it fails.
run() {
  local what="$1"
  shift
  echo "$what..."
  "$@" > "$APP_PARENT/log" 2>&1 < /dev/null || {
    cat "$APP_PARENT/log" >&2
    fail "$what"
  }
}

[ "$(npm --version | cut -d. -f1)" -ge 12 ] || fail "npm 12 or later is needed (npx -y npm@12 run test:install)"

run "creating a blank app" npx --yes create-next-app@16.4.6 "$APP" --yes --typescript --tailwind --app --no-src-dir \
  --eslint --import-alias '@/*' --use-npm --skip-install --disable-git
cd "$APP"
run "installing the blank app" npm install -E shadcn@4.24.1 tw-animate-css@1.5.0 clsx@2.1.1 tailwind-merge@3.7.0
mkdir -p lib
cp "$ROOT/registry/ios/lib/utils.ts" lib/utils.ts

TINT="$(awk '/^\/\* App tint/ { on = 1 } on && /^```/ { exit } on' "$ROOT/README.md")"
[ -n "$TINT" ] || fail "finding the tint block in README.md"
cat > app/globals.css <<EOF
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

$TINT
EOF

if [ -n "${INSTALL_REGISTRY_URL:-}" ]; then
  REGISTRY_URL="$INSTALL_REGISTRY_URL"
else
  PORT="$(node -p 'const s = require("net").createServer().listen(0, "127.0.0.1", () => { console.log(s.address().port); s.close() }); ""' | tr -d '\n')"
  REGISTRY_URL="http://127.0.0.1:$PORT/r/{name}.json"
fi
cat > components.json <<EOF
{
  "\$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-mira",
  "rsc": true,
  "tsx": true,
  "tailwind": { "config": "", "css": "app/globals.css", "baseColor": "neutral", "cssVariables": true, "prefix": "" },
  "iconLibrary": "hugeicons",
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "registries": { "@ios": "$REGISTRY_URL" }
}
EOF

if [ -z "${INSTALL_REGISTRY_URL:-}" ]; then
  node "$ROOT/scripts/serve.mjs" "$ROOT/public" "$PORT" &
  SERVER=$!
  disown # no "Terminated" message when it's stopped
  run "starting the registry server" curl --silent --fail --retry 20 --retry-connrefused --retry-delay 1 "http://127.0.0.1:$PORT/r/theme.json"
fi

ITEMS=()
while IFS= read -r name; do ITEMS+=("@ios/$name"); done < <(node -p "require('$ROOT/registry.json').items.map((i) => i.name).join('\n')")
run "installing ${#ITEMS[@]} items" npx shadcn add --yes --overwrite "${ITEMS[@]}"

[[ "$(cat app/globals.css)" == *"$TINT"* ]] || fail "the tint block in globals.css was changed"
grep -qF '@import "./ios.css";' app/globals.css || fail "globals.css doesn't import ios.css"
! grep -nF '.dark' app/*.css || fail "dark mode uses a .dark class"
grep -qF 'prefers-color-scheme: dark' app/ios.css || fail "dark mode doesn't follow the device"

run "linting installed lens and dialog" npx eslint components/glass-lens.tsx components/ui/dialog.tsx
run "generating route types" npx next typegen
run "type-checking" npx tsc --noEmit
run "building" npx next build

copy() {
  mkdir "$1"
  tar -cf - --exclude ./node_modules --exclude ./.next . | tar -xf - -C "$1"
}
copy "$APP_PARENT/first"
run "installing again" npx shadcn add --yes --overwrite "${ITEMS[@]}"
copy "$APP_PARENT/second"
diff -r "$APP_PARENT/first" "$APP_PARENT/second" || fail "installing again changed the files above"

echo "PASS: all ${#ITEMS[@]} items install, build and reinstall cleanly"
