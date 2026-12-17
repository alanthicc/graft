#!/usr/bin/env bash
set -euo pipefail
ROOT="${GRAFT_TOOLS:-$HOME/.cache/graft-tools}"
VERSION=4.5.1
mkdir -p "$ROOT"
command -v curl >/dev/null
command -v unzip >/dev/null
if [[ ! -x "$ROOT/godot" ]]; then
  curl --fail --location --retry 3 "https://github.com/godotengine/godot-builds/releases/download/$VERSION-stable/Godot_v$VERSION-stable_linux.x86_64.zip" -o "$ROOT/godot.zip"
  unzip -o "$ROOT/godot.zip" -d "$ROOT"
  mv "$ROOT/Godot_v$VERSION-stable_linux.x86_64" "$ROOT/godot"
  chmod +x "$ROOT/godot"
fi
"$ROOT/godot" --version
if [[ "${INSTALL_TEMPLATES:-1}" == 1 ]]; then
  DEST="${XDG_DATA_HOME:-$HOME/.local/share}/godot/export_templates/$VERSION.stable"
  if [[ ! -f "$DEST/web_release.zip" ]]; then
    curl --fail --location --retry 3 "https://github.com/godotengine/godot-builds/releases/download/$VERSION-stable/Godot_v$VERSION-stable_export_templates.tpz" -o "$ROOT/templates.zip"
    unzip -o "$ROOT/templates.zip" -d "$ROOT/template-stage"
    mkdir -p "$DEST"
    cp -a "$ROOT/template-stage/templates/." "$DEST/"
  fi
fi
for tool in python3 ffmpeg blender chromium; do
  command -v "$tool" || echo "Optional tool missing: $tool"
done
