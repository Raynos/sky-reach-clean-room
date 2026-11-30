#!/bin/bash
# Play the game in a phone-sized browser with the bot (bot.js), taking screenshots along the way.
#
#   URL=http://localhost:<port>/ ./play.sh name1 "js1" wait1 [name2 "js2" wait2 ...]
#
# Each triple runs "js" in the page (empty = nothing), waits waitN ms, then saves shots/nameN.png
# (name "-" = no screenshot). The journey continues from save.json beside this script (none = a new
# game) and is written back at the end; copy one of saves/*.json to save.json to start from there.
# The browser is closed when it finishes.
#
# URL has no default on purpose: many agents share this machine, so start your own dev server
# (pnpm dev picks a free port and prints it) and pass its address. W and H set the viewport.
D="$(cd "$(dirname "$0")" && pwd)"
URL=${URL:?set URL to your own dev server, e.g. URL=http://localhost:5174/}
export AGENT_BROWSER_SESSION=${AGENT_BROWSER_SESSION:-skyreach-$$}
W=${W:-402}; H=${H:-874}
mkdir -p "$D/shots"
agent-browser set viewport $W $H 1 >/dev/null 2>&1
agent-browser open "$URL" >/dev/null 2>&1
if [ -f "$D/save.json" ]; then
  echo "(function(){var s=$(cat "$D/save.json");localStorage.clear();for(var k in s)localStorage.setItem(k,s[k]);return Object.keys(s).length})()" | agent-browser eval --stdin 2>&1 | tail -1
else
  echo "localStorage.clear();0" | agent-browser eval --stdin >/dev/null 2>&1
fi
agent-browser open "$URL" >/dev/null 2>&1
agent-browser set viewport $W $H 1 >/dev/null 2>&1
for i in $(seq 1 30); do
  R=$(echo "typeof window.__dbg" | agent-browser eval --stdin 2>/dev/null | tail -1)
  if [ "$R" = '"object"' ]; then break; fi
  agent-browser wait 500 >/dev/null 2>&1
done
cat "$D/bot.js" | agent-browser eval --stdin >/dev/null 2>&1
echo "BOT()" | agent-browser eval --stdin >/dev/null 2>&1
agent-browser wait 3500 >/dev/null 2>&1
while [ $# -ge 3 ]; do
  NAME=$1; JS=$2; WAIT=$3; shift 3
  if [ -n "$JS" ]; then echo "$JS" | agent-browser eval --stdin 2>&1 | tail -2 | grep -v "^null$\|^undefined$"; fi
  agent-browser wait $WAIT >/dev/null 2>&1
  if [ "$NAME" != "-" ]; then agent-browser screenshot "$D/shots/$NAME.png" >/dev/null 2>&1; fi
done
echo "BSTOP();__dbg.game.rpg.save&&__dbg.game.rpg.save();1" | agent-browser eval --stdin >/dev/null 2>&1
agent-browser wait 2500 >/dev/null 2>&1
echo "(function(){var o={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);o[k]=localStorage.getItem(k)}return JSON.stringify(o)})()" | agent-browser eval --stdin 2>/dev/null | tail -1 | python3 -c "import sys,json; s=json.loads(sys.stdin.read()); open('$D/save.json','w').write(s); print('saved', len(s))"
echo "JSON.stringify(window.__dbg.stats())" | agent-browser eval --stdin 2>&1 | tail -1
agent-browser errors 2>&1 | tail -6; agent-browser console 2>&1 | grep -i -E "error|THREE" | cut -c1-300 | tail -5
agent-browser close >/dev/null 2>&1
