#!/usr/bin/env bash
# HO-03 stationary-camp evidence: park the ship (no movement, no release) at
# left/centre/right and run to the end of each named window. Deaths are
# cumulative from stage start, so read a window against the previous one:
# the delta is what that stretch of the stage did to a parked ship. The
# STAGE line prints with each result so a window can be mapped to the
# stage clock (gates hold it, so window seconds are not timeline seconds)
# and section it actually reached. A camp that survives a window with
# plates intact is a flag for human review, not proof the encounter is
# broken. Bot evidence only; Pat's flight decides.
#   tools/agent/camp.sh                 seed 6, all windows
#   SEED=9 tools/agent/camp.sh
#   WINDOWS=boss tools/agent/camp.sh    Ossuary + Admiral windows only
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
# Boss windows (HO-03 remainder): the Ossuary enters at timeline 44 and
# the Pale Admiral at 92.8, but gate holds push both later in run
# seconds, and the Admiral fight runs to the ~300 s clear. These ends
# sample early/mid/late Admiral against the lattice-run-in baseline;
# read each delta against the previous window and check the STAGE
# line for the section reached before calling a phase camp-safe.
ALL="zipper 20
laser-school 34
ossuary-midboss 60
warden-held-breath 76
lattice-run-in 92
admiral-early 150
admiral-mid 220
admiral-late 300"
BOSS="ossuary-midboss 60
admiral-early 150
admiral-mid 220
admiral-late 300"
SPECS="$ALL"
[ "${WINDOWS:-all}" = "boss" ] && SPECS="$BOSS"
echo "$SPECS" | while read -r name secs; do
  for x in 40 180 320; do
    out=$(timeout 300 "$G" --headless --path . -- --bot --seed="$SEED" --secs="$secs" --camp="$x:540" 2>/dev/null)
    line=$(echo "$out" | grep '^HIGH ORBIT CAMP')
    stage=$(echo "$out" | grep '^HIGH ORBIT STAGE')
    echo "$name x=$x ${line:-NO RESULT}"
    [ -n "$stage" ] && echo "$name x=$x $stage"
  done
done
