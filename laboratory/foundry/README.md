# Kagura Windows lab

Use PowerShell from the repository root on lab/reproducible-toolkit. Prerequisites are Git, Node, the Windows Python launcher with Python 3.14 x64, curl and Edge for the browser check. The first command installs portable Godot and templates in a dedicated directory on D and a Python environment under .graft-local. Choose another empty tools directory with -Root if needed.

    ./laboratory/foundry/build.ps1 -Setup -Probe
    ./laboratory/foundry/export-check.ps1

Repeat after source changes without -Setup.

    ./laboratory/foundry/build.ps1 -Probe
    node laboratory/foundry/parity.mjs
    ./.graft-local/venv/Scripts/python.exe laboratory/foundry/browser_test.py
    ./.graft-local/venv/Scripts/python.exe -m http.server 8080 --bind 127.0.0.1 --directory .graft-local/slice

Open http://127.0.0.1:8080 and select Fly 60 s. Use the existing GRAFT controls. Reference restores the original shell. Classic, Neo Arcade and Modern change Kagura only. Collision overlay shows the live body and side boxes in green and firing origins in white. A completed window pauses at stage time 60. Restart with Fly. The standalone file also runs locally, though browser restrictions can prevent music loading over file URLs.

## Scope and checks

The reference is the lab source at af62f3eb, Bio Armour TL2B 0 to 60 seconds, including the first shell at nominal 12.8 s and zipper at 14.2. The build reads the current checkout, so repeat comparisons on the same Git revision. The stock test builder is redirected into .graft-local. A generated copy marks only the first shell and adds the renderer and controls. Hunter, plates, enemy updates, hitboxes and bullet logic come from the game. No engine or permanent stage decision follows from this experiment. See issues #14 and #15.

The importer expects SHA256SUMS and a Name.runtime.json sidecar in this directory. Use Kagura.runtime.json as the example for another rig. It validates hashes, frame occupancy, pivot, ordered angles and normalized anchors against hull alpha. Kagura has 21 poses and 84 covered sockets. Git attributes keep rig bytes stable on Windows. Keep original textures immutable. Runtime layout and attachment tuning are Kagura-specific. The fixed-step pose sampler and constrained chains use no gameplay random numbers. The importer prepares per-mode hull and material textures offline. Materials use the same integer-scaled output grid as the hull.

The parity test uses the repository bot and a fixed simulation clock for audio gates. It compares positions, enemy boxes and HP, bullet coordinates and thorn flags, graft count and score on each tick for one seed. Canvas is mocked there. The Edge probe exercises actual pixel rendering and saves .graft-local/encounter.png. Use window.foundryLab.frames for elapsed frame intervals in milliseconds. Measure on a real desktop with the same controller, seed and input before making performance decisions.

Godot 4.5.1 SHA512SUMS pins the two entries from the official godotengine/godot-builds 4.5.1-stable SHA512-SUMS.txt. The editor runs in self-contained mode. The export check creates a minimal project solely to exercise Windows Desktop release export. The playable build uses HTML. Claude was asked to review the importer and confirm shared runtime ownership in issue #15.

## Optimization review

The 132 by 100 closed silhouette follows the 132 unit combined width of the body and sides. Classic uses 66 by 50 cells at 2x. Neo and Modern use 132 by 100 at 1x. The original 150 and 220 comparisons were oversized for this encounter and are retired here. The halves slide with shellGap and disappear on destruction. The rig stores source-pixel ports for bioAt. Exposed orbs follow SHELL_ORBS. White squares show potential firing positions, including inactive ports. The silhouette is a visual approximation of three circles.

Accessories use twice nominal dimensions. Classic and Neo use filtered FAM steps from tools/art/onramps.py. Modern preserves continuous shading except for reserved bands. The offline guard excludes warm saturated red through amber, bright cyan and tones within 0.07 OKLab of the three GOLD samples. This is a heuristic on texture pixels before post-processing. Judge final color readability in flight. Motion uses a fixed step with signed acceleration, drag, bend correction, overlapping seams and a final length projection. Inner links route behind the hull. Outer nodes repel the gameplay circles. This is a collision proxy and does not guarantee clearance of every material pixel on every trajectory.

## Reproducing the profile

Save the prior generated index.html as .graft-local/slice/before.html before rebuilding. Run the commands separately with other tests idle.

    ./.graft-local/venv/Scripts/python.exe laboratory/foundry/bench.py beforeGL
    ./.graft-local/venv/Scripts/python.exe laboratory/foundry/bench.py afterGL

One paired headless Edge run, 1280 by 850, WebGL enabled, 57cc6a97 versus this optimization pass. The benchmark fixes the opening seed, holds the first encounter, moves Kagura on a repeatable trace and calls render plus GL.frame. The first stage render is timed separately. Each mode discards 31 frames then samples 120. Render time is synchronous submission time. RAF includes browser scheduling. Full live simulation timing and end-to-end input latency require separate tests.

| Metric in ms | Before | After |
|---|---:|---:|
| Navigation to benchmark ready | 3405.8 | 3150.7 |
| First stage render | 1851.5 | 1784.0 |
| First Classic encounter render | 126.5 | 69.1 |
| Classic warm render median / p95 | 8.5 / 12.6 | 4.6 / 5.7 |
| Neo warm render median / p95 | 7.9 / 11.3 | 5.4 / 7.8 |
| Modern warm render median / p95 | 4.3 / 4.8 | 4.8 / 6.1 |
| Classic warm RAF p99 / max | 111.1 / 125.1 | 104.2 / 118.2 |
| Neo warm RAF p99 / max | 13.9 / 41.7 | 13.8 / 13.9 |
| Modern warm RAF p99 / max | 13.9 / 13.9 | 7.0 / 7.0 |

Classic ran first, so residual startup work may affect its tail. Do not infer causality or compare these numbers directly with the older 548.6 ms unsegmented flight. Page size fell from 53.4 to 41.9 MB. Browser checks include 240-step braking, climbing, reversal and hit replay, side destruction, real port locations and screenshots. Human flight, dense-fire color judgment, controller latency, Modern cost and first-mode stalls remain open. Claude owns shared runtime work. No deployment.
