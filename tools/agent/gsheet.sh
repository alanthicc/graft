#!/usr/bin/env bash
# One picture for a visual check (Dec 21, #16): render several game times on one seed in ONE fast-forwarded run
# (the --frames mode in game.gd) and tile them into a single labelled sheet, so a reviewer opens one image
# instead of six. Touches no shared runtime; it only drives existing flags.
#   tools/agent/gsheet.sh 20,45,62,90                 times in seconds, seed 6, out /tmp/gsheet.png
#   tools/agent/gsheet.sh 40:100:10                   from:to:every
#   SEED=9 GUN=2 OUT=/tmp/s9.png COLS=3 SCALE=0.25 tools/agent/gsheet.sh 62,187
#   GODOT=/path/to/godot tools/agent/gsheet.sh ...    (same lookup as gcheck.sh)
# Needs xvfb-run (Linux) and python3 with Pillow. Prints two lines: the run and the sheet path/size.
set -u
[ $# -lt 1 ] && { sed -n 2,9p "$0"; exit 1; }
TIMES="$1"
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/../../godot"
G="${GODOT:-}"
for c in /root/godot/Godot_v4.8-stable_linux.x86_64 godot godot4; do
  [ -n "$G" ] && break
  command -v "$c" >/dev/null 2>&1 && G="$c"
done
[ -z "$G" ] && { echo "FAIL no Godot found: set GODOT=/path/to/godot (4.8)"; exit 1; }
SEED="${SEED:-6}"; OUT="${OUT:-/tmp/gsheet.png}"; COLS="${COLS:-4}"; SCALE="${SCALE:-0.33}"
DIR=$(mktemp -d /tmp/gsheet.XXXXXX)
args=(--seed="$SEED" --frames="$TIMES" --framedir="$DIR")
[ -n "${GUN:-}" ] && args+=(--gun="$GUN")
run=(timeout "${TIMEOUT:-900}" "$G" --path . --rendering-driver opengl3 -- "${args[@]}")
command -v xvfb-run >/dev/null 2>&1 && run=(xvfb-run -a -s "-screen 0 720x1280x24" "${run[@]}")
start=$(date +%s)
"${run[@]}" >"$DIR/run.log" 2>&1
n=$(ls "$DIR"/f_*.png 2>/dev/null | wc -l)
echo "run: seed $SEED, $n frame(s) in $(( $(date +%s) - start )) s · $(git log -1 --format=%h 2>/dev/null)"
[ "$n" = 0 ] && { echo "FAIL no frames; see $DIR/run.log"; exit 1; }
python3 -I "$HERE/gsheet_tile.py" "$DIR" "$OUT" "$COLS" "$SCALE" "seed $SEED $(git log -1 --format=%h 2>/dev/null)"
