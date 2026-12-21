# Ossuary art intake (Claude, Dec 21): what a new Ossuary package needs to drop in

Fight rules stay as Muse's HO-07 contract (docs/ho07-ossuary-encounter-contract.md). Art only.

## Canvas and anchors (art px, hull origin top left, 242 x 331)
Everything below is read by startOssuaryMid.gd. Keep these points on the same features, or send the new
values with the package and I move the constants.
- Gun clusters (break first): TL 14,143 / BL 10,194 / TR 228,143 / BR 232,194; sockets TL 34,145 / BL 30,194 / TR 208,145 / BR 212,194.
- Cannon arms: AL 42,292 / AR 200,292; sockets AL 50,262 / AR 192,262.
- Faces: 106,168 / 119,166 / 132,168; mouth 120,182.
- Exposed flesh (bio_os_F) sits under the central/lower bared region only; two ablating plates p0 (120,246) then p1 (125,207).

## Layers we ship today (one Modern master each; I make the rest)
| key | size | what |
| --- | --- | --- |
| bio_os_F | 242x331 | flesh under the bared region |
| bio_os_B / bio_osd_B | 242x331 | hull with both plates off, clean / painted-damaged (phase 3) |
| bio_os_p0, p1 / bio_osd_p0, p1 | 242x331 | the two flesh-covering plates, clean / damaged, full canvas |
| bio_os_TL/TR/BL/BR_r0..7 | 44 or 46 square | gun clusters, 8 turn frames at art size (never free rotation) |
| bio_os_AL/AR_r0..7 | 101 square | cannon arms, 8 turn frames |

## Made here from the masters (no new work for the art lane)
Pat's recolor (enemy_recolor.py other), Classic/Neo looks (make_looks.py), normal maps, seam-crack steps
(seam_damage.py, 12), living tissue loop (ossuary_tissue.py, 16), damage glow (bio_os_dmg, dmg_glow).

## Hand-off
Hard alpha except glows, native size (no upscale), one ink outline, light from the bullets only. A folder of
PNGs on a lab branch plus a comparison sheet is enough; I integrate on godot/bio with --oldoss as rollback.
