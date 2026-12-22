#!/usr/bin/env bash
# Films an enemy's death in the real game: how a new enemy's explosion gets looked at before it goes in (docs/explosions.md).
#   tools/agent/death_film.sh bio_lc_k            its first death: a strip of stills and a clip (real speed twice, then slow)
#   tools/agent/death_film.sh bio_b4 1 4.4        the 1st death, 4.4 seconds of it (a boss)
#   tools/agent/death_film.sh list                every enemy that dies in the level, and when
# OUT=/some/dir  SEED=6  GODOT=/path/to/godot. Needs xvfb-run, ffmpeg, python3 with Pillow.
set -u
cd "$(dirname "$0")/../.."
G="${GODOT:-/root/godot/Godot_v4.8-stable_linux.x86_64}"; [ -x "$G" ] || G=$(command -v godot4 || command -v godot) || { echo "FAIL set GODOT=/path/to/godot"; exit 1; }
KEY="${1:-list}"; N="${2:-1}"; LEN="${3:-1.4}"; OUT="${OUT:-/tmp/death}"; SEED="${SEED:-6}"; mkdir -p "$OUT"
LOG="$OUT/kills-$SEED.txt"
ARGS=(--autoplay --seed="$SEED" --pilot=0.8 --killlog)
play() { xvfb-run -a -s "-screen 0 720x1280x24" timeout 600 "$G" --path godot --rendering-driver opengl3 -- "${ARGS[@]}" "$@"; }
# the times are kept for the next call: delete the file after a change to the fight
[ -s "$LOG" ] || play --frames=330 --framedir="$OUT" 2>&1 | grep '^KILL' > "$LOG"
if [ "$KEY" = list ]; then awk '{n[$2]++; if(!($2 in t)) t[$2]=$3} END{for(k in n) print k, n[k]" deaths, first at "t[k]}' "$LOG" | sort; exit 0; fi
T=$(awk -v k="$KEY" '$2==k{print $3}' "$LOG" | sed -n "${N}p")
[ -z "$T" ] && { echo "FAIL $KEY does not die in this run (try: list)"; exit 1; }
D="$OUT/$KEY"; rm -rf "$D"; mkdir -p "$D"
play --framems --framedir="$D" --frames="$(python3 -c "print('%.3f:%.3f:0.0167'%(max(0,$T-.2),$T+$LEN))")" > "$D.log" 2>&1
python3 - "$D" "$OUT/$KEY" <<'P'
import sys,os,shutil,subprocess
from PIL import Image
d,o=sys.argv[1:]; L=sorted(f for f in os.listdir(d) if f.endswith('.png')); n=len(L)
if not n: sys.exit('FAIL no frames')
I=lambda f: Image.open(os.path.join(d,f)).convert('RGB')
s=Image.new('RGB',(8*240,2*427))
for i in range(16): s.paste(I(L[i*(n-1)//15]).resize((240,427)),(i%8*240,i//8*427))
s.save(o+'.png'); t=d+'/clip'; os.makedirs(t); k=0
for f in L*2+[f for f in L for _ in range(4)]: I(f).save('%s/%05d.jpg'%(t,k),quality=93); k+=1
subprocess.check_call(['ffmpeg','-y','-loglevel','error','-framerate','60','-i',t+'/%05d.jpg','-c:v','libx264','-crf','17','-pix_fmt','yuv420p',o+'.mp4']); shutil.rmtree(t); print(o+'.png',o+'.mp4')
P
