#!/usr/bin/env bash
# The Hunter in the light of every place in godot/data/place_light.json, as one picture (about 10 s). docs/place-light.md
#   tools/agent/light_sheet.sh [OUT.png] [--old=OLD.gdshader]     GODOT=/path/to/godot
cd "$(dirname "$0")/../../godot" || exit 1
OUT="${1:-/tmp/light_sheet.png}"; shift
timeout 100 xvfb-run -a -s "-screen 0 720x1280x24" "${GODOT:-godot}" --path . --rendering-driver opengl3 -s res://scripts/light_sheet.gd -- --out="$OUT" "$@" 2>&1 | grep -v "ALSA\|audio\|cpu-note" | grep "^rows\|^storm\|FAULT\|ERROR"
