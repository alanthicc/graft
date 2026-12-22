# HO-11 / M4 — export resource inventory (Muse, 2026-12-21)

Base `godot/bio` `e8fd0a89`. Measured from connector directory listings
(sizes are source bytes). A fresh local clone failed an execution-risk
check here, so art directories over the 1,000-entry listing cap are
**lower bounds**, marked ≥. Exact totals: Claude/Codex run
`python3 tools/agent/export_inventory.py --root godot` in a real checkout
(self-test PASS here; synthetic tree, positive + negative cases).
No measured export size exists in this report — nobody has recorded the
actual `HighOrbit.exe` bytes yet. That is blocker B2 below, not a guess
to fill in.

## What the presets ship

`godot/export_presets.cfg`, both `export_filter="all_resources"`,
include `data/*, art/manifest.json`:

| Preset | Exclude | Notes |
|---|---|---|
| Windows Desktop | `README.md` only | `embed_pck=true`, x86_64, `../dist/HighOrbit.exe` |
| Web Review | `README.md, art/look/*, art/rig/look/*, audio/music/title.mp3` | thread support off |

Consequence: **the Windows build ships every art look** (classic + neo +
rig looks) and the docs preview image, because all_resources + a
README-only exclude lets every resource in. The web preset already
excludes the look trees, so the exclusion pattern exists — Windows just
does not use it. Whether all looks *should* ship on Windows is a product
call (Kagura modes are selectable presentation), not a defect by itself;
it is listed as blocker B3 so the call is made deliberately, with bytes.

## Measured inventory (source bytes, lower bounds where ≥)

| Area | Files | Bytes | Ships Windows | Ships Web |
|---|---:|---:|---|---|
| `godot/audio/music/` (5 tracks + sidecars) | 10 | 15,265,589 | yes | title.mp3 excluded |
| `godot/audio/sfx/` (97 clips + sidecars) | 194 | 3,198,515 | yes | yes |
| `godot/art/` root (first 1,000 entries only, alphabetical to `bio_os_*`) | ≥1,000 | ≥3,872,607 | yes | yes |
| `godot/art/look/classic/` | ≥1,000 | ≥2,767,332 | yes | **excluded** |
| `godot/art/look/neo/` | ≥1,000 | ≥5,791,521 | yes | **excluded** |
| `godot/art/rig/` (top level) | 20 | 2,548,442 | yes | yes |
| `godot/art/rig/look/classic/` | 20 | 689,005 | yes | **excluded** |
| `godot/art/rig/look/neo/` | 20 | 2,062,819 | yes | **excluded** |
| `godot/scripts/` (+ family/ + fx/) | 60 | 678,795 | yes | yes |
| `godot/data/` | 4 | 100,229 | yes (include) | yes |
| `godot/shaders/` | 4 | 3,233 | yes | yes |
| `godot/docs/previews/2026-12-21/` | 1 | 119,445 | **yes — preview leak** | yes |
| `godot/tools/` (+ godot/) | 8 | 31,818 | non-resources: verify | verify |
| `tools/agent/` (repo root, outside project) | 15 | 60,836 | never | never |

Music is the single biggest measured block: bio2 5.37 MB, boss 4.17 MB,
title 4.02 MB, results 0.97 MB, gameover 0.73 MB. Art looks are the
second: ≥11.3 MB across classic/neo/rig-look lower bounds alone, before
the uncounted art-root families past `bio_os_*` (pod, spear, shell…).

`.import` sidecars never ship as themselves; Godot ships imported forms
inside the pck, so shipped source bytes are an estimate, not pck size.
Texture compression (S3TC/BPTC on Windows) will move art bytes either
way. Only a real export measures it.

## Dedup

Exact-duplicate detection is in the tool (SHA-256, sidecars excluded,
report only — no mass deletion, per M4 scope). It has not been run over
the real tree here (clone blocked, above), so **no dedup number is
claimed**. Expected candidates when Claude runs it: classic-vs-neo look
trees sharing unchanged frames, rig/look vs look, `--oldoss`/`--oldshell`
rollback art kept beside v01/v4. Rollback art is deliberate; dedup
candidates are a report for Pat/Claude, not an automatic delete list.

## Raw / lab exclusion check

- Repo-root `art/gen/`, `art/pixel/`, `music/`, `voice/`, `laboratory/`
  sit outside `godot/` and cannot ship. Good.
- `godot/tools/godot/src/` (wren_bust, pf_wren_old sources) is inside the
  project; `7eee386e` kept it out of Godot import. Verify with the tool
  run that nothing under it classifies as shipped resource.
- `godot/docs/previews/` image ships (above). One file, 119 KB, but it is
  the canary: any future preview dropped under `godot/` ships too.
  Proposed fix (Claude, one line): add `docs/*` to both presets'
  exclude_filter, or move previews outside `godot/`.

## Blockers (owner + next action)

| # | Blocker | Owner | Next action |
|---|---|---|---|
| B1 | Exact art totals + dedup groups unmeasured (listing cap + clone block here) | Claude or Codex | Run `export_inventory.py --root godot --json`, paste totals into this doc |
| B2 | No recorded actual export size | Claude (C3) / Codex | Record `HighOrbit.exe` bytes + SHA with the next Windows candidate |
| B3 | Windows ships all looks + rig looks (≥11.3 MB lower bound) — deliberate or exclude like web? | Pat decision, Claude implements | Pat: keep selectable looks in Windows build, or exclude unused look trees |
| B4 | Preview image ships from `godot/docs/previews/` | Claude | Exclude `docs/*` in both presets or move previews out of `godot/` |
| B5 | `godot/tools/godot/src/` shipped-or-not unverified | Claude | Confirm from B1 tool output; exclude if any resource ships |
| B6 | Provenance `unverified` rows (see register M4 section) | Pat / Codex / ChatGPT | Per-row missing column in `docs/provenance-register.md` |

No outside publishing, purchase, mass deletion or dependency swap is
proposed by this inventory. Admiral hold untouched: no Admiral art,
tests or tuning in this piece.
