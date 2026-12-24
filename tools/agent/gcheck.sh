#!/usr/bin/env bash
# One command, a few lines out, for the Godot project (the Godot twin of check.sh; Dec 18; strict since HO-01, #17).
# Gates, in order: import, parse every script, rule fixtures, the bot through the whole stage on each seed.
# Every gate that fails prints a FAIL line, and the script exits 1 (0 only when all pass), so CI and agents can
# trust it. A parse failure stops before the fixtures and bots (they could only hang on a broken game).
#   tools/agent/gcheck.sh               seeds 6 and 9, whole stage, needs a CLEAR on each
#   SEEDS="6 9 12" tools/agent/gcheck.sh
#   SECS=120 tools/agent/gcheck.sh      shorter bot runs: no CLEAR is then required (smoke only)
#   GODOT=/path/to/godot tools/agent/gcheck.sh
# Finds Godot in $GODOT, then /root/godot/Godot_v4.8-stable_linux.x86_64, then godot or godot4 on PATH.
set -u
cd "$(dirname "$0")/../../godot"
G="${GODOT:-}"
for c in /root/godot/Godot_v4.8-stable_linux.x86_64 godot godot4; do
  [ -n "$G" ] && break
  command -v "$c" >/dev/null 2>&1 && G="$c"
done
[ -z "$G" ] && { echo "FAIL no Godot found: set GODOT=/path/to/godot (4.8)"; exit 1; }
LOG="${GCHECK_LOGS:-/tmp}"
mkdir -p "$LOG"
SECS="${SECS:-480}"      # a whole stage takes the bot about 400 s since Dec 23
fails=()
fail() { echo "FAIL $*"; fails+=("$1"); }
# Godot's own noise that says nothing about the game: no sound card, no Vulkan, a missing editor settings file
noise='ALSA|alsa|Vulkan|VK_KHR|Condition "status < 0"|Condition "err != OK"|switching to OpenGL|editor_settings'
echo "head: $(git log -1 --format='%h %s' 2>/dev/null | cut -c1-80) · $("$G" --version 2>/dev/null | head -1)"

# 1. import: new art has to import before scripts can load it
timeout 300 "$G" --headless --path . --import >"$LOG/gcheck-import.log" 2>&1
rc=$?
[ $rc = 124 ] && fail import "timed out after 300 s"
ierr=$(grep -E 'ERROR|SCRIPT ERROR' "$LOG/gcheck-import.log" | grep -vE "$noise" | head -3)
[ -n "$ierr" ] && fail import "$(echo "$ierr" | tr '\n' ' ' | cut -c1-200)"

# 2. parse every script
bad=0
for f in $(find scripts -name '*.gd' | sort); do
  out=$(timeout 60 "$G" --headless --path . --check-only --script "res://$f" 2>&1 | grep -A1 -E 'SCRIPT ERROR|Parse Error' | head -2)
  [ -n "$out" ] && { fail parse "$f: $(echo "$out" | tr '\n' ' ' | cut -c1-200)"; bad=1; }
done
if [ $bad = 1 ]; then echo "GCHECK FAIL (${fails[*]}): stopped before fixtures and bots"; exit 1; fi
echo "parse: all scripts clean"

# 3. rule fixtures: the run must print its summary, say OK, log no script errors and exit 0
timeout 300 "$G" --headless --path . -- --test >"$LOG/gcheck-test.log" 2>&1
rc=$?
grep -E '^FAIL' "$LOG/gcheck-test.log" | head -8
sum=$(grep -E '^FIXTURES' "$LOG/gcheck-test.log")
terr=$(grep -cE 'SCRIPT ERROR' "$LOG/gcheck-test.log")
if [ $rc = 124 ]; then fail fixtures "timed out after 300 s"
elif [ -z "$sum" ]; then fail fixtures "no summary line (exit $rc): $(tail -2 "$LOG/gcheck-test.log" | tr '\n' ' ' | cut -c1-160)"
elif ! echo "$sum" | grep -q 'FIXTURES OK' || [ $rc != 0 ]; then fail fixtures "$sum (exit $rc)"
elif [ "$terr" != 0 ]; then fail fixtures "$sum but $terr script errors in the log"
else echo "$sum"; fi

# 4. the bot on each seed, side by side
for s in ${SEEDS:-6 9}; do
  timeout 600 "$G" --headless --path . -- --bot --seed=$s --secs=$SECS >"$LOG/gcheck-bot-$s.log" 2>&1 &
done
wait
for s in ${SEEDS:-6 9}; do
  L="$LOG/gcheck-bot-$s.log"
  clear=$(grep -o 'CLEAR t=[0-9.]* boss=[0-9.]*' "$L" | head -1)
  bot=$(grep 'HIGH ORBIT BOT' "$L" | grep -oE '(score|deaths|peak_bullets|sim_step_us|peak_parts|cap_drops)=[0-9./]+' | tr '\n' ' ')
  stg=$(grep 'HIGH ORBIT STAGE' "$L" | grep -oE 'events=[0-9/]+|skipped=\{[^}]*\}' | tr '\n' ' ')
  err=$(grep -E 'SCRIPT ERROR|ERROR:' "$L" | grep -cvE "$noise")
  echo "seed $s: ${clear:-NO CLEAR} ${bot}${stg}"
  if [ -z "$bot" ]; then fail "bot-$s" "no result line (timed out or crashed): $(tail -2 "$L" | tr '\n' ' ' | cut -c1-160)"; continue; fi
  [ "$err" != 0 ] && fail "bot-$s" "$err errors in $L: $(grep -E 'SCRIPT ERROR|ERROR:' "$L" | grep -vE "$noise" | head -1 | cut -c1-160)"
  sk=$(echo "$stg" | grep -oE 'skipped=\{[^}]*\}' | sed 's/skipped={ *//; s/ *}//')
  [ -n "$sk" ] && fail "bot-$s" "timeline events skipped (no handler): $sk"
  mb=$(grep -o 'HIGH ORBIT BLASTS missing=.*' "$L" | sed 's/.*missing=//')
  [ -n "$mb" ] && fail "bot-$s" "no explosion body for: $mb (one line in tools/art/fx/blasts/enemies.json, see docs/explosions.md)"
  if [ "$SECS" -ge 480 ]; then
    [ -z "$clear" ] && fail "bot-$s" "no CLEAR in a whole-stage run"
    ev=$(echo "$stg" | grep -oE 'events=[0-9]+/[0-9]+' | sed 's/events=//')
    [ -n "$ev" ] && [ "${ev%/*}" != "${ev#*/}" ] && fail "bot-$s" "only $ev timeline events ran"
  fi
done

if [ ${#fails[@]} = 0 ]; then echo "GCHECK OK"; exit 0; fi
echo "GCHECK FAIL (${fails[*]})"
exit 1
