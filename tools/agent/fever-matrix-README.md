# FEVER balance matrix — harness design (piece C, 2026-12-23)

Static side only. No Godot binary here; Claude/Codex run the game side and
return result rows. Nothing here is posted/pushed. Trial `trial/fever` v15
(`1d1234c1` per team record), production `godot/bio` untouched.

## Files

- `fever_matrix.py` — stdlib-only Python 3.9+ harness (manifest / analyze / self-test)
- `out/manifest-all.json` / `.csv` — every staged cell with flag strings
- `out/thresholds.json` — pre-registered thresholds, version `fever-matrix-2026-12-23.v1`
- `out/SYNTHETIC-selftest-*` — synthetic self-test artifacts. **Not evidence.**

## The one design decision that matters most: personas must be reward-sensitive

If a persona throws after a scripted N seconds, "hold duration" measures the
script, not FEVER's pull, and the whole matrix is theatre. Each persona is a
utility policy that decides hold-vs-throw each tick from expected
score/survival with its own weights:

| persona | policy | role in design |
|---|---|---|
| `greedy_holder` | high score weight, low risk aversion, drifts up for graze/food | pull should move this one |
| `early_thrower` | low hold utility, throws at first good window | **control**: pull must *not* drag this one into holding |
| `safe_survivor` | survival-first, bottom-third preference | death/recovery baseline; safe play must stay viable |
| `top_aggressor` | top-third/point-blank preference, high risk tolerance | probes whether top-third risk is real |
| `novice_noisy` | noisy perception/reaction, mid weights | confirm-stage only: does it survive sloppy play? |
| `farm_seeker` | utility = plate balance only, ignores score/progress | adversarial subtest, not in main matrix |

The greedy-vs-early **split** is the pull signal. If both hold longer under
refund 0.50, something else (difficulty, script) changed. If neither does,
there is no pull no matter what the score does. Bot pull is still a proxy —
Pat's flight decides feel; this matrix only decides whether the numbers are
in a sane band before spending his flight on it.

## Staged design (fractional, screen → confirm)

Full factorial is 6 guns × 5 personas × 2 refunds × 2 medals = **120 cells**;
at 6 seeds that's 720 runs before held-out confirmation. Too much to run
blind, and most of it answers questions nobody is asking yet (the live
question per team record is refund 0.35 vs 0.50, alone). So:

| stage | design | runs | pairs | question |
|---|---|---|---|---|
| **A screen** | 6 guns × 4 core personas × refund {0.35, 0.50}, medals off (v15 default), 6 tuning seeds | 288 | 144 refund pairs | which refund? |
| **B medals** | 3 guns (SPREAD mid / SHEAR short / HOLLOW special) × 4 personas × refund × medals, 6 tuning seeds | 288 listed, **144 incremental** (medals-off half = Stage A cells) | 72 medals pairs | medal-free vs medals, and does it interact with refund? |
| **farm** | 6 guns × `farm_seeker` × refund, medals off, 6 tuning seeds | 72 | — | any self-paying loop? (hard fail) |
| **C confirm** | 6 guns × 5 personas (novice joins) × {winner, runner-up} config, **8 held-out seeds** | 480, blocked until A/B verdict | 240 pairs, 40/gun | does the winner survive unseen seeds + sloppy play? |

Total incremental ≈ 288 + 144 + 72 + 480 = **984 runs**, vs 720 + 960 =
1,680 for full-factorial tuning + full held-out. Confirm rows in the manifest
are placeholders (`WINNER`/`RUNNER_UP`, `blocked_until` set) — substitute the
A/B verdict and regenerate; do not hand-edit run_ids.

Seed discipline: tuning seeds `T01–T06` may be looked at freely during A/B.
Held-out `H01–H08` are touched **once**, in Stage C, after thresholds and the
winner are locked. Any tuning after seeing held-out results burns those seeds
and requires a fresh held-out set. The analyzer labels tuning-seed reports
PROVISIONAL and refuses to call them confirmation.

### Runtime estimate (assumptions flagged)

Stage length ≈ 120 s (High Orbit timeline; **TODO-verify** exact length) +
5 s/run overhead. Headless speed multiplier unknown — Claude to confirm.

| stage | runs | 1× | 4× | 10× |
|---|---|---|---|---|
| A screen | 288 | 10.0 h | 2.8 h | 1.4 h |
| B incremental | 144 | 5.0 h | 1.4 h | 0.7 h |
| farm | 72 | 2.5 h | 0.7 h | 0.35 h |
| C confirm | 480 | 16.7 h | 4.7 h | 2.3 h |

At realtime this is a multi-day batch; at 10× headless it's an afternoon.
**First task for Claude: report the actual headless speed + stage length** —
if it's 1×, cut Stage A to 4 tuning seeds (192 runs, 96 pairs, still powered
for a medium paired effect) before cutting guns/personas, because per-gun
guardrails are where a bad refund would hide.

## Flags: one known, the rest TODO-verify

Known from the v15 record: `--fv=medals:1` restores medals; medal-free is
default. **Everything else is a proposal** and must be grepped against the
`trial/fever` argument parser before any cell runs:

- `--fv=fever:1` — how is the trial enabled?
- `--fv=refund:0.35` — name/format (0.35 vs 35)? Interaction with the
  half-the-throw refund cap?
