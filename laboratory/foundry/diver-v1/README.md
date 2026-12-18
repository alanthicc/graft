# Diver v1 | Claude handoff

Patrick locked the small mask and swept wings for this shared fighter. This supersedes the generic faceless rule for this hull only. The mask is cosmetic. The approved seven-layer intake stays local at .graft-local/concepts/Diver/v01. The registered neutral is the assembly reference, not a pixel copy of the separate approval painting.

## Play on Windows

From the lab repo root, with a Godot source clone containing dab7d2a56dfd83932394e46f981231e094999437 at .graft-local/high-orbit, use the Foundry Python environment. The builder refreshes its disposable .graft-local/diver-v1/godot and optional audit copies. Do not author in them.

    .graft-local/venv/Scripts/python.exe laboratory/foundry/diver.py --audit
    $godot='D:\GRAFT-tools\4.8\Godot_v4.8-stable_win64_console.exe'
    & $godot --headless --path .graft-local/diver-v1/godot --import
    & $godot --path .graft-local/diver-v1/godot -- --seed=6

F6 cycles Modern, Reference, Classic and Neo Arcade. F7 toggles actual hit circles and projectile origin. Arrow keys or WASD move. Shift focuses. Tap or hold X to release. Use --autoplay for observation. The preview starts in Modern. Optional --diver=0 through 3 selects Reference, Classic, Neo or Modern. Add --boxes for diagnostics.

To regenerate textures from the private master instead of copying the checked-in PNGs, add --source to the Python command. Requires ImageMagick 7 and the pinned local SHA256SUMS. The source registration is 984 x 1032 at 12 px/unit. Both blades fold around their original independent hinges. Root covers, hull, mask and lens remain locked. Vertical foreshortening prevents clipping. The lens is baked into this candidate. No additional gameplay indicator or new hit state.

## Integration boundary

Claude owns the shared runtime. Review the three PNGs and Diver.rig.json. In the real build import as lossless textures without mipmaps, nearest filtering. Use Godot resources for exports. The preview's local Image loader only targets the desktop source tree. No export or deployment is included.

1. Select only diver(), loop_chain() and sweep_line() spawns. Do not globally replace bio_ff_k. Other flier callers, snake, cross, Pod and Hunter stay unchanged. The temporary metadata and guarded source hooks in ../diver.py illustrate the exact call sites at dab7d2a.
2. Use the existing signed bk plus three for the column. The one-row atlases run left through neutral column 3 to right. Loop and Sweep already limit bank to two. Use 41 x 43 source cells in Classic at 2x, 82 x 86 in Neo and Modern at 1x. Round destination top-left at center minus (41,43). Use the game's mode selector on promotion.
3. Keep ff_muzzle at (41,77) or center plus (0,34). Keep body (0,12,15) and wings (-22,-8,8), (22,-8,8) as center-relative circles. The swept tips are decorative. Do not extend collisions to the tips. No gameplay RNG, new timing, movement, firing or hit logic.
4. The blade tips overlap visually in tight V formations. Verify silhouette and mask at flight speed. Inspect red darts over the bronze areas and pale seeds near the tips. Human acceptance remains open.

## Verification

    & $godot --headless --path .graft-local/diver-v1/godot -- --test
    foreach ($s in 6,9) { & $godot --headless --path .graft-local/diver-v1/godot -- --bot "--seed=$s" --secs=60 }
    & $godot --headless --path .graft-local/diver-v1/audit --import
    foreach ($m in 0,3,1,2) { & $godot --path .graft-local/diver-v1/audit --disable-vsync --quit-after 790 -- --seed=6 "--diver=$m" }

Windows Godot 4.8 stable, RTX 3080 Ti, OpenGL Compatibility. Original and preview passed 15 fixtures. Both 60 s summaries matched exactly except timing. Seeds 6 and 9 scored 73506 and 66041 with 1 and 2 deaths, peak 136 and 135 bullets. Simulation microseconds per tick went from 253.3 to 244.5 and 221.4 to 222.5 respectively.

The separate audit replays two 120 Hz ticks per frame for 720 frames. It checks all tagged hit circles and the muzzle, and hashes player position, score, stats, lives, chain, RNG, timeline, pan, foe geometry/HP/bank and bullet position/velocity/red flags after each tick. All four runs included all three formations and returned 5fb138e480b9971cd5abf5520a3fcece71ea33f427048ee1608b4ee3bca3b07c. This compares the preview modes, including its Reference mode. The separate unmodified baseline comparison uses summaries.

| Mode | Warm frame median / p95 ms | Draw submission median / p95 ms |
|---|---|---|
| Reference | 1.887 / 4.426 | 0.239 / 0.460 |
| Classic | 1.849 / 4.382 | 0.229 / 0.445 |
| Neo Arcade | 1.898 / 4.402 | 0.232 / 0.446 |
| Modern | 1.849 / 4.589 | 0.228 / 0.490 |

Single uncapped audit pass after 60 warm-up frames, including state hashing. The timer resets after screenshot saves to exclude capture I/O. These are instrumented frame intervals and CPU submission costs, not GPU timing, input latency or a guarantee on other hardware.
