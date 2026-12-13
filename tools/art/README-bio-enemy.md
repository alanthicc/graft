# Bio enemy recipe (from the Dec 13 modular gunship)

Pat, Dec 13: "if we're going to experiment with an enemy we may as well get it all right and dial in the process".
The bio gunship (src/game/11a6-bio-gunship.js) is the worked example. Every step below names its file.

## 1 Pictures from Gemini (Pat runs them)
1. **Parts sheet**, words only, style paragraph inside the prompt: the whole hull top-down, nose down, plus each
   moving part drawn apart on the same plain background (turret pod shut, turret pod open). Square sheet.
   Source kept as art/gen/bioarmour/bio_modgunship_gemini_v1.png.
2. **Flesh layer**, with the parts sheet attached: the same hull with every shell plate gone, showing wine muscle,
   orbs and veins underneath, same pose and size. Kept as bio_modgunship_flesh_gemini_v1.png.
   Copying is wanted here, so attaching the picture is right (for a new design, words only).

## 2 Cut (tools/art/fx/bio_modgunship/, run in a folder holding src.png and flesh_src.png)
1. `cut.py [hull_width] [pod_scale]`: keys the background, splits hull and pods, shrinks to art size by the hull
   width (112-114 art px for a heavy), writes hull.png, pod_shut.png, pod_open.png, layout.json (sockets, muzzles).
2. `flesh.py`: fits the flesh picture under the hull, cuts it in the hull's frame, finds the shell plates (pale
   regions between seams) into plates.npy / plates.json.
3. `ablate.py`: preview frames of the plates peeling, for the pictures page.
Copy the results into art/gen/bioarmour/<enemy>/ (the export reads them from there).

## 3 Game layers (tools/art/fx/bio_gunship.py; also runs inside bio_export.py)
- Pixel amber dimmed to a dark groove: the game draws the light (step 4), so it can pulse, charge and fade.
- `bio_mg` whole hull, `bio_mg_F` flesh, `bio_mg_B` hull minus plates, `bio_mg_p0..` one sprite per plate
  (lowest first, a little shuffled), `bio_mg_L` light mask (veins and port rings only).
- Cloth tails cut off the hull and redrawn as 4 flutter frames `bio_mg_c0..3` (sideways wave growing to the tip).
- Turrets: 7 turn frames -30..+30 made at art size (never free rotation), shut and open, each with a glow frame.
- Writes src/game/11a5b-bio-gunship-data.js: plate centres, glow points along the veins, sockets, muzzle per
  frame, ports, core, engines.
Run alone: `python3 tools/art/fx/bio_gunship.py`. Or `python3 tools/art/fx/bio_export.py` (rebuilds all bio_).

## 4 Game code pattern (src/game/11a6-bio-gunship.js)
- Body: whole sprite until a plate is off, then flesh + plate-less hull + the plates left. Plates peel with hp
  and fall as pieces.
- Drawn light, not pixel amber: `sprGlow(mask)` faintly plus `glowDot` along the vein points, core halo, charge
  dots running to whatever fires next. Brightness follows the firing cycle.
- Engine wash: glow dots trailing from each engine, length from a thrust value (long braking in, short holding).
- Moving parts are `part:true` enemies owned by the body (own hp, score, boxes; drawn by the parent). A turret
  aims with eased turn frames, opens, charges at its muzzle, fires, and falls off when killed.
- One pattern at a time in a fixed cycle (turrets, then ports, then darts), so the shots read as designed.
- Bullet rules hold: pink = graftable, red darts = not, enemy bullets brightest. No screen shake from it.

## 5 Checks before Pat sees it
1. Frames of the enemy alone (`/tmp/harness/pan.sh` with a one-entry TIMELINE) and in its wave.
2. Bot runs on Stage 2 bio, three seeds, 0 deaths; Stage 1 sanity run.
3. Pictures to Pat, then the test batch, then his verdict.
