#!/usr/bin/env bash
# The itch.io preview: exports the "Itch Preview" preset (browser, High Orbit only) and packs it with index.html at the top.
#   GODOT=/path/to/godot bash tools/agent/itch.sh    ->  dist/itch/Graft-itch-preview.zip
# Needs web_nothreads_release.zip from the Godot 4.8 export templates. itch.io takes at most 1,000 files, 200 MB a file, 500 MB in all.
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=dist/itch
rm -rf "$OUT/web" "$OUT/Graft-itch-preview.zip"
mkdir -p "$OUT/web"
"${GODOT:-godot}" --headless --path godot --export-release "Itch Preview" "../$OUT/web/index.html" > "$OUT/export.log" 2>&1
test -s "$OUT/web/index.pck"
# the loading screen: Graft's own logo on black, not the engine's
python3 - "$OUT/web" <<'PY'
import sys
from PIL import Image
web = sys.argv[1]
mark = Image.open('godot/art/ui/front/mark_graft.webp').convert('RGBA')
mark = mark.resize((640, round(640 * mark.height / mark.width)), Image.LANCZOS)
page = Image.new('RGBA', (1280, 720), (7, 6, 11, 255))
page.alpha_composite(mark, (320, (720 - mark.height) // 2))
page.convert('RGB').save(web + '/index.png')
html = open(web + '/index.html').read()
html = html.replace('<title>High Orbit</title>', '<title>Graft</title>')
open(web + '/index.html', 'w').write(html)
PY
(cd "$OUT/web" && zip -q -6 -r ../Graft-itch-preview.zip .)
ls -la "$OUT/Graft-itch-preview.zip"
