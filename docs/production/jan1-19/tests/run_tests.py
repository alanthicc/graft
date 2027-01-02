#!/usr/bin/env python3
"""Static tests: validator fixtures + registry/manifest consistency. Stdlib only."""
import glob
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = []


def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + (f" {detail}" if detail and not cond else ""))
    if not cond:
        fails.append(name)


def run_validator(path):
    r = subprocess.run([sys.executable, f"{ROOT}/tools/validate_manifest.py", path],
                       capture_output=True, text=True)
    return r.returncode, r.stdout


# Valid instance + fixture copy must pass and be identical.
rc, out = run_validator(f"{ROOT}/manifest/gunship.asset.json")
check("gunship manifest valid", rc == 0 and "VALID" in out, out)
a = open(f"{ROOT}/manifest/gunship.asset.json").read()
b = open(f"{ROOT}/fixtures/valid/gunship.asset.json").read()
check("valid fixture matches manifest", a == b)

# Every invalid fixture fails with its expected code.
expected = json.load(open(f"{ROOT}/fixtures/invalid/expected.json"))
for name, code in sorted(expected.items()):
    rc, out = run_validator(f"{ROOT}/fixtures/invalid/{name}.json")
    check(f"invalid {name}", rc == 1 and code in out, out)

# Registry consistency: hashes, exemplar/master/runtime separation.
reg = json.load(open(f"{ROOT}/manifest/approved-artwork.registry.json"))
ids = [e["id"] for e in reg["entries"]]
check("registry ids unique", len(ids) == len(set(ids)))
vis = [e for e in reg["entries"] if e["id"].startswith("VIS-")]
check("eight exemplars", len(vis) == 8)
check("exemplars not production", all("exemplar" in e["status"] for e in vis))
check("exemplar sha256 present", all(len(e.get("sha256", "")) == 64 for e in vis))
gun = next(e for e in reg["entries"] if e["id"] == "HO-GUNSHIP-01")
check("gunship master concept-approved, not playable",
      gun["gate"] == "decomposition" and gun["playable_approved"] is False)
man = json.load(open(f"{ROOT}/manifest/gunship.asset.json"))
check("manifest blob matches registry",
      man["silhouette_lock"]["source_blob_sha"] == gun["blob"])
check("manifest gate decomposition, playable not approved",
      man["gate"] == "decomposition" and man["approval"]["playable"]["status"] == "not_approved")
# Exact runtime values spot-checks (stage.gd / gunship.json).
hull = next(h for h in man["hitboxes"] if h["component"] == "hull")
check("hull hitboxes exact", hull["circles"] == [[0, -27, 60], [0, 33, 45], [0, 81, 22.5]])
check("armor bands exact",
      man["damage_states"][0]["band_thresholds"] == [7, 13, 19, 25, 31, 37, 43, 49])
check("pilot storm honestly not ready", man["pilot_readiness"]["detachable_weapon_storm"] is False)
check("all json parses", all(json.load(open(p)) is not None
      for p in glob.glob(f"{ROOT}/**/*.json", recursive=True)))

print(f"\n{len(fails)} failure(s)")
sys.exit(1 if fails else 0)
