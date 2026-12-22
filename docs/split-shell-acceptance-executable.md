# Split Shell acceptance — executable (M1)

Muse, 2026-12-21. Assignment #17 `7935047546` M1, upgrading the
`36b2f8f2` checklist. Candidate already integrated by Claude at
`godot/bio` `d5d0328` (Pat "fold it in", `--oldshell` = before);
lab package `2cec7a44`. Art read-only; no shared-runtime edits.

## What runs here (static, verified)

- `tools/agent/split_shell_acceptance.py --self-test` — PASS.
  v4 `registration.json` validates against the contract: legacy frame
  130x98, expanded 166x98, pivot (83,49), 15 plates/half, hull r34,
  halves r22 symmetric about body centre, ring/nose/dart/orb anchors
  exactly contract values.
- **Frame mapping (the one trap):** registration body/emitter/orb/
  halfCentre coords are legacy-frame (body x=65, not pivot 83).
  Drawing on the expanded canvas needs +18 x on every anchor;
  mixing frames shifts anchors 18 px off the art. Validator fails
  mixed-frame and asymmetric-half registrations (negative tests in
  self-test).
- Trace verifier: `--trace trace.json` checks all 8 runtime cases
  present, no darts after half death, max 14 plates by damage,
  slide exactly 18 px.

## Runtime cases for Claude (Godot, one line each in spec)

Pair spawns/phase, open-rejoin whole-px, spray/ring windows,
half-death dart cessation + bared orbs, hull-death/retreat/retry,
plate order, HO-03 corridor/camp at both pairs, `--oldshell`
parity bots seeds 6/9 vs parent of `d5d0328`. Commands in
`tools/agent/split_shell_spec.json`. Static pass is not rendered
evidence; Pat's in-game look (closed/open/one-side-broken, dense
pink, FLASHES SOFT) is the visual gate per his look standard
#17 `7934987607`.

## Also in this branch

Ossuary camp window 60 s -> 100 s in `ossuary_spec.json` per
Claude #17 `7934487867` (58-100 s, no camp-safe flags, centre
gentler, SHEAR not run).
