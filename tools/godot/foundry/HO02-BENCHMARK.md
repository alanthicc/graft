# HO-02 — Windows rendered performance baseline

Production source pin `838e1dc2337839ae153ba2762b5def6cb35477ea`, Godot 4.8 stable. Benchmarked the Windows Compatibility renderer using a fresh isolated Git archive of that exact commit. The desktop export available during the run was stamped `36bb74be`; it was older and is excluded from the current source measurements. No production files are edited. `ho02_perf.gd` is an external SceneTree harness that loads the real game scene and renders every sample.

Hardware: AMD Ryzen 9 3900X (24 logical CPUs), GeForce RTX 3080 Ti 12 GB, NVIDIA driver 621.14, 2560×1440 display at 144 Hz. Native game viewport and requested window both 720×1280. Modern look, SPREAD, seed 6, story skipped, motion proof option default off. Audio driver Dummy so benchmark playback does not change system volume or interrupt Patrick. Normal case capped at 60 FPS; other cases uncapped, vsync off. The game simulation is stepped twice per rendered frame at its original 120 Hz step. The normal and boss cases use the game's bot input; cap stress uses stationary scripted input, temporary invulnerability and manually added shots/FX in the isolated harness. These are rendered frame-start intervals, with simulation time and draw-call counts sampled separately. They are not end-to-end display latency or GPU timer queries.

## Reproduce

From the lab root, make a fresh disposable project for the exact production commit. Do not modify an existing worktree or a packaged game.

```powershell
$rev = '838e1dc2337839ae153ba2762b5def6cb35477ea'
$root = '.graft-local/ho02-current'
New-Item -ItemType Directory -Force $root | Out-Null
git archive --format=tar -o "$root/base.tar" $rev godot tools/agent
tar -xf "$root/base.tar" -C $root
$rev | Set-Content "$root/godot/data/build.txt"
$root = (Resolve-Path $root).Path
$g = 'D:\GRAFT-tools\4.8\Godot_v4.8-stable_win64_console.exe'
$h = (Resolve-Path 'laboratory/foundry/ho02_perf.gd').Path
& $g --headless --path "$root/godot" --import
& $g --headless --path "$root/godot" -- --test
& $g --headless --path "$root/godot" --script $h -- --autoplay --nostory --seed=6 --gun=0 --ho-scan
& $g --path "$root/godot" --script $h --resolution 720x1280 --audio-driver Dummy -- --autoplay --nostory --seed=6 --gun=0 --look=0 --ho-case=normal --ho-cap=60 --ho-glow=1 --ho-crt=0 "--ho-output=$root/normal.json"
```

`--ho-scan` uses a headless bot to find busy boss and effect windows. It is used only to select rendered samples. For this commit seed 6 reached the densest live-boss combined-load sample near 179 s and boss-death FX near 310 s. Set `--ho-case=dense --ho-start=176 --ho-frames=600 --ho-cap=0` or `--ho-start=307` for the death window. For 900-shot stress use `--ho-case=stress --ho-start=15 --ho-cap=0 --ho-fxseed=74117`, then set `--ho-glow=0` or `--ho-crt=1` one at a time. `--ho-unlit` is a diagnostic shader bypass, not a shipping option. Save a separate `--ho-output=...json` for each case; the harness writes a JSON summary and aligned CSV of per-frame counters/intervals next to it. Warmup is 120 frames by default, `--ho-warm=` overrides it. Use separate runs to avoid shared resource warming unless intentionally testing preload behavior.

The same harness can load a stamped release PCK directly with `--main-pack <path-to-pck>` instead of `--path`, using the matching Godot version. A separate executable extraction/provenance check is needed to establish the release's embedded build stamp. Keep the actual PCK and raw captures local.

## Measured results

Frame intervals in ms. A 60 FPS frame budget is 16.67 ms. Initial long runs used the game-default effects RNG; the separate controlled option comparison below uses identical effects seeds and identical measured gameplay/FX counts.

| Rendered scenario | Frames | p50 | p95 | p99 | Max | Frames >20 ms | Peak enemy shots / parts | Draw calls p95 | Sim p95 ms (2 ticks) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Normal, 60 cap, glow on | 720 | 16.66 | 16.70 | 16.77 | 70.54 | 1 | 91 / 582 | 777 | 4.38 |
| Live Admiral, uncapped | 600 | 9.18 | 12.99 | 14.72 | 24.52 | 1 | 95 / 470 | 624 | 4.81 |
| Admiral death FX, uncapped | 600 | 12.74 | 25.73 | 26.81 | 28.69 | 182 | 0 / 1426 | 1336 | 3.91 |
| 900-shot synthetic, glow on | 600 | 35.49 | 41.45 | 42.55 | 51.51 | 600 | 900 / 829 | 2585 | 13.87 |
| 900-shot synthetic, glow off | 600 | 35.97 | 40.94 | 43.22 | 49.37 | 600 | 900 / 893 | 2646 | 14.05 |
| 900-shot synthetic, CRT on | 600 | 35.88 | 41.96 | 43.00 | 46.00 | 600 | 900 / 809 | 2615 | 14.12 |

