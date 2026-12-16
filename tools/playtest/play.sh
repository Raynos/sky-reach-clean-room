#!/bin/bash
# Run assisted diagnostics in a private phone-sized browser and record screenshots.
#
#   URL=http://127.0.0.1:<port>/ ./play.sh name1 "js1" wait1 [name2 "js2" wait2 ...]
# Each triple runs JS in the page (empty = nothing), waits waitN ms and saves a screenshot
# (name "-" skips it). Set PLAYTEST_FIXTURE to import an explicit save.
# The screenshots and resulting save live in the printed run directory.
# Use your own loopback dev server. W and H set the viewport.
set -euo pipefail

D="$(cd "$(dirname "$0")" && pwd)"
URL=${URL:?set URL to your own loopback server, e.g. URL=http://127.0.0.1:5174/}
ORIGIN=$(node -e '
  const url = new URL(process.argv[1]);
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.port || url.username || url.password) {
    throw new Error("Use a private HTTP loopback origin with an explicit port");
  }
  console.log(url.origin);
' "$URL")
RUN_DIR=$(mktemp -d "${TMPDIR:-/tmp}/sky-play.XXXXXXXX")
SESSION=${RUN_DIR##*/}
unset AGENT_BROWSER_RESTORE AGENT_BROWSER_SESSION_NAME AGENT_BROWSER_INIT_SCRIPTS
printf '{}\n' > "$RUN_DIR/browser.json"
browser() { agent-browser --config "$RUN_DIR/browser.json" --session "$SESSION" --restore-save never "$@"; }
trap 'browser close >/dev/null 2>&1 || true' EXIT
printf 'Run directory %s\n' "$RUN_DIR"
W=${W:-402}; H=${H:-874}
mkdir -p "$RUN_DIR/shots"
SAVE_KEYS='["skyreach.save.v2","skyreach.director.v2","skyreach.save.transaction"]'

if [ -n "${PLAYTEST_FIXTURE:-}" ]; then
  node - "$PLAYTEST_FIXTURE" "$ORIGIN" "$SAVE_KEYS" > "$RUN_DIR/fixture.js" <<'NODE'
const [file, origin, keys] = process.argv.slice(2);
const source = JSON.parse(require('node:fs').readFileSync(file, 'utf8'));
const saves = JSON.parse(keys).filter((key) => typeof source[key] === 'string').map((key) => [key, source[key]]);
if (!saves.length) throw new Error('The fixture contains no Sky Reach saves');
console.log(`if (location.origin === ${JSON.stringify(origin)} && localStorage.length === 0) {
  for (const [key, value] of ${JSON.stringify(saves)}) localStorage.setItem(key, value);
}`);
NODE
  export AGENT_BROWSER_INIT_SCRIPTS="$RUN_DIR/fixture.js"
fi

browser open about:blank >/dev/null
browser set viewport "$W" "$H" 1 >/dev/null
browser open "$URL" >/dev/null
if [ "$(browser eval 'location.origin')" != "\"$ORIGIN\"" ]; then
  printf 'The local game redirected to a different origin\n' >&2
  exit 1
fi
READY=false
for i in $(seq 1 30); do
  R=$(browser eval 'typeof window.__dbg' | tail -1)
  if [ "$R" = '"object"' ]; then READY=true; break; fi
  browser wait 500 >/dev/null
done
if [ "$READY" = false ]; then browser errors; exit 1; fi
browser eval --stdin < "$D/bot.js" >/dev/null
browser eval 'BOT()' >/dev/null
browser wait 3500 >/dev/null

while [ $# -ge 3 ]; do
  NAME=$1; JS=$2; WAIT=$3; shift 3
  if [[ ! "$NAME" =~ ^[-a-zA-Z0-9_]+$ ]]; then printf 'Invalid screenshot name %s\n' "$NAME" >&2; exit 1; fi
  if [ -n "$JS" ]; then browser eval --stdin <<< "$JS"; fi
  browser wait "$WAIT" >/dev/null
  if [ "$NAME" != "-" ]; then browser screenshot "$RUN_DIR/shots/$NAME.png" >/dev/null; fi
done

browser eval 'BSTOP(); __dbg.game.director.save(); 1' >/dev/null
browser eval "Object.fromEntries($SAVE_KEYS.map((key) => [key, localStorage.getItem(key)]).filter(([, value]) => value !== null))" > "$RUN_DIR/save.json"
browser eval 'window.__dbg.stats()'
browser errors
