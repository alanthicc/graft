#!/usr/bin/env bash
# One command, a few lines out (token saver, Dec 17): build the test page, run the bio bots, check the last commit.
#   tools/agent/check.sh            seeds 6 and 9 (the usual pair)
#   SEEDS="6 9 12" tools/agent/check.sh
#   NOBUILD=1 tools/agent/check.sh  reuse dist/graft-test.html
set -u
cd "$(dirname "$0")/../.."
if [ -z "${NOBUILD:-}" ]; then
  node tools/build.mjs --test > /tmp/agent-build.log 2>&1 || { echo "BUILD FAILED"; tail -5 /tmp/agent-build.log; exit 1; }
fi
f=dist/graft-test.html
echo "build: $(git log -1 --format='%h %s' | cut -c1-70)  page $(( $(stat -c %s $f) / 1048576 )) MB"
for s in ${SEEDS:-6 9}; do
  STAGES=2 SHIPS=0 SEEDS=1 SEED0=$s KIND=bio POL=bot30 node test/measure-bio.js $f /tmp/agent-bot-$s.json > /tmp/agent-bot-$s.log 2>&1 \
    || { echo "seed $s: BOT CRASHED"; tail -3 /tmp/agent-bot-$s.log; continue; }
  node -e '
    const r = require(process.argv[1])[0] || {};
    const d = r.deaths || [];
    const what = d.map(x => (x.t != null ? Math.round(x.t) + "s " : "") + (x.kind || x.by || x.what || "")).join(", ");
    const miss = Object.keys(r.miss || {}).length + Object.keys(r.missGlow || {}).length;
    const boss = r.boss ? `, ${r.boss.name} ${Math.round(r.boss.secs)} s` : "";
    console.log(`seed ${process.argv[2]}: ${r.end || "?"}, stage ${Math.round(r.wall || 0)} s${boss}, deaths ${d.length}${what ? " (" + what + ")" : ""}, grade ${(r.sst || {}).grade || "?"}${miss ? ", MISSING SPRITES " + miss : ""}`);
  ' /tmp/agent-bot-$s.json $s
done
# a line like "// foo(bar);" added in the last commit is usually code swallowed by a comment
sw=$(git show HEAD | grep '^+' | grep -E '//[^/]*[a-zA-Z_]+\([^)]*\);' | grep -v '^+++' | grep -v '^+\s*#' | head -5)
[ -n "$sw" ] && { echo "check: possible swallowed code in HEAD:"; echo "$sw"; } || echo "check: no swallowed code in HEAD"
