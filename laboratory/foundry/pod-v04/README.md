# Seed Carrier v04 | Godot review

Source of truth is Patrick's approved Pod v04 folder and ZIP. The lab contains derived textures, source hashes and rig data. Original files remain local. Target is godot/bio 932ac5e5d220bce21a0aecfe2caa8f5234e29dc4, Godot 4.8. Claude owns shared code. The builder only modifies disposable copies in .graft-local/pod-v04 and keeps the prior Diver project separate.

## Play and reproduce

Use a Godot checkout with the pinned commit available at .graft-local/high-orbit. From the lab root:

    .graft-local/venv/Scripts/python.exe laboratory/foundry/pod.py --audit
    $g='D:\GRAFT-tools\4.8\Godot_v4.8-stable_win64_console.exe'
    $p='.graft-local/pod-v04/godot'
    & $g --headless --path $p --import
    & $g --path $p -- --seed=6

F6 cycles Modern, original Reference, Classic and Neo Arcade for both the Diver and Pod families. F7 shows live collision circles in green, the Pod bead in cyan and release center in white. Leave the ordinary controls unchanged. Add --autoplay to watch. The first Pod group begins at 5 seconds. Add --source to the builder to regenerate the three sheets from the private registered v04 source instead of using the supplied PNGs.

## Claude integration notes

- Tag only the foe created by stage.gd pod(). Carry burst_y and vy as read-only presentation inputs. Leave its movement, bank calculation, HP, removal, hit area and fire calls intact. Preserve all other enemies including supplyPod. Keep Diver v1 as its own renderer. See ../pod.py for the exact temporary hooks and ../pod.gd for presentation.
- Use lossless imported Godot textures with nearest filtering and no mipmaps in a shipped build. The lab reads local PNGs directly. Drive the three sheets with the shared cosmetic selector. Draw the entire 90 x 78 padded rectangle at rounded center minus (45,39). Never squeeze it into the 57 x 78 closed footprint. Each atlas is 11 columns by 3 rows, indexed left to right. Classic uses 45 x 39 cells doubled and both others use 90 x 78 cells at 1x.
- Shutters move outward 222 source pixels each (13.875 units). Closed order puts the six-port disk behind both shells. Smoothly interpolate the two registered composites over the final 37.5 percent of travel. At full spread the disk covers both inner fittings. The assembled reference matches within one RGB level and alpha is identical. The open pose matches exactly before downsampling. No procedural tilt is added to the v04 front view. The original bank state continues for Reference.
- The cue uses time to the existing threshold. Begin 0.72 s before crossing, reach full spread 0.16 s before it. The bead stays at (0,-8.5), the target is (0,-4) radius 22, and the amber ignition travels to (0,0) by 0.07 s before release. These timings are proposed visual choices. Never offset the actual ten seeds or aimed red dart. Thresholds can vary by spawn. Destroyed Pods retain normal removal behavior.

## Evidence

    & $g --headless --path $p -- --test
    foreach ($s in 6,9) { & $g --headless --path $p -- --bot "--seed=$s" --secs=60 }
    $a='.graft-local/pod-v04/audit'
    & $g --headless --path $a --import
    foreach ($s in 6,9) { foreach ($m in 0,1,2,3) { & $g --path $a --disable-vsync -- --seed=$s --diver=$m --shot=muted.png } }

The separate audit reuses diver_audit.gd, replaces its screenshot schedule and asserts release coordinates, count, color, collision and first threshold crossing before shot advancement. Its capture flag mutes audio. Screenshots overwrite previous mode captures for the same frame. Check logs for errors and compare AUDIT hashes within each seed.

15/15 fixtures passed. Seeds 6 and 9 matched 60 s unmodified summaries excluding CPU timing. Scores 54757 and 49968, three deaths each, 136 and 137 peak bullets. Both reached the mid-boss. Rendered 12 s replays matched state hashes across Reference and three treatments per seed, 1440 ticks each. Five bursts per run, first at 8.375 s and y=410.625, one step through threshold 410. No release shifts. Death flash can obscure the first burst. Tight waves can overlap extended shutters. Confirm on human flight.

Muted seed 9 warm median / p95 frame intervals in ms on RTX 3080 Ti, Godot Compatibility, uncapped with audit overhead: Reference 2.36 / 4.43, Classic 2.42 / 4.33, Neo 2.39 / 4.73, Modern 2.36 / 4.27. Seed 6 with dummy audio reported MP3 references still live at forced exit in every mode including Reference. Muted captures did not reproduce it. This does not establish an ongoing gameplay leak.
