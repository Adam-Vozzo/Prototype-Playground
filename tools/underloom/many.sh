#!/bin/bash
# Several scripts for shot.mjs in one run of the browser, as starting it costs more than most of them:
#   tools/underloom/many.sh /tmp/all.js staged=tools/underloom/checks/staged.js room:dye.madder=tools/underloom/meet.js room:dye.woad=tools/underloom/meet.js
#   node tools/underloom/shot.mjs --area sampler --blind --script /tmp/all.js --query "sp=mordant"
# Each gets a function of its own; `room:<id>` goes to that room first. Checks that empty the area (pen.ts) come before the rooms.
out=$1; shift
echo 'const all = {};' > "$out"
echo 'const goto_ = async (id) => { g.go("world", id); for (let i = 0; i < 900; i++) { g.frame(1/30); await new Promise((r) => setTimeout(r, 4)); if (g.world?.here?.id === id && i > 30) break; } };' >> "$out"
for a in "$@"; do
  n=${a%%=*}; f=${a#*=}
  echo "try {" >> "$out"
  case $n in room:*) echo "await goto_('${n#room:}');" >> "$out";; esac
  { echo "all['$n'] = await (async () => {"; cat "$f"; echo "})(); } catch (e) { all['$n'] = String(e && e.stack || e); }"; } >> "$out"
done
echo 'return all;' >> "$out"
