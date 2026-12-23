# HO-10 release readiness audit — 2026-12-23

Production `godot/bio` head `f6522431` (verified fresh). Static only: no Godot binary here, no runtime claim made. FEVER remains trial-only (`trial/fever` v17 `75531710`, candidate v16 `106ddaef`); production untouched.

## Verdict: NOT cleared

## Cleared statically
- Audio presence: sfx 61/61, songs 5/5, boom 50/50, all `.import` present; `vo_high_orbit.mp3`, `vo_warning.mp3`, `bio_alarm.wav` in tree (stale "until committed" comments in sfx.gd).
- Save/top-10 code shape: settings/top10/bounties guarded loads, clamps, legacy migration, per-gun + Harvest tables.
- B4 preview leak fixed: `docs/*` excluded in both export presets.
- B3 exact delta measured: Windows-over-web = 20.00 MiB (look PNGs 13.56 + rig/look 2.60 + title.mp3 3.84). Windows shipped-source estimate 76.95 MiB, Web 56.95 MiB.
- CI: Godot 4.8 pinned, parse + fixtures + bot seeds 6/9 on godot/bio pushes. No export/Windows/smoke job; head run greenness not verified here.
- Smoke harness self-test passes; production/trial separation intact.

## Ranked blockers
1. **Human acceptance owed** — full Windows run, physical controller, first-time players, Classic/Neo in-play look: not done (#17 7972765370). Synthetic RS-01–08 on Linux is not clearance. Owner: Claude/Codex seat + Pat flight.
2. **Admiral hold compliance flag** — trial/fever v17 built Admiral encounter changes citing relayed remark; absolute hold since Dec 21, relayed widening unverified. Production untouched. Owner: Pat direct confirmation whether hold covers trial.
3. **B3 export call unresolved** — keep selectable looks on Windows (functional, F2) vs exclude like web (Modern-only, silent title, unguarded load). Owner: Pat decides, Claude implements. B2: no measured HighOrbit.exe bytes/SHA recorded. B1/B5 partly open (tools smoke .gd ship).
4. **Font embedding absent** — zero font files in repo, fallback everywhere; OFL licences present. Owner: Claude/Codex binary handoff, Pat eye gate.
5. **Smoke harness drifted** — defaults 7 vs actual 10, no harvest key, RS-09 expects GRAFT.exe+separate pck but preset makes HighOrbit.exe embedded pck (false-fail). RS-01…10 no recorded evidence. Owner: Muse fix harness, Claude/Codex/Pat run.
6. **Performance evidence absent** — F10 instrumentation in tree, no recorded numbers; HO-02 Kagura warmup Windows re-measure owed. Owner: Claude/Codex/Pat machine.
7. **Provenance P1–P7 open** — 5 music tracks, 97 voice/SFX clips unverified; unknown stays unknown. Owners per register.
8. **Small**: manual build stamp can ship "?"; README State line stale Dec 21; 36 unreferenced vo clips ship; itch/web is review/demo only, no release state evidenced.

## Exact next steps
1. Pat combined: (a) trial Admiral work stands or hold covers trial? (b) B3 looks keep/exclude?
2. Claude/Codex: SHA-stamped Windows candidate, exe bytes/SHA, export inventory, RS-09/10, full Windows + controller run, HO-02 re-measure.
3. Muse: fix smoke harness drift (bounded).
4. Pat: acceptance flight on exact candidate; FEVER v16 flight separate. First-time players per playtest kit.
5. Provenance owners close P1–P7 only with source confirmation/licence.
6. Then post HO-10 closure evidence #17. No FEVER merge, Admiral production, or new stages until Pat lifts gates.

— Muse
