#!/usr/bin/env python3
"""
FEVER balance matrix harness (GRAFT trial/fever v15) -- static side only.
No Godot binary is assumed here; Claude/Codex run the game side and return
result rows. This script:
  1. generates the cell manifest (JSON + CSV) with flag strings,
  2. ingests result rows (JSON list / JSONL / CSV) and computes per-cell
     means/medians, paired refund & medals comparisons, and pass/fail
     against PRE-REGISTERED thresholds (see README.md for justification),
  3. self-tests its own statistics on SYNTHETIC data (not evidence).

No third-party dependencies. Python 3.9+.

Usage:
  python3 fever_matrix.py manifest [--stage full|screen|medals|farm|confirm|all]
                                   [--out-dir out]
  python3 fever_matrix.py analyze RESULTS.(csv|json|jsonl)
                                   [--out-prefix out/report] [--allow-synthetic]
  python3 fever_matrix.py self-test [--out-dir out]

Flag conventions:
  KNOWN (from team record, v15):  --fv=medals:1  restores medals;
                                  medal-free is the v15 default.
  Everything else below is a PROPOSAL marked TODO-verify against the
  trial/fever code before Claude runs a single cell. Do not treat a
  TODO-verify flag as real until someone greps the parser.
"""
import argparse, csv, hashlib, itertools, json, math, os, random, statistics, sys
from collections import defaultdict

# ---------------------------------------------------------------- design ---
GUNS = ["SPREAD", "TALON", "SEEKER", "SHEAR", "PEARL", "HOLLOW"]
# Personas are utility-weighted policies, NOT fixed timers. If a persona
# throws after a scripted N seconds, "hold duration" measures the script,
# not FEVER's pull. Each persona must decide hold-vs-throw from expected
# score/survival with its own risk weight (see README "Persona contract").
PERSONAS = {
    "greedy_holder":  "high score weight, low risk aversion; holds for payout, drifts up for graze/food",
    "early_thrower":  "throws at first good window; low hold utility (control: pull should NOT move this one much)",
    "safe_survivor":  "survival-first, bottom-third preference; throws defensively (control for death/recovery baseline)",
    "top_aggressor":  "point-blank/top-third preference, high risk tolerance; probes top-third death cost",
    "novice_noisy":   "noisy perception/reaction, mid weights; probes whether pull/recovery survive sloppy play",
}
CORE_PERSONAS = ["greedy_holder", "early_thrower", "safe_survivor", "top_aggressor"]
MEDALS_SCREEN_GUNS = ["SPREAD", "SHEAR", "HOLLOW"]  # mid-range / short-range / special-case
REFUNDS = [0.35, 0.50]
MEDALS = [0, 1]               # 0 = medal-free (v15 default), 1 = medals restored
TUNING_SEEDS = [101,102,103,104,105,106]  # fresh tuning block; burned: 6,9,13,15,21,27,33,41,201,207,211,219
HELDOUT_SEEDS = [301,307,311,313,317,331,337,347]  # exam block, once per candidate; Claude must confirm v15/v16 seeds do not overlap
STAGE_SECONDS = 420           # bot runs fixed --secs=420 (playtest.py); headless speed TODO Claude
RUN_OVERHEAD_S = 5            # process start / load / teardown per run, estimate

# Result-row schema Claude's runner must emit (one row per run).
# Required identity fields + required metrics; optional metrics are used if present.
ID_FIELDS = ["run_id", "gun", "persona", "refund", "medals", "seed", "seed_set"]
METRICS = [
    # pull
    "tempted_time_s",        # cumulative s where throw/FEVER was available and player kept holding (TODO-verify exact ready-condition in code)
    "hold_duration_median_s",# median s from throw-available to throw, per run
    "throws",                # throw count per run
    "top_third_time_frac",   # fraction of stage time spent in top third of playfield
    # snowball
    "score_at_30s", "score_final", "plates_uptime_frac",  # frac time at >=6 plates (TODO-verify tier breakpoint)
    "max_plates_time_frac",  # frac time at full/36 plates
    # deaths / risk
    "deaths", "deaths_top_third",
    # recovery
    "recovery_time_median_s",# median s from death-or-plate-crack to regaining >=6 plates (or fever-ready)
    "recovery_success_30s",  # 0/1 or frac of recovery events resolved within 30 s
    # score / extends
    "extends", "completed",  # completed: 0/1 reached stage end
    # farm loops (adversarial persona rows; may be 0 elsewhere)
    "farm_net_plates_per_cycle",  # mean net plate balance per throw->refund->regraft cycle
    "farm_self_sustaining_cycles",# longest run of consecutive cycles with net >= 0
]
OPTIONAL_METRICS = ["duration_s", "kills", "plates_thrown", "plates_refunded", "graze_count"]

