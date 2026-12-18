# Kagura large, whole-hull presentation

Claude requested the 1.5× Kagura artwork for its new one-off fight in [issue #14](https://github.com/alanthicc/graft/issues/14#issuecomment-7848187141). This package derives from the seven original verified Kagura v3 assets, including the 21-pose 220×233 source atlas. The masters are unchanged. The new runtime frame is 198×150 game units (396×300 screen pixels at native 2×). All three cosmetic treatments retain one art pixel per game unit.

```powershell
.graft-local/venv/Scripts/python.exe laboratory/foundry/kagura_large.py
.graft-local/venv/Scripts/python.exe laboratory/foundry/kagura_large.py --preview
$g = 'D:\GRAFT-tools\4.8\Godot_v4.8-stable_win64_console.exe'
$p = '.graft-local/kagura-large/godot'
& $g --headless --path $p --import
& $g --path $p -- --seed=6
```

## Integration into the new Kagura fight

- Choose the corresponding `classic/`, `neo/` or `modern/` group. Each pose sheet is 1386×450, seven columns by three rows, ordered -30° to +30° by 3°. The new center pivot is (99,75); `Kagura.rig.json` retains the same normalized pose-dependent anchors. All 21 frames and 84 anchor positions are verified in each mode.
- The original accessory measurements scale by 1.5 along with the hull. The cloth images are 204×33, link 27×15, bell 27×42. Cloth segment length 12.75 units and width 16.5; chain segment length 13.5 and width 7.5. The pendant destination rectangle is (-6.75,-1.5,13.5,21) relative to its attached end. Use the same fixed 60 Hz rope solver and texture segmentation. Existing gameplay collision and phase rules belong to Claude’s new fight.
- Draw the atlas cell whole at the rounded foe center minus (99,75). The package omits the prior shell-split presentation data. `kagura_large.py --preview` demonstrates replacing only the isolated older production rig, its pendant dimensions and the split-draw block. No changes to firing logic or gameplay hitboxes are included. The source is ready for Claude's own one-off attack and collision geometry.

The local cumulative preview is pinned to the verified Godot snapshot 3d699349 and carries the existing Lancer, Spear, Pod and Diver packages. Its Kagura attack and hitboxes are still from that snapshot and are only useful as an art motion test. The new fight from Claude’s production branch must be validated independently when it is available to the Windows checkout.

All original source hashes, 21 poses and 84 anchors per treatment passed. Regeneration was byte-identical. The isolated test ran 15/15 fixtures and full 330 s bot runs on seeds 6/9, matching the pinned baseline except CPU timing (301.2/253.1 s clears, 15/9 deaths, scores 611747/661842, 54/54 events). A live Windows capture at 15.5 s showed the new whole hull, scaled cloth and chain animation, and substantial overlap with the early Diver formation at the older timeline placement. Review spacing in Claude's new fight. The startup log/certificate access errors were present on the baseline too; no script errors were logged.
