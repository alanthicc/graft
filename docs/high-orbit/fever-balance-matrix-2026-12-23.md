# FEVER balance matrix — pre-registered design, static analysis, Claude run sheet
*2026-12-23, Muse. Pat approved spending usage on this before the 11:45 reset. Static-side only: no Godot binary here, nothing below is a runtime result, synthetic self-test data is arithmetic proof only, proxy reviewers are not Pat's verdict, production `godot/bio` untouched, Admiral HOLD and HO-10 gate untouched. Do not make FEVER deadlier to manufacture pull.*

## Headline
The matrix can be run with flags that exist today, but **not yet read cleanly**. Three blockers, in order:
1. **Head moved**: `trial/fever` is v16 `106ddae`, not v15. `home_sick` changes post-refund heat, so v15 and v16 numbers are different treatments. Pin one head for the whole matrix and print it in every run.
2. **Silent no-op flags**: unknown `--fv` keys are accepted and do nothing (`game.gd:841-845`). `--fv=backk:0.35` runs the 0.50 cell labelled 0.35. A run-header echo (head, gun, who, seed, full FV dict) is a prerequisite.
3. **Endpoints are fiction as printed**: bot score is a fixed-420s snapshot (clear tally still rolling in), bot lives are infinite (extends can't affect survival), FEVER band/throw log prints only on clear. Without score-at-clear + clear flag/time, game-over censoring time, and always-printed summaries, the matrix measures snapshot timing and pilot steering, not refund/medal balance.

Also arithmetic, not balance: refund room is `floor(plates × back × heat) − already_home` (`game.gd:2584-2585`), shared by halo catches and kill-returns. 0.35 vs 0.50 is **identical** for small/low-heat throws (6@0.5 → 1 vs 1; beginner throws → 0 vs 0) and only separates on big sick throws (36@1.0 → 18 vs 12, heat after home 0.40/tier-1 vs 0.55/tier-2). Expect the effect in expert/pat cells, near-zero in beginner — pre-registered, so a beginner null is not a failed test.

## What existing v9–v15 data actually proves
Every posted number is a mean; **no per-run data, SD or CI was ever posted** — the biggest finding. Noise floor from v14 (looks-only, same seeds): ±8–9% score at n=4. So:
- **Real**: FEVER vs off +55% score / −32% deaths (v9, replicated on held-out 13/21); full-shell holding 2.7× (v11, n=3, shape untrusted); refund recovery 10.9s → 4.2–5.5s to 12 plates (v13, all 6 guns).
- **Not shown**: pull — tempted time went the wrong way on the exam (30 vs 32s); no snowball (top-third deaths 0.8/min both arms); sour/ride/thread ablations (within noise, still unproven); v13 score/death deltas (bundled with look change + 3 bugfixes + shake removal).
- **Medals v15**: object count 55–72 → 0 and reviewer clarity are clean; deaths/recovery gains are confounded by the bot no longer detouring to chase medals (83s/420 steering), and the 770 calibration was fit in-sample. Pat confirmed medal-free trial, reversible (`--fv=medals:1`); don't re-open medals inside a refund test.
- **Burned seeds**: 6, 9, 13, 15, 21, 27, 33, 41, 201, 207, 211, 219. v15/v16 seed lists were never posted — Claude must list them before any held-out block is declared clean.

## Pre-registered design (thresholds `fever-matrix-2026-12-23.v1`)
Harness: `hidden_files/fever-matrix-2026-12-23/fever_matrix.py` (stdlib only; `manifest` / `analyze` / `self-test`, 14/14 synthetic checks pass, analyzer refuses synthetic input without `--allow-synthetic`). Manifest flags verified against v16 code: `--bot --pilot --diary --who=beginner|careful|pat|expert --seed=N --secs=420 --gun=0..5 --fever --fv=back:0.35|0.50,medals:0|1`. Personas are the existing pilots (skill/appetite/throw/panic bundled — attribute to persona, not skill); gun rankings are gun×this-pilot (pilot flies SHEAR like SPREAD, `pilot.gd:224-237`).

Staged, because a bot run is 420s of stage: full factorial is 1,680 runs and nobody should run it. Runtime depends entirely on headless speed multiplier — **Claude's first answer needed: actual headless speed**. At 1× even Stage A screen (288 runs) is 34h; at 10× it's 3.8h. Cut seeds before guns/personas if slow.

- **Stage A — refund alone** (the queued decision): 6 guns × 4 personas × back 0.35/0.50, medals off, tuning seeds 101–106 paired = 288 runs. Minimum viable first tranche if speed is low: SPREAD + SHEAR + HOLLOW × pat/expert/beginner × both refunds × 8 seeds = 144 runs; recovery questions need 8 paired seeds, score/death questions 16, and <10% score or <1.0 death deltas stay undecided even then.
- **Stage B — medals interaction**: 3 guns × 4 personas × refund × medals, 144 incremental runs. Equivalence expected (±10% score); a bigger delta means pilot-path, not medal value.
- **Farm subtest**: adversarial hold/throw cycling, 72 runs; hard fail if ≥3 consecutive net-≥0 cycles in >5% of runs. Static audit already found no self-paying loop (shared cap, geometric decay, returned plates re-sicken); this is the runtime confirmation. Missing farm rows = economy not cleared, never a pass.
- **Stage C — held-out confirm, once per candidate**: seeds 301, 307, 311, 313, 317, 331, 337, 347 (primes; shift if v15/v16 used them), winner vs runner-up only, never tuned on. The 201-series stopped being an exam when v14 reused it.

Pass/fail, locked before running: pull = greedy/expert median hold ≥3.0s and tempted ≥15s with early-thrower control ≤2.0s and gap ≥1.5s; snowball index ≤1.8, full-36 time ≤25%; deaths ≤2.0/run pooled with top-third share 20–65% (two-sided — unpriced risk and voided pull both fail); recovery median ≤20s, ≥70% within 30s; extends ≤0.5/run; refund 0.50 score inflation ≤15% over 0.35. Decision rule: farm-fail is out; **prefer 0.35 unless 0.50 passes pull and 0.35 fails it**; keep medal-free unless medals-on passes something it fails. Pat's flight still decides feel, cue sound and refund size for good.

## Exact asks of Claude (Godot side, in order)
1. Pin matrix head (v16 `106ddae` or later, named) and post v15/v16 seed lists.
2. Run-header echo + always-printed end summary: clear y/n, clear_t, score_at_clear, lives/extends earned+times, game-over time, section reached; move fv_band/hv_log out of clear-only print.
3. Per-throw home accounting on the FV line: room cap, caught, kill-home sent/landed/lost, heat before/after-cure/after-home, plates+tier before/after, grafts since last throw. This is the snowball/farm evidence.
4. Death/recovery denominators: alive-seconds per heat-third, respawn→6/18 plates, first throw. Restore cheap-death + tempted metrics (dropped after v9, so pull was never re-tested after the changes meant to create it).
5. Report actual headless speed, then run Stage A tranche; post **per-run values** (or mean ± SD) — means alone made this analysis noise-floor reasoning.
6. One duplicate cell to verify repeatability (fxr/sp_rng/global randf are unseeded).

## Decision data this buys
Refund 0.35 vs 0.50 decided by pull + recovery + heat/tier snowball, not blended score; medals equivalence confirmed or pilot-path confound quantified; per-gun guardrails (every gun ≤3.0 deaths, ≥40% completion); farm economy cleared or hard-failed; and a held-out exam that stays an exam. What it cannot buy: whether FEVER *feels* like greed — that's Pat flying v15/v16, cue sounds included.