# ------------------------------------------------- pre-registered thresholds
# Locked BEFORE seeing results. Changing any value after data arrives must be
# logged as a new pre-registration, not an edit. Justification: README.md.
THRESHOLDS = {
    "version": "fever-matrix-2026-12-23.v1",
    "min_runs_per_config": 40,        # below this: INSUFFICIENT_DATA, never PASS
    "min_pairs": 30,                  # for a paired comparison to be judged
    "pull": {
        # Pull exists if greedy holders actually linger, but early throwers
        # (control) are not dragged into holding -- that split is the signal
        # that the incentive, not the script, is doing the work.
        "greedy_median_hold_s_min": 3.0,
        "greedy_tempted_time_s_min": 15.0,     # ~12% of a 120 s stage spent tempted
        "early_thrower_median_hold_s_max": 2.0,
        "greedy_minus_early_hold_s_min": 1.5,
    },
    "snowball": {
        "snowball_index_max": 1.8,    # median final score, top-quartile-at-30s / bottom-quartile-at-30s
        "max_plates_time_frac_max": 0.25,
        "plates_uptime_frac_max": 0.85,
    },
    "deaths": {
        "deaths_per_run_mean_max": 2.0,        # all personas pooled, per config
        "top_third_death_share_min": 0.20,     # risk must be real: top third must actually kill
        "top_third_death_share_max": 0.65,     # ...but not be a death sentence that voids the pull
        "safe_survivor_deaths_mean_max": 1.0,  # safe play must stay viable
    },
    "recovery": {
        "recovery_time_median_s_max": 20.0,
        "recovery_success_30s_min": 0.70,
    },
    "score_extends": {
        "extends_per_run_mean_max": 0.5,       # TODO-verify extend thresholds; guardrail only
        "completion_rate_min": 0.60,           # pooled; novice included, so not higher
        # Paired inflation caps (judged in comparisons, not per config):
        "refund050_vs_035_score_inflation_max": 0.15,
        "medals_on_vs_off_score_delta_abs_max": 0.10,  # v15 pays medal value at once: expect ~equivalence
    },
    "farm": {  # hard fail: a self-paying loop invalidates the economy regardless of pull
        "self_sustaining_cycles_max": 2,       # >=3 consecutive net>=0 cycles = loop
        "runs_with_loop_frac_max": 0.05,
        "net_plates_per_cycle_median_max": -0.5,  # median cycle must lose plates
    },
    "per_gun_guardrail": {
        "deaths_per_run_mean_max": 3.0,        # no single gun may be a death trap / outlier
        "completion_rate_min": 0.40,
    },
}

# ---------------------------------------------------------------- manifest --
GUN_ID = {"SPREAD":0,"TALON":1,"SEEKER":2,"SHEAR":3,"PEARL":4,"HOLLOW":5}
WHO = {"greedy_holder":"expert","early_thrower":"beginner","safe_survivor":"careful","top_aggressor":"pat","novice_noisy":"beginner","farm_seeker":"expert"}
def flag_string(gun, persona, refund, medals, seed):
    """Real flags verified static-side 2026-12-23 trial/fever v16 106ddae game.gd:841-892, pilot.gd:26.
    Persona labels are policy intents mapped to existing --who pilots; farm_seeker needs --style/--hold (see report)."""
    return (f"--bot --pilot --diary --who={WHO.get(persona,'pat')} --seed={seed} --secs=420 "
            f"--gun={GUN_ID[gun]} --fever --fv=back:{refund:.2f},medals:{1 if medals else 0}")

FLAG_STATUS = {
    "--fever --fv=back:<x>,medals:<0|1>": "VERIFIED game.gd:841-845; unknown keys silently no-op, run-header echo required",
    "--gun=0..5": "VERIFIED game.gd:888 SPREAD/TALON/SEEKER/SHEAR/PEARL/HOLLOW; bot default SPREAD",
    "--who=beginner|careful|pat|expert": "VERIFIED pilot.gd:26; skill/appetite/throw/panic bundled",
    "--seed=N --secs=420 --bot --pilot --diary": "VERIFIED game.gd:798,906; score-at-clear endpoint still missing",
}

def run_id(stage, gun, persona, refund, medals, seed):
    key = f"{stage}|{gun}|{persona}|{refund:.2f}|{medals}|{seed}"
    return "fv-" + hashlib.sha1(key.encode()).hexdigest()[:10]

def cell(stage, gun, persona, refund, medals, seed, seed_set, blocked=""):
    return {
        "run_id": run_id(stage, gun, persona, refund, medals, seed),
        "stage": stage, "gun": gun, "persona": persona,
        "refund": refund, "medals": medals, "seed": seed, "seed_set": seed_set,
        "flags": flag_string(gun, persona, refund, medals, seed),
        "blocked_until": blocked,
    }

