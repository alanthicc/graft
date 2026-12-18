#!/usr/bin/env bash
# One command, a few lines out, for the Godot project (the Godot twin of check.sh; Dec 18).
# Checks every script parses, runs the rule fixtures, then the bot on seeds 6 and 9 side by side.
#   tools/agent/gcheck.sh               seeds 6 and 9
#   SEEDS="6 9 12" tools/agent/gcheck.sh
#   SECS=120 tools/agent/gcheck.sh      shorter bot runs (default 330, the whole stage)
#   GODOT=/path/to/godot tools/agent/gcheck.sh
# Finds Godot in $GODOT, then /root/godot/Godot_v4.8-stable_linux.x86_64, then godot or godot4 on PATH.
set -u
cd "$(dirname "$0")/../../godot"
G="${GODOT:-}"
for c in /root/godot/Godot_v4.8-stable_linux.x86_64 godot godot4; do
  [ -n "$G" ] && break
  command -v "$c" >/dev/null 2>&1 && G="$c"
done
[ -z "$G" ] && { echo "no Godot found: set GODOT=/path/to/godot (4.8)"; exit 1; }
echo "head: $(git log -1 --format='%h %s' | cut -c1-80)"
# new art needs importing before scripts can load it
timeout 300 "$G" --headless --path . --import >/tmp/gcheck-import.log 2>&1 || true
bad=0
for f in $(find scripts -name '*.gd' | sort); do
  out=$(timeout 60 "$G" --headless --path . --check-only --script "res://$f" 2>&1 | grep -A1 'SCRIPT ERROR' | head -2)
  [ -n "$out" ] && { echo "PARSE $f: $(echo "$out" | tr '\n' ' ' | cut -c1-200)"; bad=1; }
done
[ $bad = 0 ] && echo "parse: all scripts clean"
timeout 300 "$G" --headless --path . -- --test >/tmp/gcheck-test.log 2>&1
grep -E '^FAIL' /tmp/gcheck-test.log | head -8
grep -E 'FIXTURES' /tmp/gcheck-test.log || { echo "fixtures: no summary line"; tail -3 /tmp/gcheck-test.log; }
for s in ${SEEDS:-6 9}; do
  timeout 900 "$G" --headless --path . -- --bot --seed=$s --secs=${SECS:-330} >/tmp/gcheck-bot-$s.log 2>&1 &
done
wait
for s in ${SEEDS:-6 9}; do
  L=/tmp/gcheck-bot-$s.log
  clear=$(grep -o 'CLEAR t=[0-9.]* boss=[0-9.]*' $L | head -1)
  bot=$(grep 'HIGH ORBIT BOT' $L | grep -oE '(score|deaths|peak_bullets|sim_step_us)=[0-9.]+' | tr '\n' ' ')
  stg=$(grep 'HIGH ORBIT STAGE' $L | grep -oE 'events=[0-9/]+|skipped=\{[^}]*\}' | tr '\n' ' ')
  err=$(grep -cE 'SCRIPT ERROR|ERROR:' $L)
  echo "seed $s: ${clear:-NO CLEAR} ${bot}${stg}$( [ "$err" != 0 ] && echo " ERRORS $err (see $L)")"
done
