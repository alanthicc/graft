#!/usr/bin/env python3
"""HO-10 first-time playtest triage (M3).

Reads observer sheets (JSON list, schema in playtest_spec.json) and ranks
issues by frequency x severity discounted by fix cost. Observation quotes
stay attached: an issue with no quote is reported unranked, never ranked.
Concept comprehension 0/1/2 per player; a concept scoring 0 for >= half
the players is flagged as a teaching failure candidate.

Usage:
  playtest_triage.py --self-test
  playtest_triage.py sheets.json [--json]
"""
import json
import sys

CONCEPTS = ["pink", "red", "core_lethal", "focus", "plates",
            "release_hold", "infection", "bounties"]


def triage(sheets):
    n = len(sheets)
    issues = {}
    for s in sheets:
        for it in s.get("issues", []):
            key = it["id"]
            e = issues.setdefault(key, {"id": key, "players": 0,
                                        "severity": 0, "cost": it.get("cost", 2),
                                        "quotes": []})
            e["players"] += 1
            e["severity"] = max(e["severity"], it.get("severity", 0))
            e["cost"] = min(e["cost"], it.get("cost", 2))
            if it.get("quote"):
                e["quotes"].append(it["quote"])
    ranked, unranked, parked = [], [], []
    for e in issues.values():
        if not e["quotes"]:
            unranked.append(e)
        elif e["players"] >= 2 or e["severity"] >= 3:
            e["score"] = round(e["players"] * e["severity"] / e["cost"], 2)
            ranked.append(e)
        else:
            parked.append(e)
    ranked.sort(key=lambda e: (-e["score"], e["id"]))
    concepts = {}
    for c in CONCEPTS:
        scores = [s.get("concepts", {}).get(c) for s in sheets]
        scores = [x for x in scores if x is not None]
        zeros = sum(1 for x in scores if x == 0)
        concepts[c] = {"n": len(scores), "zeros": zeros,
                       "mean": round(sum(scores) / len(scores), 2) if scores else None,
                       "teaching_failure": bool(scores) and zeros * 2 >= len(scores)}
    replay = sum(1 for s in sheets if s.get("would_replay"))
    return {"players": n, "ranked": ranked, "unranked_no_quote": unranked,
            "parked_single_taste": parked, "concepts": concepts,
            "would_replay": replay}


def report(r):
    lines = [f"players={r['players']} would_replay={r['would_replay']}"]
    for e in r["ranked"]:
        lines.append(f"RANK {e['score']:>5} {e['id']} players={e['players']} "
                     f"sev={e['severity']} cost={e['cost']} e.g. \"{e['quotes'][0]}\"")
    for e in r["unranked_no_quote"]:
        lines.append(f"UNRANKED (no quote) {e['id']}")
    for e in r["parked_single_taste"]:
        lines.append(f"PARKED (single, sev<3) {e['id']}")
    for c, v in r["concepts"].items():
        flag = " TEACHING-FAILURE-CANDIDATE" if v["teaching_failure"] else ""
        lines.append(f"concept {c}: mean={v['mean']} zeros={v['zeros']}/{v['n']}{flag}")
    return "\n".join(lines)


def self_test():
    sheets = [
        {"player": "a", "would_replay": True,
         "concepts": {"pink": 0, "red": 1, "focus": 2, "infection": 0},
         "issues": [{"id": "pink-meaning", "severity": 3, "cost": 1,
                     "quote": "pink ones heal me, right?"},
                    {"id": "music-taste", "severity": 0, "cost": 3,
                     "quote": "guitars too much"}]},
        {"player": "b", "would_replay": False,
         "concepts": {"pink": 0, "red": 2, "focus": 1, "infection": 1},
         "issues": [{"id": "pink-meaning", "severity": 2, "cost": 1,
                     "quote": "I flew into pink on purpose"},
                    {"id": "no-quote-issue", "severity": 3, "cost": 1}]},
        {"player": "c", "would_replay": True,
         "concepts": {"pink": 2, "red": 2, "focus": 2, "infection": 0},
         "issues": [{"id": "release-hold", "severity": 3, "cost": 2,
                     "quote": "never knew holding throws all"}]},
    ]
    r = triage(sheets)
    assert [e["id"] for e in r["ranked"]] == ["pink-meaning", "release-hold"], r
    assert r["ranked"][0]["score"] == 6.0
    assert [e["id"] for e in r["unranked_no_quote"]] == ["no-quote-issue"]
    assert [e["id"] for e in r["parked_single_taste"]] == ["music-taste"]
    assert r["concepts"]["pink"]["teaching_failure"] is True
    assert r["concepts"]["red"]["teaching_failure"] is False
    assert r["concepts"]["infection"]["teaching_failure"] is True
    assert r["would_replay"] == 2
    assert triage([])["players"] == 0
    print("playtest_triage self-test PASS")
    print(report(r))


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        self_test()
    elif len(sys.argv) > 1:
        with open(sys.argv[1]) as f:
            result = triage(json.load(f))
        print(json.dumps(result, indent=1) if "--json" in sys.argv
              else report(result))
    else:
        print(__doc__)
        sys.exit(2)
