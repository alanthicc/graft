# Gunship v02 | enlarged production art and validation

Patrick approved the v02 design, small visual emitter/rig adjustments and shipment after testing. He later confirmed a size increase with the source aspect retained. The source art is uniformly enlarged 1.25× into a 144×200 padded drawing frame (legacy 114×160). The original 19-layer registered assembly remains immutable. The final anchor correction brings the two bearing pivots, core and every turret muzzle onto the existing gameplay positions. Visual padding is 15 game units left/right and 20 top/bottom; the gameplay frame and center remain 114×160 and (57,80).

## Play and regenerate

```powershell
.graft-local/venv/Scripts/python.exe laboratory/foundry/gunship.py --audit
$g = 'D:\GRAFT-tools\4.8\Godot_v4.8-stable_win64_console.exe'
$p = '.graft-local/gunship-v02-large/godot'
& $g --headless --path $p --import
& $g --path $p -- --seed=6
```

The cumulative preview carries production Diver and Kagura from the pinned Godot snapshot, plus the Pod v04, Spear v06, Lancer v01 and Gunship v02 lab presentations. F6 selects Reference, Classic, Neo Arcade or Modern for the lab-art families; F7 shows the live Gunship hull, turret circles, and the actual firing origins. Add `--autoplay` to watch. Gunship enters around nominal stage time 33.4 s. The separate larger Kagura art preview retains the older fight for diagnosis only. Run `gunship.py --generate` to reproduce the assets from the approved private archive; no shared runtime files are edited.

## Claude integration

All sheets use 144×200 cells at one pixel per game unit. Origin is the rounded live foe center minus (72,100). The Modern sheet group is the fresh Foundry color input. Apply Patrick's current production recolor exactly once to new copies and regenerate the production visual looks using the existing versioned tools. Do not apply that pass repeatedly to these same frames. `core.png` is a separate alpha modulation mask and should not be recolored. Use nearest filtering and lossless imported textures without mipmaps.

| File | Layout | Purpose |
|---|---|---|
| rear.png | 1×1 | Revealed hull, socket underpaint and attached engine fittings |
| armor.png | 8×1 | Intact through seven peeled groups; fixed bearings, hardware and red-dart fittings |
| cloth_left.png, cloth_right.png | 7×1 each | Bending from -3 to +3; registered roots remain in place |
| turrets.png | 7×4 | Left closed, left open, right closed, right open; columns `k=0..6` |
| falls.png | 8×1 | Individual armor group textures, registered on the same padded frame |
| core.png | 1×1 | Fixed amber core modulation |

- Preserve existing `MG` data, `Foe` part geometry, `f.d.tur`, `f.d.fan`, `f.d.dart`, `f.d.thr`, and `f.d.falls`. The hit circles remain (0,-18,r40), (0,22,r30), (0,54,r15); the turret parts retain radius 11 centered 10 units below their legacy draw pivots. Art can extend beyond the legacy collision geometry, especially at the outside of the enlarged shoulder silhouette.
- The body uses a boundary-constrained inverse mesh after uniform 1.25× enlargement, with both bearing centers and the core fixed to their exact legacy anchors. Turret fittings are pose-specific two-point transforms from the original pivot and muzzle to the actual `MG.muz.s/o` endpoint. The open sleeve broadens at the lower barrel while preserving its centerline. All 28 poses cover both pivot and muzzle after resampling. Art-derived small muzzle fittings are attached at both original engine points and red dart points; the actual three iris points use procedural dark apertures and amber charge cues.
- Use the live 4.2 s pattern phase, `mg_port`, `mg_charge`, and turret `st`, `k`, `ch` as in `../gunship.gd`. The turret muzzle uses the current live state/column; the firing calls remain the existing open-state muzzle table. The iris fan uses original points plus y=3. The face pair stays (51,150)/(63,150), engine points stay (32.4,13)/(80.8,12), and core remains (57.2,76.3) in the legacy frame. Cloth uses seven precomputed deformation frames selected by live thrust and age; both roots are fixed, rigid hardware is separate.
- Keep all 49 legacy platelets and RNG/fall calls. Draw the eight artwork groups as progressive damage bands only: 7/13/19/25/31/37/43 removed legacy platelets release the first through seventh art groups. The last goes with the hull. Match coarse falling art to the existing fall event at index `threshold-1`, without modifying its motion or RNG. Skip a turret's sprite immediately when the real turret part dies or leaves. The revealed bearing/underpaint is already included.

`gunship.gd` is an isolated presentation hook. The normal preview does not change an attack, hit area, simulation clock, or RNG call. The audit-only builder wraps three original Gunship `fire` call sites to confirm the actual returned shot origin and color. Reference mode retains the original Godot draw closure.

## Test recipe

```powershell
& $g --headless --path $p -- --test
foreach ($s in 6,9) { & $g --headless --path $p -- --bot "--seed=$s" --secs=330 }
$a = '.graft-local/gunship-v02-large/audit'
& $g --headless --path $a --import
foreach ($s in 6,9) { foreach ($m in 0,1,2,3) { & $g --path $a --disable-vsync -- --seed=$s "--diver=$m" --shot=muted.png } }
```

The 56 s rendered audit runs two fixed simulation ticks per rendered frame, compares hashes across presentations, checks real body/part geometry, tracks turret state and damage, and verifies the actual emitted shot origins and colors for all three attacks. The source generator independently verifies all 28 ZIP/folder hashes, exact 19-layer neutral assembly, positive sampled inverse mesh Jacobian, all 28 muzzle/pivot fits, all 14 cloth-root frames, core mask and all actual engine/face/iris coverage through all eight damage bands. Full 330 s runs check gameplay against the exact pinned Windows baseline 3d699349. The remote production branch is newer than the locally accessible Git objects; the production `gcheck` still needs to run after Claude integrates the package.

## Results

All 15 fixtures passed. The final enlarged sheet set regenerated byte-identically, and all source/anchor checks passed. The latest production `godot/data/gunship.json` inspected through GitHub has the same blob SHA `6f47b65f0946eb0298351cf686521a4d3b2ec4a0` as the pinned Windows copy, including its 49 platelets and both seven-entry muzzle tables.

Both rendered seeds matched within each of the four views over 6720 simulation ticks. Each exercised 17 turret state/side/angle combinations, all eight damage bands, 12 actual turret rice shots and 18 iris seeds. Seed 6 emitted four red face darts, seed 9 two. All real shot-origin and color assertions passed. The supplied full set of 28 turret pose cells passed the independent source/registration checks; turret destruction and remaining-bearing appearance were inspected in the assembled art damage combinations, as neither bot killed an individual turret during the rendered capture windows.

| Seed | Reference median/p95 frame ms | Classic | Neo | Modern |
|---|---:|---:|---:|---:|
| 6 | 6.82 / 9.64 | 7.11 / 9.71 | 7.06 / 9.13 | 7.22 / 9.76 |
| 9 | 7.17 / 9.29 | 7.02 / 9.45 | 7.08 / 9.36 | 7.15 / 9.60 |

Muted RTX 3080 Ti Godot Compatibility, uncapped, full-frame intervals including audit. Both 330 s summaries matched the original pinned baseline aside from CPU timing: clear 301.2/253.1 s, scores 611747/661842, deaths 15/9, peak bullets 247/243, medals 219/199, 54/54 events. No gameplay errors. Startup sandbox user-log/certificate access errors also occur in Reference. Windows game-size frames show attached upper exhausts, the re-registered turret fits and damage layers. Existing dense Spear/Diver overlap and medal stacks can cover the face/iris cue; spacing and human flight remain production review items.
