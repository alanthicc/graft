#!/usr/bin/env python3
"""M1 executable Split Shell acceptance (#17 7935047546).

Static registration audit + runtime trace verifier. No art edits, no Godot.
Usage:
  split_shell_acceptance.py --self-test
  split_shell_acceptance.py --registration PATH/registration.json
  split_shell_acceptance.py --trace PATH/trace.json
Trace format: {"events":[{"case":"half-death","side":"L","dart_after_death":0}, ...]}
Exit 0 pass, 1 fail with named items.
"""
import argparse, json, sys, os

SPEC = json.load(open(os.path.join(os.path.dirname(__file__), "split_shell_spec.json")))
C = SPEC["contract"]

def check_registration(reg):
    fails, notes = [], []
    if reg.get("legacyFrame") != C["legacy_frame"]:
        fails.append(f"legacyFrame {reg.get('legacyFrame')} != {C['legacy_frame']}")
    slide = C["slide_px"]
    if reg.get("frame") != [C["legacy_frame"][0] + 2 * slide, C["legacy_frame"][1]]:
        fails.append(f"frame {reg.get('frame')} != legacy+2*slide")
    if reg.get("pivot") != [reg["frame"][0] // 2, reg["frame"][1] // 2]:
        fails.append(f"pivot {reg.get('pivot')} not frame centre")
    if reg.get("plateCountPerHalf") != C["plates_per_half"]:
        fails.append("plateCountPerHalf != 15")
    # Frame consistency: body/emitters either all legacy or all expanded (+slide x)
    body_x = reg["body"][0]
    legacy = body_x == C["legacy_frame"][0] // 2
    expanded = body_x == reg["pivot"][0]
    if not (legacy or expanded):
        fails.append(f"body x {body_x} neither legacy centre nor pivot")
    off = slide if expanded else 0
    exp = {"ring": C["emitters_legacy"]["ring"], "nose": C["emitters_legacy"]["spray_muzzle"],
           "dartPorts": [C["emitters_legacy"]["dart_L"], C["emitters_legacy"]["dart_R"]],
           "fixedOrbs": C["emitters_legacy"]["orbs"]}
    for k, v in exp.items():
        want = [[p[0] + off, p[1]] for p in v] if isinstance(v[0], list) else [v[0] + off, v[1]]
        if reg.get(k) != want:
            fails.append(f"{k} {reg.get(k)} != contract {want} ({'expanded' if expanded else 'legacy'} frame)")
    if reg["body"][2] != C["hit"]["hull_r"]:
        fails.append("body radius != hull hit r34")
    for hc in reg.get("halfCenters", []):
        if hc[2] != C["hit"]["half_r"]:
            fails.append(f"halfCentre {hc} radius != r22")
    if len(reg.get("halfCenters", [])) != 2:
        fails.append("halfCenters must be exactly 2")
    else:
        mid = (reg["halfCenters"][0][0] + reg["halfCenters"][1][0]) / 2
        if mid != body_x:
            fails.append(f"halfCenters midpoint {mid} != body x {body_x} (asymmetric halves)")
    notes.append(f"frame={'expanded' if expanded else 'legacy'}; integrator offset x=+{slide if legacy else 0} when drawing on expanded canvas")
    return fails, notes

def check_trace(trace):
    fails = []
    seen = {e.get("case") for e in trace.get("events", [])}
    for case in SPEC["runtime_cases"]:
        if case["id"] not in seen:
            fails.append(f"missing runtime case {case['id']}")
    for e in trace.get("events", []):
        if e.get("case") == "half-death" and e.get("dart_after_death", 0):
            fails.append("half-death: broken half fired darts after death")
        if e.get("case") == "plate-order" and e.get("plates_by_damage", 0) > 14:
            fails.append("plate-order: >14 plates by damage (15th is death-only)")
        if e.get("case") == "open-rejoin" and e.get("slide_px") not in (None, 18):
            fails.append(f"open-rejoin: slide {e.get('slide_px')} != 18")
    return fails

def self_test():
    reg = SPEC["registration_v4"]
    f, n = check_registration(reg)
    assert not f, f"v4 registration should pass: {f}"
    bad = json.loads(json.dumps(reg)); bad["ring"] = [80, 36]  # expanded ring, legacy body = mixed frame
    f, _ = check_registration(bad); assert f, "mixed-frame ring must fail"
    bad2 = json.loads(json.dumps(reg)); bad2["halfCenters"][0][0] = 25
    f, _ = check_registration(bad2); assert f, "asymmetric halves must fail"
    good_trace = {"events": [{"case": c["id"]} for c in SPEC["runtime_cases"]]}
    assert not check_trace(good_trace)
    bad_trace = {"events": [{"case": "half-death", "dart_after_death": 2}]}
    assert check_trace(bad_trace), "dart after death / missing cases must fail"
    print("self-test OK: v4 registration passes (legacy frame, +18 integrator offset), mixed-frame/asymmetry/dart-after-death negatives fail")
    print("notes:", n)
    return 0

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--registration"); ap.add_argument("--trace"); a = ap.parse_args()
    if a.self_test: sys.exit(self_test())
    fails = []
    if a.registration:
        f, n = check_registration(json.load(open(a.registration))); fails += f; print("\n".join(n))
    if a.trace: fails += check_trace(json.load(open(a.trace)))
    if fails:
        print("FAIL:"); [print(" -", x) for x in fails]; sys.exit(1)
    print("PASS")
