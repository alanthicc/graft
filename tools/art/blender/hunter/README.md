# Hunter ship v3: Blender bank and roll frames (Dec 12)

Pat: banking, sash flutter, a lopsided trinket chain, "bank a little deeper", and the stage-end corkscrew.
These are the working scripts as run (paths point at /home/user/pship and /home/user/p3cut on the build box):

- tails.py, prep.py: split Pat's v3 pictures (open + the two in-betweens + Focus from ../../fx/hunter_v3/anim.py) into
  the body without the sash tails or Gemini's flames, and the tails layer.
- ship_roll.py: Blender (bpy via python3.11) relief model of each pose, light from the top left, Cycles.
  Banks: `TH=0.7 OUT=raw3 python3.11 ship_roll.py -45,-30,-15,15,30,45 0,1,2,3 40 5.5,1.8,2.0`
  Roll (with a darker underside): `BELLY=1 TH=0.7 OUT=roll python3.11 ship_roll.py 15,30,...,180,-15,...,-165 0 40 5.5,1.8,2.0`
- shrink.py: render -> 96x127 art px (Lanczos, light sharpen, magenta fringe out, ink outline).
- rig.py: where the heart, the roll axis, nozzles, tail roots and chain hooks land in every frame (rig.json).
- preview*.py, cork.py: the moving previews on the guide page (the game's own code in 17c-hunter-rig.js follows them).

Outputs live in art/gen/bioarmour/hunter_v3/bank/; ../../fx/hunter_v3/bank_export.py writes them into the game.
