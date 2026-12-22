# Ossuary restart v01 — native Foundry delivery

Patrick approved the concept and registered reconstruction. `runtime/` supplies source-derived 242×331 hard-alpha art only, without production palette or normal-map passes. The original private master archive SHA-256 is `ee31584d0194da931ab91bc51b98b28d132b04501b736bded7174f9edeced7b0`.

## Integration contract

- `runtime/native/`: existing production asset names, separate P1 clusters, P2 arm overlays, P3 clean/damaged hull and two plates, exposed flesh and light mask. Eight clockwise tumble frames per weapon, 44×44 for the clusters, 130×130 for each arm. Use the actual cell dimensions, center and hull-space tumble anchor from `rig.json`.
- `runtime/parts/`: accessory-free phase hulls, hair, cloth, trinkets and pivot-centered weapon sources. Use the listed accessory layer order before the live weapon overlays. `runtime/poses/` contains five root-pinned sway poses per accessory and seven independent clockwise yaw poses per cluster. Neutral assets reproduce the approved art. These are cosmetic candidates and require runtime timing selection; the attached cannon arms remain at their authored neutral axis for the three-shell spread.
- `runtime/rig.json`: complete approved registration and generated pivot/angle/muzzle metadata. The P1 rotary inserts can rotate through ±45° in 15° steps for scripted curtains and aimed lower darts. The painted openings are front-facing rather than long directional barrels; apparent insert rotation is a mechanical cue. Keep current projectile direction calculations and timing. Derive the rendered muzzle from the rotated registration; keeping the actual firing point fixed versus moving it must be checked against the collision/telegraph contract.
- Claude owns production runtime, palette, one normal/look refresh, seam/tissue handling and `--oldoss` rollback. Muse owns encounter/readability review. No production files are modified here.

### Retargeting required before production

New hull-space coordinates differ materially from the previous encounter. Claude's old point contract is [#17](https://github.com/alanthicc/graft/issues/17#issuecomment-7932023316). Use the explicit values in `rig.json`, preserve existing collision radii, and evaluate attack origins, hit zones, phase transitions, player routes and death/mouth emissions together. This is an encounter geometry change even if attack timing and HP stay fixed.

| Part | New hit center | New neutral muzzle | New socket/pivot |
|---|---|---|---|
| TL | 43.858, 98.363 | 44.249, 91.337 | 43.858, 98.363 |
| TR | 205.974, 98.363 | 206.366, 91.337 | 205.974, 98.363 |
| BL | 43.858, 165.890 | 44.249, 161.987 | 43.858, 165.890 |
| BR | 205.974, 165.890 | 206.366, 161.987 | 205.974, 165.890 |
| AL | 37.201, 261.521 | 19.579, 307.971 | 56.780, 215.853 |
| AR | 212.239, 261.521 | 230.644, 307.971 | 191.877, 215.853 |

Faces L/C/R: (95.547,129.590), (126.091,128.419), (157.417,129.590), mouth (126.091,155.351). Plates p0/p1 anchors (126.091,224.050)/(126.091,183.455). Engine plumes and death shear candidates are in the registration. P3 core radius 26 remains; candidate center is the central face anchor. The latter and moving muzzle policies are specifically for Claude/Muse's in-game review. Preserve P1 four cluster targets, P2 two cannon arms, P3 50%/20% plate removal and encounter timing.

## Tests and reproduction

`python -B laboratory/foundry/ossuary-restart-v01/build.py .graft-local/concepts/Ossuary/restart-v01 OUTPUT_DIR`

Passed 95 archive/folder hashes, eight exact phase reconstructions, three exact accessory reconstructions, 48 tumble cells without clipping, 28 pivoted yaw poses, 30 accessory poses and binary alpha on all 137 delivered textures. `runtime/proof.png` is the native composite sheet. Godot 4.8 Windows/RTX 3080 Ti Compatibility proof exported 23 native frames (8 phase, 7 yaw, 8 tumble) with no script errors, exit 0; startup sandbox log/certificate warnings only. `proof.gd` renders the actual delivered textures from `--assets` and saves to `--output` in a disposable project. This verifies art, registration and rendering only. Simulation, actual shot origins, hit-area and human difficulty remain Claude/Muse's production integration gates.
