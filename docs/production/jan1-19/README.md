# GRAFT Jan 1 — Issue #19, Muse assignment: approved-art reconciliation + Gunship decomposition

Status: **decomposition gate only.** No production/shared-runtime edits, no redesign,
no playable approval claimed. Pat is final authority for concept and playable gates.

## Handoff record (Production Manual template)

- Asset/task ID: `HO-GUNSHIP-01` (Issue #19, Muse lane)
- Owner / next owner: Muse (this package) → Codex/Foundry (asset isolation, schema
  agreement) + Claude (runtime integration, single-writer lane) → Pat (playable review)
- Branch / commit audited:
  - `main` @ `a25aefa66fc29148a8ace8b4cdf773e0474de575` (AGENTS/Production Manual/Art Bible/visual refs)
  - `godot/bio` @ `0ecdb9b727c145beadd96d1c84d6d43c552a85c6` (production runtime + art manifest)
  - `chatgpt/high-orbit-art-lock` @ `03798f13f522d54e9a519e3ef435a375959aaaf8` (approved Gunship master)
  - `muse/pattern-library` @ `9aca6f1e417d88b394c04ecfeb45f4221a240b80` (catalogue only)
- Dependencies: Issue #18 encounter lab (emitter schema agreement with Codex);
  Issue #12 writer claim before any shared-runtime edit; Codex manifest/validator CLI (#19)
- Approved reference links and approval evidence: see
  `docs/approved-artwork-reconciliation.md` and `manifest/approved-artwork.registry.json`
- Current gate: `decomposition` (concept-approved master; implementation not started for new master)
- Deliverables: reconciliation audit, modular decomposition, machine-readable manifest,
  schema, stdlib validator, valid/invalid fixtures, static tests
- Tests run: `python3 tests/run_tests.py` (see report in final handoff; static only, no Godot binary)
- Tests unrun: Godot runtime, playable build, game-size visual comparison, performance —
  all require implementation + Pat flight
- Build/visual evidence: none produced; exact approved art is referenced, not copied or altered
- Blockers/decisions: listed in reconciliation §5 (branch authority, exemplar vs master,
  storm emitters not bound to turret components, provenance gaps)
- Next action: Codex/Claude agree schema field names against this instance, then isolate
  right-hand craft from approved master at the registered pivots; do not regenerate.

## Proposed repo placement (when pushed, isolated branch off `godot/bio`)

```text
docs/production/approved-artwork-reconciliation.md
docs/production/gunship-modular-decomposition.md
docs/production/manifest/asset-manifest.schema.json
docs/production/manifest/approved-artwork.registry.json
docs/production/manifest/gunship.asset.json
tools/production/validate_manifest.py
tools/production/fixtures/...
```

Paths in this package mirror that layout minus the `docs/production/` prefix so the
package is self-contained and push-ready without touching production files.

## Verify

```bash
python3 tools/validate_manifest.py manifest/gunship.asset.json
python3 tests/run_tests.py
```