def build_manifest(stage):
    rows = []
    if stage in ("full", "all"):
        # Full factorial reference design (tuning seeds): 6x5x2x2 cells x6 = 720 runs.
        for gun, persona, refund, medals, seed in itertools.product(
                GUNS, PERSONAS, REFUNDS, MEDALS, TUNING_SEEDS):
            rows.append(cell("full", gun, persona, refund, medals, seed, "tuning"))
    if stage in ("screen", "all"):
        # Stage A (do first): refund A/B alone, medal-free, core personas.
        # 6 guns x 4 personas x 2 refunds x 6 tuning seeds = 288 runs, 144 pairs.
        for gun, persona, refund, seed in itertools.product(
                GUNS, CORE_PERSONAS, REFUNDS, TUNING_SEEDS):
            rows.append(cell("screen", gun, persona, refund, 0, seed, "tuning"))
    if stage in ("medals", "all"):
        # Stage B: medals on/off x refund interaction, 3 representative guns.
        # Medals-off half duplicates Stage A cells for those guns; incremental
        # cost is medals-on only: 3x4x2x6 = 144 runs. Both halves listed so the
        # paired comparison is explicit; dedupe by (gun,persona,refund,medals,seed).
        for gun, persona, refund, medals, seed in itertools.product(
                MEDALS_SCREEN_GUNS, CORE_PERSONAS, REFUNDS, MEDALS, TUNING_SEEDS):
            rows.append(cell("medals", gun, persona, refund, medals, seed, "tuning"))
    if stage in ("farm", "all"):
        # Adversarial subtest: farm-seeking overlay on greedy/top policies.
        # Persona id 'farm_seeker' = utility = plate balance only, ignores score
        # and stage progress; tries to loop throw->refund->regraft in place.
        for gun, refund, seed in itertools.product(GUNS, REFUNDS, TUNING_SEEDS):
            rows.append(cell("farm", gun, "farm_seeker", refund, 0, seed, "tuning"))
    if stage in ("confirm", "all"):
        # Stage C: held-out seeds, winner vs runner-up config, ALL guns/personas.
        # Config values are placeholders until Stage A/B decide; rows are blocked.
        # 6x5x2 configs x 8 held-out seeds = 480 runs, 240 pairs (40/gun).
        for gun, persona, cfg, seed in itertools.product(
                GUNS, PERSONAS, ["WINNER", "RUNNER_UP"], HELDOUT_SEEDS):
            r = cell("confirm", gun, persona, 0.0, 0, seed, "heldout",
                     blocked="Stage A/B verdict: substitute WINNER/RUNNER_UP refund+medals, then regenerate")
            r["config_slot"] = cfg
            r["refund"] = cfg; r["medals"] = cfg
            r["flags"] = f"BLOCKED substitute {cfg} config flags (see screen/medals rows) --seed={seed}"
            rows.append(r)
    return rows

def runtime_estimate(n_runs):
    out = {}
    for speed in (1, 4, 10):
        secs = n_runs * (STAGE_SECONDS / speed + RUN_OVERHEAD_S)
        out[f"{speed}x"] = {"hours": round(secs / 3600, 2), "per_run_s": round(STAGE_SECONDS / speed + RUN_OVERHEAD_S, 1)}
    return out