Normal and the sampled live Admiral combat sustain the target aside from isolated hitches. The death-burst and synthetic cap workload fail the target decisively. Death FX has no live enemy shots at peak load and a low measured simulation cost, with 1426 active parts and sustained frame spikes around 25–27 ms. The stress case combines 900 actual live shots, recurring explosions and 800+ parts; simulation cost is high even with fixed player input. Investigate both draw submissions/FX composition and the max-density simulation rather than inferring that shader settings alone solve it. No gameplay cap changes were made.

### Controlled option comparison

240 rendered frames after 60 warmup, seed 6 and explicit FX seed 74117. All four runs reached 900 shots and 631 parts, had identical score 27522, 2066 harness spawn attempts and 600 deliberate at-cap rejections (one per simulation tick, including warmup). Same simulation workload and near-identical draw calls. These are synthetic explicit cap probes; production rejection telemetry remains a Claude task.

| Option | p50 ms | p95 ms | p99 ms | Max ms | Sim p95 ms | Draw calls p95 |
|---|---:|---:|---:|---:|---:|---:|
| Glow on, CRT off, normal lighting | 32.59 | 36.64 | 37.48 | 39.06 | 11.93 | 2442 |
| Glow off only | 32.38 | 36.31 | 37.47 | 40.69 | 12.00 | 2441 |
| CRT on only | 32.64 | 38.16 | 39.88 | 40.30 | 12.61 | 2443 |
| Diagnostic normal-lighting bypass | 32.12 | 35.98 | 37.54 | 39.79 | 11.86 | 2442 |

Disabling glow or bypassing normal lighting makes a small difference in this cap case. CRT adds some tail cost, but every variant remains over budget. This comparison points toward workload volume, simulation and draw submission/renderer overhead, with exact breakdown still requiring a profiler.

### Reproducible first-encounter hitch

Normal capture's single 70.54 ms frame occurred at `t=12.8167`, with 59.11 ms measured inside two simulation ticks. The same point is the first Kagura encounter (`timeline.json` t=12.8). Targeted fresh-instance A/B, starting at 11.5 s, 60 warmup + 180 measured frames, 60 FPS cap, same FX seed:

| Case | p99 ms | Max ms | Frames >20 ms |
|---|---:|---:|---:|
| Cold Kagura | 18.88 | 67.46 | 1 |
| Call existing `_rig(g)` before measurement | 16.81 | 16.87 | 0 |

The cold peak repeated at t=12.8167 with 56.42 ms in the simulation sample. The existing ref-counted Kagura rig function synchronously loads/caches textures and normal maps on first use. The probe moved 51.57 ms of initialization outside the encounter without changing the combat routine, making the frame hitch disappear in the targeted run. Recommend Claude integrate warmup during an existing asset-loading/start transition and retest cold Windows launch. No production fix is included here.

The normal run injected a right-movement command into the simulation and observed 1.648 game units within one 8.33 ms simulation tick (0.75 ms CPU time for that step). This only verifies scripted input-to-simulation response. Human controller/display latency remains unmeasured. The harness startup emitted sandbox user-log and root-certificate-store errors, and exit emitted resource/ObjectDB cleanup warnings. No script error was reported during the rendered samples. The warnings occur outside the timed windows and need a normal production-exit verification to determine whether they occur outside this external harness.

## HO-03 Windows regression, existing coverage

The same exact source archive passed all **42** current `--test` fixtures, including Muse's 18/30-plate per-weapon count/damage fixtures, Focus TALON/SHEAR tests, PEARL full-plate and drone coverage, and LEECH frenzy/siphon assertions. Two direct Windows production bot invocations (330 s, default SPREAD) ran after the rendering measurements:

| Seed | Clear (s) | Deaths | Score | Peak bullets | Events |
|---|---:|---:|---:|---:|---:|
| 6 | 318.4 | 16 | 705558 | 248 | 54/54 |
| 9 | 288.7 | 13 | 627603 | 249 | 54/54 |

No skipped events or gameplay script errors. Clear times match the already-published HO-01 CI result. These are direct Windows fixture and bot runs, separate from the Linux CI gate. Full 0/6/36-plate matrices, camp/escape tests and human keyboard/controller acceptance remain open under HO-03/HO-10. Raw JSON/CSV and logs are in the private QA directory `.graft-local/ho02-current/`. HO-02 evidence is delivered; the 60 FPS stress/death acceptance target remains open for the shared-runtime performance pass.

## Limits

This is one high-performance PC and one seeded autoplay trace, not minimum-spec certification. The synthetic bullet-cap exercise is deliberately more demanding than the recorded normal stage density. It logs harness-generated cap attempts, not all rejected production spawns, and must not be interpreted as gameplay difficulty or ordinary stage FPS. Timing includes the instrumentation, game bot cost outside stress, process scheduling and renderer/driver overhead. Options and hardware remain fixed per comparison; effects in the initial long runs use the game's default independent effects RNG, while the shorter option cost comparisons explicitly pin it. Actual keyboard/controller-to-photon latency requires separate hardware or a high-speed camera.
