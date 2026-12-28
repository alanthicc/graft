# Hunter R5.1 | the last plate

Pat approved the registered heart-collar fix and requested Claude integrate it. Please use the **two-file patch** on top of the R5 runtime. This branch is a Foundry art delivery. Claude owns the shared runtime and the Windows test build.

[Watch the seat and break in Focus](Last-Plate.gif) · [Game-size proof under fire](Hunter-Heart-Guard-1x.png) · [Larger proof](Hunter-Heart-Guard.png) · [Lacquer detail](Hunter-Guard-Detail.png) · [Patch](Hunter-Last-Plate.patch)

Read each pair left to right: **bare / one seated plate**. Top: open, then Focus. Bottom: right bank open, left bank in Focus. The center remains exposed. Detail strip: 0, 1, 1 in Focus, 6. These are controlled Godot captures from the integrated Hunter, with a repeatable field of in-game projectiles held in place for comparison. The close-up is a 30 fps visual fixture showing seating and an actual last-plate break in Focus.

## Runtime handoff

Tested against `c2e4c4232de40f09dbc2c6027fd1b4c347bad44d` (stage/ova-rhythm). Check this into a fresh runtime checkout with the playtest base or a compatible descendant. Run from the repo root:

```sh
git fetch origin chatgpt/hunter-r5
git show FETCH_HEAD:laboratory/foundry/hunter-r5-heart-guard/Hunter-Last-Plate.patch > Hunter-Last-Plate.patch
git apply --check Hunter-Last-Plate.patch
git apply Hunter-Last-Plate.patch
```

When fetching only the review files, extract them from the review commit with git archive or git show and apply their patch in the runtime checkout. The handoff branch itself is lab-only. It carries the older Hunter R5 bundle too. Leave all existing gameplay, textures, glow logic and Focus registration in place.

- `godot/scripts/hunter_graft.gd` drives one flag from the existing seat count, clears it on reset and death, and uses the existing debris pass for the two little edges on a last hit. A plate in flight does not light the guard. On manual release the collar lets go cleanly. The shard paths move outwards, away from the heart. No callbacks into the combat simulation.
- `godot/shaders/hunter_graft.gdshader` registers a small graft clasp to the two live lacquer textures. On seating there is one brief traveling glint. It leaves the core uncovered. Normal growth has full control again at six plates. Approved pearl-light removal, remaining lock sweep, graze cue, cast effects, cloth, paired nozzles, heart pulse, indicators, weapons and armor values stay as in the playtest.

## Evidence and reproduction

Use a disposable playtest checkout. Copy heartcheck.gd to godot/ temporarily for the study alone. Godot 4.8, 720 × 1280:

```sh
godot --headless --editor --path godot --import
godot --path godot --resolution 720x1280 --fixed-fps 60 --script res://heartcheck.gd -- --nostory --autoplay --seed=31
```

The harness writes plate-review/ at the project parent and exits nonzero on failure. See [captured results](Last-Plate-Checks.txt). 108 checks passed. Checks include plate flight, first seat, 2 to 1, 1 to 0, reseat, reset and manual cast. For the sampled settled poses, 0/6/36 matched the unguarded renderer, including the fin layer. The first plate changed 345–380 registered pixels around the heart; the four-unit center stayed intact. In the 56-frame transition the mount first read seated at frame 9, on frame 33 it cleared and two lips flew apart, and the fragments were gone by frame 43. Baseline patch application was verified against an isolated index and the resulting files matched the tested sources after line-ending normalization. Please confirm on the current Windows build in dense fire.

