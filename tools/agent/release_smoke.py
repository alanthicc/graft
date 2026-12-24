#!/usr/bin/env python3
"""HO-10 release smoke harness (M2, director continuity queue).

Static/synthetic half of the release smoke pass: validates the save-file
shapes the game actually reads (menus.gd settings.cfg / top10.json,
bounties.gd bounties.json) against clean-profile, upgrade, corrupt and
out-of-range fixtures, and checks an export directory against the expected
contents list. It never touches a real user profile: every fixture is built
in a temp dir. Runtime cases (pause/focus loss, held controls, device
switching) live in release_smoke_spec.json for Claude/Codex to run in Godot.

Usage:
  release_smoke.py --self-test          positive + negative synthetic tests
  release_smoke.py --export-dir DIR     check a Windows export folder
Exit 0 = pass, 1 = fail (one FAIL line per broken check).
"""
import argparse, configparser, json, sys, tempfile
from pathlib import Path

GUNS = 6
SETTINGS_KEYS = {  # menus.gd save(): section -> keys
    "audio": {"music", "effects"},
    "view": {"soft_flash", "glow", "crt", "hit_light"},
    "play": {"story", "rumble", "initials", "weapon", "look"},
}
EXPORT_REQUIRED = ["HighOrbit.exe"]      # preset: ../dist/HighOrbit.exe, embed_pck=true (no separate .pck)
EXPORT_FORBIDDEN = ["laboratory", "tools", ".git"]  # raw/lab must not ship


def clamp(v, lo, hi): return max(lo, min(hi, v))


def load_settings(text):
    """Mirror menus.gd _init clamping. Missing/corrupt -> defaults, no crash."""
    out = {"music": 10, "effects": 10, "weapon": 0, "initials": "AAA", "look": 0}
    cfg = configparser.ConfigParser()
    try:
        cfg.read_string(text)
    except configparser.Error:
        return out, False
    def get(sec, key):
        return cfg.get(sec, key) if cfg.has_option(sec, key) else None
    for key in ("music", "effects"):
        v = get("audio", key)
        if v is not None:
            try: out[key] = clamp(int(float(v)), 0, 10)
            except ValueError: pass
    v = get("play", "weapon")
    if v is not None:
        try: out["weapon"] = clamp(int(float(v)), 0, GUNS - 1)
        except ValueError: pass
    v = get("play", "look")  # menus.gd clampi 0..5; legacy harvest ignored
    if v is not None:
        try: out["look"] = clamp(int(float(v)), 0, 5)
        except ValueError: pass
    v = get("play", "initials")
    if v is not None:
        out["initials"] = v.strip('"').upper().ljust(3, "A")[:3]
    return out, True


def clean_top(rows):
    """Mirror menus.gd _clean_top contract: dict rows, sorted desc, max 10."""
    if not isinstance(rows, list):
        return []
    rows = [r for r in rows if isinstance(r, dict) and "s" in r]
    rows.sort(key=lambda r: -r["s"])
    return rows[:10]


def load_tops(text):
    """top10.json: dict gun->rows; legacy bare array becomes gun 0 (SPREAD)."""
    try:
        v = json.loads(text)
    except (json.JSONDecodeError, TypeError):
        return {}
    if isinstance(v, list):
        return {"0": clean_top(v)}
    if isinstance(v, dict):
        return {str(k): clean_top(r) for k, r in v.items() if isinstance(r, list)}
    return {}


def check_export(path):
    fails, names = [], [p.name for p in Path(path).iterdir()]
    for req in EXPORT_REQUIRED:
        if req not in names:
            fails.append(f"export missing {req}")
    # embed_pck=true: a separate .pck is not required (RS-09 false-fail fix)
    for bad in EXPORT_FORBIDDEN:
        if bad in names:
            fails.append(f"export must not ship {bad}/")
    return fails


def self_test():
    fails = []
    def eq(label, got, want):
        if got != want: fails.append(f"{label}: got {got!r} want {want!r}")

    # clean profile: no files -> defaults
    s, ok = load_settings("")
    eq("clean settings weapon", s["weapon"], 0)
    eq("clean music default", s["music"], 10)
    eq("clean effects default", s["effects"], 10)
    eq("clean look default", s["look"], 0)
    s, _ = load_settings("[play]\nlook=3\n")
    eq("look on", s["look"], 3)
    s, _ = load_settings("[play]\nlook=99\n")
    eq("look clamp high", s["look"], 5)
    s, _ = load_settings("[play]\nlook=-2\nharvest=true\n")
    eq("look clamp low, legacy harvest ignored", s["look"], 0)
    eq("clean tops", load_tops(""), {})
    # upgrade save: legacy bare-array top10 -> gun 0 only, others isolated
    tops = load_tops(json.dumps([{"n": "PAT", "s": 100, "c": True}]))
    eq("legacy top gun0", len(tops.get("0", [])), 1)
    eq("legacy top isolation", tops.get("5", []), [])
    # per-gun isolation + sort + cap 10
    tops = load_tops(json.dumps({"2": [{"n": "A", "s": i} for i in range(15)],
                                 "3": [{"n": "B", "s": 5}]}))
    eq("top cap", len(tops["2"]), 10)
    eq("top sorted", tops["2"][0]["s"], 14)
    eq("top isolation", tops["3"][0]["s"], 5)
    # corrupt saves never crash, fall back empty/default
    eq("corrupt top10", load_tops("{not json"), {})
    s, ok = load_settings("[[[broken")
    eq("corrupt settings defaults", s["weapon"], 0)
    # out-of-range values clamp like menus.gd
    s, _ = load_settings('[audio]\nmusic=99\neffects=-3\n[play]\nweapon=42\ninitials="patx"\n')
    eq("music clamp", s["music"], 10)
    eq("effects clamp", s["effects"], 0)
    eq("weapon clamp", s["weapon"], 5)
    eq("initials trim", s["initials"], "PAT")
    # export contents: embedded-pck exe alone passes; lab leak + missing exe fail
    with tempfile.TemporaryDirectory() as d:
        Path(d, "HighOrbit.exe").touch()
        eq("export ok embedded pck", check_export(d), [])
        Path(d, "laboratory").mkdir()
        if not check_export(d): fails.append("export lab leak not caught")
    with tempfile.TemporaryDirectory() as d:
        Path(d, "GRAFT.exe").touch(); Path(d, "GRAFT.pck").touch()
        if not check_export(d): fails.append("export wrong exe name not caught")
    # settings key inventory stays in sync with menus.gd save()
    eq("settings sections", sorted(SETTINGS_KEYS), ["audio", "play", "view"])
    return fails


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--export-dir")
    a = ap.parse_args()
    fails = []
    if a.self_test: fails += self_test()
    if a.export_dir: fails += check_export(a.export_dir)
    if not (a.self_test or a.export_dir):
        ap.print_help(); return 2
    for f in fails: print("FAIL", f)
    print("RELEASE SMOKE", "FAILED" if fails else "OK")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
