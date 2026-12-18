# Spear v06 | Godot review and production handoff

Patrick approved v06 for production. The source masters remain private. The three derived atlases and rig are here. The older v05 reconstruction is superseded. Target Godot 4.8, `godot/bio` at 3d6993495a369958b7d55e3a92ef49bd4131d696. Run from the lab root.

```powershell
.graft-local/venv/Scripts/python.exe laboratory/foundry/spear.py --audit
$g = 'D:\GRAFT-tools\4.8\Godot_v4.8-stable_win64_console.exe'
$p = '.graft-local/spear-v06/godot'
& $g --headless --path $p --import
& $g --path $p -- --seed=6
```

F6 cycles Reference, Classic, Neo Arcade and Modern for Spear and Pod. F7 toggles collision and firing diagnostics. Diver v1 is the integrated Modern production art in every mode of this cumulative preview; Kagura is the current production rig. Add `--autoplay` to watch. Spear first enters around 8 seconds of stage time. The original title, pause, fullscreen and controller bindings remain available. The pre-existing Pod Classic diagnostic retains its earlier doubled art-pixel treatment in this lab preview. Spear Classic uses the same 98×168 grid as Neo and Modern. To reproduce the derived Spear sheets from the approved local ZIP, run `spear.py --generate`.

## Claude integration

- Cut `modern.png` into seven lossless 98×168 frames at x=`98*i`, y=0, `i=0..6`, replacing `bio_r4_k0..6` in the Godot art manifest/asset path. The current `stage.gd spear()` is the only caller of `bio_r4_k`; no shared script or gameplay edit is required for the Modern atlas. Keep the same manifest dimensions, `bk+3` indexing and integer draw positions. Use nearest filtering without mipmaps.
- The fixed three ports are (48,166), (10,122), (89,122) in the game's top-left coordinate convention. Relative to foe center those are (-1,82), (-39,38), (40,38). Three collision circles remain (0,-12,r30), (0,-56,r16), (0,30,r18). Preserve sway, hold, peel, aiming, five-pink-seed fan and paired red-dart volley. The rig records the artwork pivot, exact source registration and all source/ZIP checksums.
- The eight registered layers reconstruct the approved neutral pose within one channel level. Hull/upper armor bank through an asymmetric horizontal projection tapered to zero before the gun mount region. Near-side vanes compress around their registered roots. Armor below the mounts, guns and supports remain fixed. The original ordered occlusion is used in every pose so the guns remain behind the armor. No runtime rotation or continuous transform.
- Modern retains illustrated shading except the existing Foundry reserved-color filter. Neo and Classic use the existing permitted palette ramps at one game pixel per art pixel. The source artwork's painted lamp and gun illumination are subject to that same color treatment. There is no added flash or recoil animation. All firing behavior is read from the actual game, and the existing muzzle positions are independent of draw mode.

## Validation

```powershell
& $g --headless --path $p -- --test
foreach ($s in 6,9) { & $g --headless --path $p -- --bot "--seed=$s" --secs=330 }
$a = '.graft-local/spear-v06/audit'
& $g --headless --path $a --import
foreach ($s in 6,9) { foreach ($m in 0,1,2,3) { & $g --path $a --disable-vsync -- --seed=$s "--diver=$m" --shot=muted.png } }
```

The audit uses two fixed simulation ticks per rendered frame for 24 seconds, checks the collision circles and all three world-space muzzle coordinates for live Spear foes, hashes state and captures pair/row formation frames with and without diagnostics. The full-stage bots compare score, deaths, medal pickup, event counts, bullets and clear times against the unmodified pinned snapshot. Runtime performance is a diagnostic on the target Windows PC; human flight remains the readability and feel gate.

Source and ZIP verification passed all 14 hashes. All seven bank poses retain the three muzzle positions, opaque vane roots, uncropped canvas and single-pixel grid. Regeneration of the three sheets and rig produced byte-identical files. Godot fixtures passed. Both seeds exercised all seven bank states and reached three simultaneous Spears. Within each seed all four presentations produced the same simulation hash at 2880 ticks.

| Seed | Reference, median / p95 frame ms | Classic | Neo | Modern |
|---|---:|---:|---:|---:|
| 6 | 7.35 / 9.64 | 7.26 / 10.25 | 7.05 / 9.10 | 7.11 / 9.48 |
| 9 | 7.24 / 9.87 | 7.45 / 10.26 | 7.35 / 9.87 | 7.38 / 10.25 |

Measurements are muted, uncapped Godot Compatibility on the RTX 3080 Ti with the audit overhead and full-frame start-to-start intervals. Visual inspection of the first pair and following row showed gun tips aligned to the white markers, bank-dependent upper silhouettes and bullets readable against the combined formations. The Spears still intentionally overlap other families at existing spawn placements, which needs Muse's game-size review and Patrick's flight.

Full 330 s bot runs on seeds 6 and 9 both matched the pinned-reference summaries aside from CPU timing. Clear 301.2/253.1 s, deaths 15/9, scores 611747/661842, peak bullets 247/243, medals 219/199 and 54/54 events each. All 15 fixtures passed. Sandbox startup reported user-log write and root-certificate-store access errors in both previews and baseline, with no gameplay script errors.
