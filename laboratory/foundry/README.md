# Kagura Windows lab

Use PowerShell from the repository root on lab/reproducible-toolkit. Prerequisites are Git, Node, the Windows Python launcher with Python 3.14 x64, curl and Edge for the browser check. The first command installs portable Godot and templates in a dedicated directory on D and a Python environment under .graft-local. Choose another empty tools directory with -Root if needed.

    ./laboratory/foundry/build.ps1 -Setup -Probe
    ./laboratory/foundry/export-check.ps1

Repeat after source changes without -Setup.

    ./laboratory/foundry/build.ps1 -Probe
    node laboratory/foundry/parity.mjs
    ./.graft-local/venv/Scripts/python.exe laboratory/foundry/browser_test.py
    ./.graft-local/venv/Scripts/python.exe -m http.server 8080 --bind 127.0.0.1 --directory .graft-local/slice

Open http://127.0.0.1:8080 and select Fly 60 s. Use the existing GRAFT controls. Reference restores the original shell. Classic, Neo Arcade and Modern change Kagura only. The size toggle compares 150 and 220 pixel widths. A completed window pauses at stage time 60. Restart with Fly. The standalone file also runs locally, though browser restrictions can prevent music loading over file URLs.

## Scope and checks

The reference is the lab source at af62f3eb, Bio Armour TL2B 0 to 60 seconds, including the first shell at nominal 12.8 s and zipper at 14.2. The build reads the current checkout, so repeat comparisons on the same Git revision. The stock test builder is redirected into .graft-local. A generated copy marks only the first shell and adds the renderer and controls. Hunter, plates, enemy updates, hitboxes and bullet logic come from the game. No engine or permanent stage decision follows from this experiment. See issues #14 and #15.

The importer expects SHA256SUMS, Name-Rig.json and Name-Banking-Atlas.png. It validates hashes, frame occupancy, pivot, ordered angles and normalized anchors against hull alpha. Kagura has 21 poses and 84 covered sockets. Git attributes keep rig bytes stable on Windows. Keep original textures immutable. Runtime layout and attachment tuning are Kagura-specific. The fixed-step pose sampler and constrained chains use no gameplay random numbers. Materials composite before resolution and palette changes.

The parity test uses the repository bot and a fixed simulation clock for audio gates. It compares positions, enemy boxes and HP, bullet coordinates and thorn flags, graft count and score on each tick for one seed. Canvas is mocked there. The Edge probe exercises actual pixel rendering and saves .graft-local/encounter.png. Use window.foundryLab.frames for elapsed frame intervals in milliseconds. Measure on a real desktop with the same controller, seed and input before making performance decisions.

Godot 4.5.1 SHA512SUMS pins the two entries from the official godotengine/godot-builds 4.5.1-stable SHA512-SUMS.txt. The editor runs in self-contained mode. The export check creates a minimal project solely to exercise Windows Desktop release export. The playable build uses HTML. Claude was asked to review the importer and confirm shared runtime ownership in issue #15.

## Open acceptance work

The first shell uses provisional arcs for destructible halves and keeps original muzzle cues. Compare collision readability and firing origins against Reference. Tune attachment spacing, rearward cloth during braking and hits, link lengths and bell swing. Current texture strips need a continuous cloth mesh and improved bend constraints. Test reversals, recoil, damage, dense fire, camping, the 220 px silhouette and color readability in all modes. Require a human flight before accepting the art or judging engine parity.

Initial headless Edge check on Windows reached stage time 14 via Fly, Modern at 150 px. Across 1850 animation intervals the 99th percentile was 27.7 ms and the maximum was 548.6 ms. This includes startup. Profile loading, first draw and steady gameplay separately before attributing the spike.