- `--fv=medals:0` — explicit off accepted, or omit the flag?
- `--gun=hollow` — HOLLOW's internal id is `leech` per the rename record.
- `--persona=…`, `--seed=…`, `--bot-run --emit-json` — does a bot harness
  exist, does the seed reseed spawns *and* bot noise, how are rows emitted?

The manifest carries this in `flag_status`. A cell run with a guessed flag
that silently no-ops is worse than no cell: it looks like data.

## Result-row schema (one row per run, CSV/JSON/JSONL)

Identity: `run_id, gun, persona, refund, medals, seed, seed_set`.
Metrics (definitions in `fever_matrix.py` header comments):
`tempted_time_s` (throw available, kept holding — exact ready-condition
TODO-verify in code), `hold_duration_median_s`, `throws`,
`top_third_time_frac`, `score_at_30s`, `score_final`, `plates_uptime_frac`
(≥6 plates), `max_plates_time_frac` (full 36), `deaths`,
`deaths_top_third`, `recovery_time_median_s` (death/crack → ≥6 plates),
`recovery_success_30s`, `extends`, `completed`,
`farm_net_plates_per_cycle`, `farm_self_sustaining_cycles`.
Analyzer validates schema, flags duplicates/missing, and **refuses synthetic
input** unless `--allow-synthetic` is passed explicitly.

## Statistics

Per-cell and per-config means/medians. Refund and medals comparisons are
**paired** on (gun, persona, seed, seed_set, other factor) — same seed both
sides kills spawn-luck variance, which is the dominant noise source in a
shmup stage. Each paired metric reports mean/median diff, fraction of pairs
positive, Cohen's dz, exact sign test, Wilcoxon signed-rank (tie-corrected),
Holm correction across the metric family, and a deterministic-seed bootstrap
95% CI for the mean diff. Report effect sizes first; a p-value without dz/CI
does not decide a refund.

## Pre-registered thresholds (v1, locked before data)

Justification principle: bars are set from *what FEVER is for* (tempt the
player up and holding, at real risk, without snowballing or self-paying),
not from where v15 numbers happen to sit. Changing a bar after seeing data
is a new pre-registration, logged as such.

**Pull** — greedy median hold ≥ 3.0 s and tempted time ≥ 15 s (~12% of the
stage spent choosing risk; below that FEVER is a button, not a temptation);
early-thrower control hold ≤ 2.0 s; greedy−early gap ≥ 1.5 s (the split is
the signal, see above).

**Snowball** — index (median final score of top-quartile-at-30 s ÷
bottom-quartile) ≤ 1.8: early success may compound, but a >1.8× spread means
the run is decided in the first quarter. Full-36-plates time ≤ 25% of stage;
≥6-plate uptime ≤ 85% (plates must sometimes be scarce or holding is free).

**Deaths / top-third** — pooled deaths ≤ 2.0/run; top-third share of deaths
between 20% and 65% (below 20% the top third isn't actually dangerous and
the pull is unpriced; above 65% it's a death sentence and the pull is void —
both fail, deliberately two-sided); safe survivor ≤ 1.0 deaths/run.

**Recovery** — median recovery ≤ 20 s, ≥ 70% recovered within 30 s. FEVER
v15 already halved recovery per team record; this bar checks the halving
landed without making death free (that side is guarded by the deaths bars).

**Score / extends** — extends ≤ 0.5/run (guardrail; TODO-verify extend
thresholds), completion ≥ 60% pooled (novice included at confirm, so not
higher). Paired caps: refund 0.50 may inflate score ≤ 15% over 0.35 (more
than that and 0.50 is buying score, not pull — prefer 0.35); medals on/off
score delta within ±10% (v15 pays medal value immediately, so equivalence is
the expectation; a big delta means the medal-free payout is mispriced).

**Farm (hard fail)** — ≥3 consecutive net-≥0 cycles in >5% of farm runs, or
median net plates/cycle > −0.5, fails the config outright regardless of
pull. A self-paying loop invalidates the economy; no other metric rescues it.
Missing farm rows = economy **not cleared**, never a pass.

**Per-gun guardrails** — every gun ≤ 3.0 deaths/run and ≥ 40% completion in
the winning config. A refund that's fine on SPREAD and a death trap on SHEAR
(short range, already the design's risk gun) is not fine.

**Insufficient data is a verdict** — <40 runs/config or <30 pairs yields
INSUFFICIENT_DATA, never PASS. Tuning-seed verdicts are PROVISIONAL until
Stage C held-out confirmation.

## Decision rule (pre-registered)

1. Any config hard-failing farm is out.
2. Among surviving configs, prefer the one passing pull with the *smaller*
   refund (0.35) unless 0.50 passes pull and 0.35 fails it — generosity must
   earn its place; Muse's prior lean to 0.35 is noted, this rule makes it
   testable rather than vibes.
3. Medals: keep medal-free (Pat-confirmed trial direction) unless medals-on
   passes something medal-free fails *and* score equivalence holds.
4. Winner vs runner-up go to Stage C held-out; if the winner fails confirm,
   the runner-up is not auto-promoted — that's a new decision for the table.
5. Pat's flight remains the verdict on feel/pull/cue/refund size. This matrix
   gates *numbers*, it does not overrule his hands.

## Commands

```bash
python3 fever_matrix.py manifest --stage all --out-dir out
python3 fever_matrix.py self-test --out-dir out
python3 fever_matrix.py analyze results.csv --out-prefix out/report
```
