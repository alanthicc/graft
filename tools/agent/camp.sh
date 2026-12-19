#!/usr/bin/env bash
# HO-03 stationary-camp evidence: park the ship (no movement, no release) at
# left/centre/right and run to the end of each named window. Deaths are
# cumulative from stage start, so read a window against the previous one.
# A camp that survives a window with plates intact is a flag for human review,
# not proof the encounter is broken. Bot evidence only; Pat's flight decides.
#   tools/agent/camp.sh                 seed 6, all windows
#   SEED=9 tools/agent/camp.sh
#   GODOT=/path/to/godot tools/agent/camp.sh
set -u
cd "$(dirname "$0")/../../godot"
G="${GODOT:-}"
for c in /root/godot/Godot_v4.8-stable_linux.x86_64 godot godot4; do
  [ -n "$G" ] && break
  command -v "$c" >/dev/null 2>&1 && G="$c"
done
[ -z "$G" ] && { echo "FAIL no Godot found: set GODOT=/path/to/godot (4.8)"; exit 1; }
SEED="${SEED:-6}"
for spec in "zipper 20" "laser-school 34" "warden-held-breath 76" "lattice-run-in 92"; do
  set -- $spec
  for x in 40 180 320; do
    line=$(timeout 300 "$G" --headless --path . -- --bot --seed="$SEED" --secs="$2" --camp="$x:540" 2>/dev/null | grep '^HIGH ORBIT CAMP')
    echo "$1 x=$x ${line:-NO RESULT}"
  done
done
