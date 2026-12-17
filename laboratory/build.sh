#!/usr/bin/env bash
set -euo pipefail
PROJECT="$(realpath "${1:?Provide project directory}")"
GODOT="${GRAFT_TOOLS:-$HOME/.cache/graft-tools}/godot"
test -f "$PROJECT/project.godot"
test -f "$PROJECT/export_presets.cfg"
OUT="$(pwd)/lab-build"
mkdir -p "$OUT/web" "$OUT/windows"
"$GODOT" --headless --path "$PROJECT" --editor --import
"$GODOT" --headless --path "$PROJECT" --export-release Web "$OUT/web/index.html"
"$GODOT" --headless --path "$PROJECT" --export-release "Windows Desktop" "$OUT/windows/Reliquary.exe"
test -s "$OUT/web/index.html"
test -s "$OUT/windows/Reliquary.exe"