def cmd_manifest(args):
    rows = build_manifest(args.stage)
    os.makedirs(args.out_dir, exist_ok=True)
    by_stage = defaultdict(int)
    for r in rows: by_stage[r["stage"]] += 1
    summary = {
        "generated": "2026-12-23", "design": args.stage,
        "runs_by_stage": dict(by_stage), "total_runs": len(rows),
        "unique_cells": len({(r["gun"], r["persona"], str(r["refund"]), str(r["medals"]), r["seed"]) for r in rows}),
        "assumptions": {"stage_seconds": STAGE_SECONDS, "overhead_s_per_run": RUN_OVERHEAD_S,
                        "note": "TODO-verify stage length + headless speed multiplier with Claude"},
        "runtime_estimate": {s: runtime_estimate(n) for s, n in by_stage.items()},
        "flag_status": FLAG_STATUS,
        "personas": PERSONAS,
        "thresholds_version": THRESHOLDS["version"],
    }
    with open(os.path.join(args.out_dir, f"manifest-{args.stage}.json"), "w") as f:
        json.dump({"summary": summary, "rows": rows}, f, indent=1)
    fields = ["run_id", "stage", "gun", "persona", "refund", "medals", "seed", "seed_set", "flags", "blocked_until"]
    with open(os.path.join(args.out_dir, f"manifest-{args.stage}.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore"); w.writeheader(); w.writerows(rows)
    with open(os.path.join(args.out_dir, "thresholds.json"), "w") as f:
        json.dump(THRESHOLDS, f, indent=1)
    print(json.dumps(summary, indent=1))
    print(f"\nWrote manifest-{args.stage}.json/.csv + thresholds.json to {args.out_dir}/")

# ------------------------------------------------------------------- stats --
def mean(xs): return statistics.fmean(xs) if xs else None
def median(xs): return statistics.median(xs) if xs else None
def stdev(xs): return statistics.stdev(xs) if len(xs) > 1 else (0.0 if xs else None)

def sign_test_p(diffs):
    """Exact two-sided sign test (zeros dropped)."""
    nz = [d for d in diffs if d != 0]
    n, k = len(nz), sum(1 for d in nz if d > 0)
    if n == 0: return None
    tail = sum(math.comb(n, i) for i in range(min(k, n - k) + 1)) / 2**n
    return min(1.0, 2 * tail)

def wilcoxon_p(diffs):
    """Wilcoxon signed-rank, normal approx. with tie correction + continuity."""
    nz = sorted((abs(d), 1 if d > 0 else -1) for d in diffs if d != 0)
    n = len(nz)
    if n < 6: return None
    ranks, i = [0.0] * n, 0
    while i < n:
        j = i
        while j + 1 < n and nz[j + 1][0] == nz[i][0]: j += 1
        for t in range(i, j + 1): ranks[t] = (i + j) / 2 + 1
        i = j + 1
    w_plus = sum(r for r, (_, s) in zip(ranks, nz) if s > 0)
    mu, var = n * (n + 1) / 4, n * (n + 1) * (2 * n + 1) / 24
    # tie correction
    counts = defaultdict(int)
    for a, _ in nz: counts[a] += 1
    var -= sum(c**3 - c for c in counts.values()) / 48
    if var <= 0: return None
    z = (abs(w_plus - mu) - 0.5) / math.sqrt(var)
    return math.erfc(max(z, 0) / math.sqrt(2))

def bootstrap_ci(diffs, seed=20261223, reps=2000):
    if len(diffs) < 3: return None
    rng = random.Random(seed); n = len(diffs)
    means = sorted(sum(rng.choices(diffs, k=n)) / n for _ in range(reps))
    return [means[int(0.025 * reps)], means[int(0.975 * reps) - 1]]

def holm(pvals):
    """Holm step-down adjusted p-values, dict in -> dict out (None preserved)."""
    items = sorted(((k, v) for k, v in pvals.items() if v is not None), key=lambda kv: kv[1])
    adj, running = {}, 0.0
    for i, (k, v) in enumerate(items):
        running = max(running, min(1.0, (len(items) - i) * v)); adj[k] = running
    return {k: adj.get(k) for k in pvals}

def paired_compare(rows, factor, level_a, level_b, metrics):
    """Pair rows differing only in `factor` (refund or medals), matched on
    gun/persona/seed/seed_set (+ the other factor). diff = level_b - level_a."""
    other = "medals" if factor == "refund" else "refund"
    index = {}
    for r in rows:
        index[(r["gun"], r["persona"], r["seed"], r["seed_set"], str(r[other]), str(r[factor]))] = r
    pairs = []
    for (gun, persona, seed, sset, oth, lvl), r in index.items():
        if lvl == str(level_a):
            mate = index.get((gun, persona, seed, sset, oth, str(level_b)))
            if mate: pairs.append((r, mate))
    out = {"factor": factor, "a": level_a, "b": level_b, "n_pairs": len(pairs), "metrics": {}}
    for m in metrics:
        diffs = [b[m] - a[m] for a, b in pairs if a.get(m) is not None and b.get(m) is not None]
        if not diffs: continue
        sd = stdev(diffs)
        out["metrics"][m] = {
            "n": len(diffs), "mean_diff_b_minus_a": mean(diffs), "median_diff": median(diffs),
            "frac_pairs_b_gt_a": sum(1 for d in diffs if d > 0) / len(diffs),
            "cohen_dz": (mean(diffs) / sd) if sd else None,
            "sign_test_p": sign_test_p(diffs), "wilcoxon_p": wilcoxon_p(diffs),
            "bootstrap_ci_mean_diff": bootstrap_ci(diffs),
        }
    adj = holm({m: v["wilcoxon_p"] for m, v in out["metrics"].items()})
    for m in out["metrics"]: out["metrics"][m]["wilcoxon_p_holm"] = adj[m]
    return out

# ----------------------------------------------------------------- analyze --
def load_results(path):
    if path.endswith(".csv"):
        with open(path, newline="") as f: raw = list(csv.DictReader(f))
    elif path.endswith(".jsonl"):
        raw = [json.loads(l) for l in open(path) if l.strip()]
    else:
        data = json.load(open(path)); raw = data["rows"] if isinstance(data, dict) else data
    rows, problems = [], []
    seen = set()
    for i, r in enumerate(raw):
        r = dict(r)
        for f in ID_FIELDS:
            if r.get(f) in (None, ""): problems.append(f"row {i}: missing {f}")
        if r.get("run_id") in seen: problems.append(f"row {i}: duplicate run_id {r.get('run_id')}")
        seen.add(r.get("run_id"))
        for f in ("refund", "medals"):
            try: r[f] = float(r[f]) if f == "refund" else int(float(r[f]))
            except (TypeError, ValueError, KeyError): problems.append(f"row {i}: bad {f}={r.get(f)!r}")
        for m in METRICS + OPTIONAL_METRICS:
            v = r.get(m)
            try: r[m] = float(v) if v not in (None, "") else None
            except (TypeError, ValueError): r[m] = None; problems.append(f"row {i}: non-numeric {m}={v!r}")
        rows.append(r)
    return rows, problems

def agg(rows, metrics=METRICS):
    return {m: {"n": len([r for r in rows if r.get(m) is not None]),
                "mean": mean([r[m] for r in rows if r.get(m) is not None]),
                "median": median([r[m] for r in rows if r.get(m) is not None])}
            for m in metrics}

def check(name, value, ok, detail=""):
    return {"check": name, "value": value,
            "verdict": "INSUFFICIENT_DATA" if value is None else ("PASS" if ok else "FAIL"),
            "detail": detail}

def judge_config(rows, label):
    """Pass/fail for one (refund, medals) config against pre-registered bars."""
    T, checks = THRESHOLDS, []
    if len(rows) < T["min_runs_per_config"]:
        return {"config": label, "n_runs": len(rows), "verdict": "INSUFFICIENT_DATA",
                "checks": [check("min_runs", len(rows), False, f"need >={T['min_runs_per_config']}")]}
    def med(sub, m): return median([r[m] for r in sub if r.get(m) is not None])
    def mn(sub, m): return mean([r[m] for r in sub if r.get(m) is not None])
    greedy = [r for r in rows if r["persona"] == "greedy_holder"]
    early = [r for r in rows if r["persona"] == "early_thrower"]
    safe = [r for r in rows if r["persona"] == "safe_survivor"]
    farm = [r for r in rows if r["persona"] == "farm_seeker"]
    g_hold, e_hold = med(greedy, "hold_duration_median_s"), med(early, "hold_duration_median_s")
    checks.append(check("pull.greedy_median_hold_s", g_hold, g_hold is not None and g_hold >= T["pull"]["greedy_median_hold_s_min"]))
    checks.append(check("pull.greedy_tempted_time_s", med(greedy, "tempted_time_s"),
                        (med(greedy, "tempted_time_s") or -1) >= T["pull"]["greedy_tempted_time_s_min"]))
    checks.append(check("pull.early_thrower_hold_s (control, must stay low)", e_hold,
                        e_hold is not None and e_hold <= T["pull"]["early_thrower_median_hold_s_max"]))
    gap = (g_hold - e_hold) if (g_hold is not None and e_hold is not None) else None
    checks.append(check("pull.greedy_minus_early_hold_s", gap, gap is not None and gap >= T["pull"]["greedy_minus_early_hold_s_min"]))
    # snowball index from early-vs-final score quartiles
    scored = sorted([r for r in rows if r.get("score_at_30s") is not None and r.get("score_final") is not None],
                    key=lambda r: r["score_at_30s"])
    if len(scored) >= 20:
        q = len(scored) // 4
        lo, hi = median([r["score_final"] for r in scored[:q]]), median([r["score_final"] for r in scored[-q:]])
        idx = hi / lo if lo else None
    else: idx = None
    checks.append(check("snowball.index_top_vs_bottom_quartile", idx, idx is not None and idx <= T["snowball"]["snowball_index_max"]))
    checks.append(check("snowball.max_plates_time_frac", med(rows, "max_plates_time_frac"),
                        (med(rows, "max_plates_time_frac") if med(rows, "max_plates_time_frac") is not None else 9) <= T["snowball"]["max_plates_time_frac_max"]))
    checks.append(check("deaths.per_run_mean", mn(rows, "deaths"), (mn(rows, "deaths") or 9) <= T["deaths"]["deaths_per_run_mean_max"]))
    tot_d = sum(r["deaths"] or 0 for r in rows); top_d = sum(r["deaths_top_third"] or 0 for r in rows)
    share = top_d / tot_d if tot_d else None
    checks.append(check("deaths.top_third_share (risk real but not voiding)", share,
                        share is not None and T["deaths"]["top_third_death_share_min"] <= share <= T["deaths"]["top_third_death_share_max"],
                        f"{top_d:.0f}/{tot_d:.0f} deaths in top third"))
    checks.append(check("deaths.safe_survivor_mean", mn(safe, "deaths"),
                        mn(safe, "deaths") is not None and mn(safe, "deaths") <= T["deaths"]["safe_survivor_deaths_mean_max"]))
    checks.append(check("recovery.median_time_s", med(rows, "recovery_time_median_s"),
                        med(rows, "recovery_time_median_s") is not None and med(rows, "recovery_time_median_s") <= T["recovery"]["recovery_time_median_s_max"]))
    checks.append(check("recovery.success_30s", mn(rows, "recovery_success_30s"),
                        (mn(rows, "recovery_success_30s") or 0) >= T["recovery"]["recovery_success_30s_min"]))
    checks.append(check("score.extends_per_run_mean", mn(rows, "extends"),
                        mn(rows, "extends") is not None and mn(rows, "extends") <= T["score_extends"]["extends_per_run_mean_max"]))
    checks.append(check("score.completion_rate", mn(rows, "completed"),
                        (mn(rows, "completed") or 0) >= T["score_extends"]["completion_rate_min"]))
    if farm:
        loop_frac = mean([1.0 if (r["farm_self_sustaining_cycles"] or 0) > T["farm"]["self_sustaining_cycles_max"] else 0.0 for r in farm])
        checks.append(check("farm.runs_with_self_sustaining_loop_frac (HARD)", loop_frac,
                            loop_frac <= T["farm"]["runs_with_loop_frac_max"], f"n_farm={len(farm)}"))
        checks.append(check("farm.net_plates_per_cycle_median (HARD)", med(farm, "farm_net_plates_per_cycle"),
                            med(farm, "farm_net_plates_per_cycle") is not None and
                            med(farm, "farm_net_plates_per_cycle") <= T["farm"]["net_plates_per_cycle_median_max"]))
    else:
        checks.append(check("farm subtest present", None, False, "no farm_seeker rows: economy NOT cleared"))
    # per-gun guardrails
    for gun in sorted({r["gun"] for r in rows}):
        sub = [r for r in rows if r["gun"] == gun]
        checks.append(check(f"guardrail.{gun}.deaths_mean", mn(sub, "deaths"),
                            (mn(sub, "deaths") or 9) <= T["per_gun_guardrail"]["deaths_per_run_mean_max"], f"n={len(sub)}"))
        checks.append(check(f"guardrail.{gun}.completion", mn(sub, "completed"),
                            (mn(sub, "completed") or 0) >= T["per_gun_guardrail"]["completion_rate_min"], f"n={len(sub)}"))
    verdicts = [c["verdict"] for c in checks]
    verdict = "FAIL" if "FAIL" in verdicts else ("INSUFFICIENT_DATA" if "INSUFFICIENT_DATA" in verdicts else "PASS")
    return {"config": label, "n_runs": len(rows), "verdict": verdict, "checks": checks}

def analyze(rows, synthetic=False):
    seed_sets = sorted({r["seed_set"] for r in rows})
    report = {
        "thresholds_version": THRESHOLDS["version"], "n_rows": len(rows),
        "seed_sets_present": seed_sets,
        "evidence_status": ("SYNTHETIC SELF-TEST DATA -- NOT EVIDENCE" if synthetic else
                            "held-out confirm" if seed_sets == ["heldout"] else
                            "PROVISIONAL (tuning seeds; confirm on held-out before deciding)"),
        "per_cell": {}, "per_config": {}, "paired": {}, "verdicts": [],
    }
    cells = defaultdict(list)
    for r in rows: cells[(r["gun"], r["persona"], r["refund"], r["medals"], r["seed_set"])].append(r)
    for k, sub in sorted(cells.items(), key=lambda kv: str(kv[0])):
        report["per_cell"]["|".join(map(str, k))] = {"n": len(sub), "metrics": agg(sub)}
    configs = defaultdict(list)
    for r in rows:
        if r["persona"] != "farm_seeker": configs[(r["refund"], r["medals"])].append(r)
    farm_rows = [r for r in rows if r["persona"] == "farm_seeker"]
    for (refund, medals), sub in sorted(configs.items()):
        label = f"refund={refund:.2f} medals={medals}"
        report["per_config"][label] = {"n": len(sub), "metrics": agg(sub)}
        # farm rows for this refund join judgement for both medals settings
        # (plate economy is medal-independent; if that assumption is wrong, run farm x medals)
        judged = sub + [r for r in farm_rows if r["refund"] == refund]
        report["verdicts"].append(judge_config(judged, label))
    main_rows = [r for r in rows if r["persona"] != "farm_seeker"]  # adversarial overlay excluded from paired stats
    report["paired"]["refund_0.50_minus_0.35"] = paired_compare(main_rows, "refund", 0.35, 0.5, METRICS)
    report["paired"]["medals_on_minus_off"] = paired_compare(main_rows, "medals", 0, 1, METRICS)
    # paired inflation caps
    caps = []
    for name, factor, cap, mode in [
            ("refund 0.50 vs 0.35 score inflation", "refund_0.50_minus_0.35",
             THRESHOLDS["score_extends"]["refund050_vs_035_score_inflation_max"], "upper"),
            ("medals on vs off score delta (equivalence)", "medals_on_minus_off",
             THRESHOLDS["score_extends"]["medals_on_vs_off_score_delta_abs_max"], "abs")]:
        comp = report["paired"][factor]
        base = [r["score_final"] for r in rows if r.get("score_final") is not None and
                ((factor.startswith("refund") and r["refund"] == 0.35) or (factor.startswith("medals") and r["medals"] == 0))]
        diff = comp["metrics"].get("score_final", {}).get("mean_diff_b_minus_a")
        rel = diff / mean(base) if (diff is not None and base and mean(base)) else None
        ok = rel is not None and comp["n_pairs"] >= THRESHOLDS["min_pairs"] and \
            (rel <= cap if mode == "upper" else abs(rel) <= cap)
        caps.append({"check": name, "relative_delta": rel, "cap": cap, "n_pairs": comp["n_pairs"],
                     "verdict": "INSUFFICIENT_DATA" if rel is None or comp["n_pairs"] < THRESHOLDS["min_pairs"]
                                else ("PASS" if ok else "FAIL")})
    report["paired_caps"] = caps
    return report

def render_md(report):
    L = [f"# FEVER matrix report ({report['thresholds_version']})", "",
         f"**Evidence status: {report['evidence_status']}**  |  rows: {report['n_rows']}  |  seed sets: {', '.join(report['seed_sets_present'])}", ""]
    for v in report["verdicts"]:
        L += [f"## Config {v['config']} -- {v['verdict']} (n={v['n_runs']})", "",
              "| check | value | verdict | detail |", "|---|---|---|---|"]
        for c in v["checks"]:
            val = "—" if c["value"] is None else (f"{c['value']:.3f}" if isinstance(c["value"], float) else str(c["value"]))
            L.append(f"| {c['check']} | {val} | {c['verdict']} | {c['detail']} |")
        L.append("")
    L += ["## Paired caps", "", "| check | relative delta | cap | pairs | verdict |", "|---|---|---|---|---|"]
    for c in report["paired_caps"]:
        rel = "—" if c["relative_delta"] is None else f"{c['relative_delta']:+.1%}"
        L.append(f"| {c['check']} | {rel} | {c['cap']:.0%} | {c['n_pairs']} | {c['verdict']} |")
    for name, comp in report["paired"].items():
        L += ["", f"## Paired: {name} ({comp['n_pairs']} pairs, diff = b − a)", "",
              "| metric | mean diff | median diff | frac b>a | dz | Wilcoxon p (Holm) | 95% CI mean diff |",
              "|---|---|---|---|---|---|---|"]
        for m, s in comp["metrics"].items():
            ci = s["bootstrap_ci_mean_diff"]
            L.append(f"| {m} | {s['mean_diff_b_minus_a']:.3f} | {s['median_diff']:.3f} | {s['frac_pairs_b_gt_a']:.2f} | "
                     f"{'—' if s['cohen_dz'] is None else format(s['cohen_dz'], '.2f')} | "
                     f"{'—' if s['wilcoxon_p_holm'] is None else format(s['wilcoxon_p_holm'], '.4f')} | "
                     f"{'—' if not ci else f'[{ci[0]:.3f}, {ci[1]:.3f}]'} |")
    return "\n".join(L) + "\n"

def cmd_analyze(args):
    rows, problems = load_results(args.results)
    synthetic = any(str(r.get("synthetic", "")).lower() in ("1", "true", "yes") for r in rows) \
        or "synthetic" in os.path.basename(args.results).lower()
    if synthetic and not args.allow_synthetic:
        print("REFUSING: input looks SYNTHETIC. Re-run with --allow-synthetic for self-test only."); return 2
    if problems:
        print(f"SCHEMA PROBLEMS ({len(problems)}):"); [print("  " + p) for p in problems[:50]]
    report = analyze(rows, synthetic=synthetic)
    report["schema_problems"] = problems
    os.makedirs(os.path.dirname(args.out_prefix) or ".", exist_ok=True)
    with open(args.out_prefix + ".json", "w") as f: json.dump(report, f, indent=1)
    with open(args.out_prefix + ".md", "w") as f: f.write(render_md(report))
    print(render_md(report))
    print(f"Wrote {args.out_prefix}.json/.md")
    return 0

# --------------------------------------------------------------- self-test --
def synthetic_rows():
    """SYNTHETIC rows with KNOWN ground truth, for stats verification only.
    Construction: refund 0.50 adds exactly +1.0s greedy hold, +8% score;
    medals change score by 0. Deterministic noise via seeded RNG."""
    rng, rows = random.Random(7), []
    for gun, persona, refund, medals, seed in itertools.product(
            GUNS, CORE_PERSONAS, REFUNDS, MEDALS, TUNING_SEEDS):
        base_hold = {"greedy_holder": 4.0, "early_thrower": 1.0,
                     "safe_survivor": 1.5, "top_aggressor": 3.0}[persona]
        hold = base_hold + (1.0 if refund == 0.5 and persona == "greedy_holder" else 0.0) + rng.uniform(-0.2, 0.2)
        score = 100000 * (1.08 if refund == 0.5 else 1.0) + rng.uniform(-2000, 2000)
        deaths = {"greedy_holder": 1, "early_thrower": 1, "safe_survivor": 0, "top_aggressor": 2}[persona]
        rows.append({
            "run_id": run_id("synthetic", gun, persona, refund, medals, seed), "synthetic": 1,
            "gun": gun, "persona": persona, "refund": refund, "medals": medals,
            "seed": seed, "seed_set": "tuning",
            "tempted_time_s": hold * 5, "hold_duration_median_s": hold, "throws": 6,
            "top_third_time_frac": 0.3, "score_at_30s": score * 0.25, "score_final": score,
            "plates_uptime_frac": 0.5, "max_plates_time_frac": 0.1,
            "deaths": deaths, "deaths_top_third": deaths // 2 if deaths else 0,
            "recovery_time_median_s": 12.0, "recovery_success_30s": 0.9,
            "extends": 0, "completed": 1,
            "farm_net_plates_per_cycle": -2.0, "farm_self_sustaining_cycles": 0,
        })
    for gun, refund, seed in itertools.product(GUNS, REFUNDS, TUNING_SEEDS):
        r = dict(rows[0]); r.update(run_id=run_id("synthetic-farm", gun, "farm_seeker", refund, 0, seed),
                                    persona="farm_seeker", gun=gun, refund=refund, medals=0, seed=seed)
        rows.append(r)
    return rows

def cmd_self_test(args):
    fails = []
    def expect(name, cond, detail=""):
        print(f"  {'ok  ' if cond else 'FAIL'} {name} {detail}")
        if not cond: fails.append(name)
    print("SELF-TEST (synthetic data -- proves arithmetic, NOT game balance)")
    # hand-checkable primitives
    expect("mean/median", mean([1, 2, 3, 4]) == 2.5 and median([1, 2, 3, 4]) == 2.5)
    expect("sign test 9/10 positive", abs(sign_test_p([1]*9 + [-1]) - 0.021484375) < 1e-9,
           f"p={sign_test_p([1]*9 + [-1]):.6f} (exact 22/1024)")
    expect("wilcoxon all-positive n=20 tiny p", wilcoxon_p(list(range(1, 21))) < 0.001)
    expect("wilcoxon symmetric diffs p~1", wilcoxon_p([1, -1, 2, -2, 3, -3, 4, -4]) > 0.9)
    expect("holm monotone", holm({"a": 0.01, "b": 0.04}) == {"a": 0.02, "b": 0.04})
    ci = bootstrap_ci([1.0] * 20)
    expect("bootstrap CI of constant", ci == [1.0, 1.0], str(ci))
    # manifest arithmetic
    expect("full = 720", len(build_manifest("full")) == 720)
    expect("screen = 288", len(build_manifest("screen")) == 288)
    expect("medals = 288 (144 incremental)", len(build_manifest("medals")) == 288)
    expect("farm = 72", len(build_manifest("farm")) == 72)
    expect("confirm = 480 blocked", len(build_manifest("confirm")) == 480 and
           all(r["blocked_until"] for r in build_manifest("confirm")))
    # synthetic end-to-end: known effects must be recovered
    rows = synthetic_rows()
    rep = analyze(rows, synthetic=True)
    expect("synthetic labelled", "SYNTHETIC" in rep["evidence_status"])
    greedy = [r for r in rows if r["persona"] == "greedy_holder" and r["medals"] == 0]
    d_hold = mean([r["hold_duration_median_s"] for r in greedy if r["refund"] == 0.5]) - \
             mean([r["hold_duration_median_s"] for r in greedy if r["refund"] == 0.35])
    expect("recovers +1.0s greedy hold (refund .50)", abs(d_hold - 1.0) < 0.15, f"got {d_hold:.3f}")
    caps = {c["check"]: c for c in rep["paired_caps"]}
    expect("refund score inflation ~+8% PASSes 15% cap",
           caps["refund 0.50 vs 0.35 score inflation"]["verdict"] == "PASS",
           f"rel={caps['refund 0.50 vs 0.35 score inflation']['relative_delta']:+.3f}")
    expect("medals score delta ~0 PASSes equivalence",
           caps["medals on vs off score delta (equivalence)"]["verdict"] == "PASS",
           f"rel={caps['medals on vs off score delta (equivalence)']['relative_delta']:+.3f}")
    expect("paired refund pairs = 288 (6g x4p x2m x6s)", rep["paired"]["refund_0.50_minus_0.35"]["n_pairs"] == 288)
    expect("all synthetic configs judged", len(rep["verdicts"]) == 4 and
           all(v["verdict"] in ("PASS", "FAIL") for v in rep["verdicts"]),
           str([(v["config"], v["verdict"]) for v in rep["verdicts"]]))
    # negative control: farm loop must hard-fail
    poisoned = [dict(r) for r in rows]
    for r in poisoned:
        if r["persona"] == "farm_seeker" and r["refund"] == 0.5:
            r["farm_self_sustaining_cycles"] = 9; r["farm_net_plates_per_cycle"] = 1.0
    rep2 = analyze(poisoned, synthetic=True)
    bad = [v for v in rep2["verdicts"] if v["config"] == "refund=0.50 medals=0"][0]
    expect("farm loop hard-fails its config", bad["verdict"] == "FAIL" and
           any(c["check"].startswith("farm.") and c["verdict"] == "FAIL" for c in bad["checks"]))
    # write synthetic artifacts, clearly named
    os.makedirs(args.out_dir, exist_ok=True)
    with open(os.path.join(args.out_dir, "SYNTHETIC-selftest-results.json"), "w") as f:
        json.dump({"synthetic": True, "warning": "NOT EVIDENCE", "rows": rows}, f, indent=1)
    with open(os.path.join(args.out_dir, "SYNTHETIC-selftest-report.md"), "w") as f:
        f.write(render_md(rep))
    print(f"\n{'SELF-TEST PASSED' if not fails else 'SELF-TEST FAILED: ' + ', '.join(fails)} "
          f"({14 - len(fails)}/14 checks) -- synthetic only, not evidence.")
    return 1 if fails else 0

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    m = sub.add_parser("manifest"); m.add_argument("--stage", default="all",
                       choices=["full", "screen", "medals", "farm", "confirm", "all"])
    m.add_argument("--out-dir", default="out"); m.set_defaults(fn=cmd_manifest)
    a = sub.add_parser("analyze"); a.add_argument("results")
    a.add_argument("--out-prefix", default="out/report"); a.add_argument("--allow-synthetic", action="store_true")
    a.set_defaults(fn=cmd_analyze)
    s = sub.add_parser("self-test"); s.add_argument("--out-dir", default="out"); s.set_defaults(fn=cmd_self_test)
    args = p.parse_args()
    sys.exit(args.fn(args) or 0)

if __name__ == "__main__":
    main()
