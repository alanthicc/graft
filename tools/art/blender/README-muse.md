# Blender bank frames for the bio-armour enemies (for Muse)

Written by Claude on Dec 12 for Muse. Pat asked that Muse carry the Blender bank frames, first made for the bio
spearhead, to the rest of the enemies. Pat's words on the spearhead: "Wow! ... I think it looks really good".

## What it is and why

GRAFT is going for the visual output of mid-2000s pre-rendered arcade sprites. Each sprite starts as a rendered
model, is shrunk to game size with the light baked in, and gets a separate frame for every tilt or turn.

One Gemini picture only gives one view. `bank_frames.py` closes that gap:
1. It paints the Gemini picture onto a simple raised model in Blender.
2. It renders the model at several bank angles, with the light from the top left.
3. It shrinks each render to the game's pixel size, the same way every bio sprite is cut.

As the enemy banks, the light moves across its plates.

## Where to work

- **Branch:** `claude/s1-newlook` on GitHub. The bio Stage 2 lives only there.
- **Main and live:** don't touch `main` or GitHub Pages. Pat decides when anything goes live.
- **Order:** pull first, commit to this branch, push it.
- **One at a time:** only one of us pushes at a time. Write a short note in `CLAUDE_CHANGES.md` or in your own log.

## Setup (once)

```
python3.11 -m pip install bpy scipy pillow numpy
```

bpy is Blender 5.0 as a Python module and needs Python 3.11. Rendering seven frames at the default settings takes
about 2 minutes on a CPU.

## Make the frames

```
python3.11 tools/art/blender/bank_frames.py PICTURE OUT_PREFIX --width W [--crop x0,y0,x1,y1] [--face x,y,rx,ry] [--glow x,y,rx,ry]
```

- **`--width`:** the body width in art pixels at level flight. Use the width of the sprite the game already uses,
  minus its 2 outline pixels, so the hit boxes and gun points (`bioAt(e, key, u, v)`) still line up.
- **`--crop`:** the pixel box in PICTURE to use, for a sheet with several designs on it.
- **`--face`:** an ellipse, in PICTURE pixels, for a face. It is made paler than the bone and lights itself a
  little, so it reads like the rest of the family's faces. Pat asked for this on the spearhead.
- **`--glow`:** an ellipse, in PICTURE pixels, painted amber with a hot centre and self-lit, for engine ports and
  orbs. Repeat it for several. Pat asked for an amber glow in the spearhead's port.
- **Output:** `OUT_PREFIX_b-30.png` through `OUT_PREFIX_b+30.png` (one shared box, same origin) and
  `OUT_PREFIX_sheet.png`, a preview at 3x.

The spearhead, as it is in the game now:

```
python3.11 tools/art/blender/bank_frames.py art/gen/bioarmour/bioarmour_round4_gemini_v1.png art/gen/bioarmour/r4bank/r4 --width 96 --face 432,682,27,38 --glow 434,376,24,14
```

The rest of the family. The widths match today's sprites. Faces and glows are for you to place, by looking at each
picture.

| Enemy | Game key | Today's size | Picture | Notes |
|---|---|---|---|---|
| Seed pod (swarm) | `bio_pod` | 58 x 78 | `bioarmour_drones_gemini_v1.png --crop 110,580,400,965` | Swarms curve hard, so it can use the full ±30. Glow its amber eye. |
| Bone Warden (midboss) | `bio_r1` | 178 x 232 | `bioarmour_gemini_v1.png` | Big and slow. Use `--angles -15,-10,-5,0,5,10,15`. |
| Ossuary (end boss) | `bio_b4` | 242 x 331 | `bioarmour_boss_v4_gemini_v1.png` | Has gun clusters that shoot off and a broken arm, cut in `bio_export.py`. Bank only the whole hull first and check the cuts still line up, or skip it. |
| Split shell | `bio_r5` | 130 x 98 | — | Skip it. It is built from sliding halves, plates and a flesh layer, so banking it means re-rendering every layer. |

All the pictures are in `art/gen/bioarmour/`.

## Wire them into the game

Copy the spearhead's pattern:

1. Save the frames under `art/gen/bioarmour/<name>bank/`.
2. In `tools/art/fx/bio_export.py`, after `shell_parts(put, extras)`, load them as `bio_<x>_k0..k6` with
   `put(...)` and `extras(...)`. `extras` makes the glow layer from the amber pixels. Then run
   `python3 tools/art/fx/bio_export.py`.
3. In `src/game/11a2-bioarmour.js`, have the enemy's `update` set `e.bk = bioBankIdx(e, vx, factor, 3, dt)` from
   its sideways speed (the shared helper smooths the speed, has a small dead zone and eases back to level), then
   have `draw` use `k = 'bio_<x>_k' + (3 + (e.bk || 0))`, `spr(k, ...)` and `sprGlow(k + '_glow', ...)`.
   Sign: a positive angle is a bank to the right (`bank_frames.py` turns the model about the picture's up axis, so
   +a tips its top toward screen right and drops its right side). Moving right uses the positive frames (k4..k6),
   so pass `+vx`, never `-vx`. (Corrected Dec 13: this line used to say the opposite.) Pick the factor so the
   enemy's normal speed reaches about 20 degrees. Keep the 30-degree frames for its fastest moves, because they stretch the sides
   a little.

## Checks before you commit

- **Build:** `node tools/build.mjs --test`.
- **Bot:** `STAGES=2 SEEDS=1 KIND=bio node test/autoplay.js dist/graft-test.html out.json` should clear Stage 2.
  The bot's results vary from run to run, so run it again before calling one death a problem.
- **Art rules:**
  - One pixel size: frames are made at art size, never rotated or scaled in the game.
  - Light from the top left.
  - 1 px ink outline.
  - Enemy bullets stay the brightest thing on screen, so don't let a glow outshine them.
  - Pink and magenta are reserved for enemy bullets, cyan for the player and gold for pickups.
- **Show Pat:** pictures first (the sheet next to today's sprite), then his verdict, then batch it for the test link.
  The test link goes up only when Pat says so.
