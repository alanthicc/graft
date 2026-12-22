# HO-10 release smoke — checklist (M2)

Base: `godot/bio` `d5d0328`. Reuses gcheck, bounty fixtures, HO-03 harness,
F9/F10 and Claude's 38-check UI runner; this adds only the missing save/export
cases. Never smoke against Pat's real profile — temp user dir only.
Admiral hold: no dedicated Admiral cases until Pat authorizes the overhaul.

## Run
1. `python3 tools/agent/release_smoke.py --self-test` — save shapes:
   clean profile defaults, legacy top10 upgrade to SPREAD, per-gun isolation,
   sort/cap-10, corrupt settings/top10 fall back without crash, out-of-range
   volume/weapon/initials clamp exactly like `menus.gd`, export leak negatives.
2. `python3 tools/agent/release_smoke.py --export-dir <folder>` — exe + pck
   present; `laboratory/`, `tools/`, `.git` must not ship.
3. Runtime cases RS-01..RS-10 in `tools/agent/release_smoke_spec.json`
   (Claude/Codex/Pat machine): clean vs upgrade profile, corrupt saves,
   score isolation, pause on focus loss, held controls through death/retry,
   keyboard<->pad switching, persistence across restart, SHA stamp match.

## Evidence to record per candidate
Build SHA, export folder listing, self-test output, RS case pass/fail each,
profile type (clean/upgrade/temp), machine + input devices. A synthetic pass
is not a human full flight; HO-10 clearance still needs Pat + first-time
players after the Admiral overhaul.
