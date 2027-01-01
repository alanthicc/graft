#!/usr/bin/env python3
"""Static validator for graft.asset/1 manifests (stdlib only).

Checks what JSON Schema cannot: cross-references, approval evidence,
detachable-weapon emission stop, sheet divisibility, pink/red semantics,
explicit irrelevant fields. Exit 0 = valid, 1 = errors printed one per line
with stable codes (fixtures assert on codes).
"""
import json
import re
import sys

GATES = ["brief", "concept", "concept-approved", "decomposition",
         "implementation", "validation", "playable-review", "accepted", "blocked"]
COMPAT = {"pink_graftable", "red_ungraftable"}
FAMILIES = {"conventional", "biological", "hybrid", "incomprehensible"}
REQUIRED = ["schema_version", "asset_id", "gate", "approval", "silhouette_lock",
            "coordinate_space", "components", "layers", "emitters", "hitboxes",
            "motion", "damage_states", "audio", "export", "irrelevant_fields"]


def validate(m):
    e = []
    for k in REQUIRED:
        if k not in m:
            e.append(f"E_MISSING_FIELD {k}")
    if e:
        return e
    if m["schema_version"] != "graft.asset/1":
        e.append("E_SCHEMA_VERSION")
    if m["gate"] not in GATES:
        e.append(f"E_GATE {m['gate']}")
    # Approvals: only Pat, evidence required, concept != playable.
    for kind in ("concept", "playable"):
        a = m["approval"].get(kind, {})
        if a.get("status") == "approved":
            if a.get("by") != "Pat":
                e.append(f"E_APPROVAL_NOT_PAT {kind}")
            if not a.get("evidence"):
                e.append(f"E_APPROVAL_NO_EVIDENCE {kind}")
    gate_i = GATES.index(m["gate"]) if m["gate"] in GATES else -1
    if gate_i >= GATES.index("decomposition") and \
            m["approval"].get("concept", {}).get("status") != "approved":
        e.append("E_GATE_WITHOUT_CONCEPT_APPROVAL")
    if m["gate"] == "accepted" and \
            m["approval"].get("playable", {}).get("status") != "approved":
        e.append("E_ACCEPTED_WITHOUT_PLAYABLE_APPROVAL")
    # Silhouette lock.
    sl = m["silhouette_lock"]
    if sl.get("redesign") is not False:
        e.append("E_REDESIGN_NOT_FALSE")
    if not re.fullmatch(r"[0-9a-f]{40}", str(sl.get("source_blob_sha", ""))):
        e.append("E_SOURCE_BLOB_SHA")
    # Components / emitters / hitboxes cross-reference.
    comp = {c["id"]: c for c in m["components"]}
    if len(comp) != len(m["components"]):
        e.append("E_DUPLICATE_COMPONENT")
    emitter_ids = set()
    for em in m["emitters"]:
        emitter_ids.add(em["id"])
        if em.get("component") not in comp:
            e.append(f"E_EMITTER_UNKNOWN_COMPONENT {em['id']}")
        if em.get("compatibility") not in COMPAT:
            e.append(f"E_EMITTER_COMPATIBILITY {em['id']}")
        if em.get("family") not in FAMILIES:
            e.append(f"E_EMITTER_FAMILY {em['id']}")
        # Red must never be graftable: compatibility is the single source.
        if em.get("graftable") is True and em.get("compatibility") == "red_ungraftable":
            e.append(f"E_RED_GRAFTABLE {em['id']}")
    for hb in m["hitboxes"]:
        if hb.get("component") not in comp:
            e.append(f"E_HITBOX_UNKNOWN_COMPONENT {hb.get('component')}")
        for c in hb.get("circles", []):
            if len(c) != 3 or c[2] <= 0:
                e.append(f"E_HITBOX_CIRCLE {hb.get('component')}")
    # Detachable weapons must stop future emissions and drop harmless debris.
    for c in m["components"]:
        if c.get("role") == "detachable_weapon":
            od = c.get("on_destroy", {})
            stops = od.get("stops_future_emissions", [])
            if not stops:
                e.append(f"E_DETACHABLE_NO_EMISSION_STOP {c['id']}")
            for s in stops:
                if s not in emitter_ids:
                    e.append(f"E_DETACHABLE_UNKNOWN_EMITTER {c['id']} {s}")
            if od.get("debris_harmless") is not True:
                e.append(f"E_DEBRIS_NOT_HARMLESS {c['id']}")
    # Layers: unique order, sheet divisibility.
    orders = [l["order"] for l in m["layers"]]
    if len(set(orders)) != len(orders):
        e.append("E_LAYER_ORDER_DUPLICATE")
    for l in m["layers"]:
        if "sheet_size" in l and "cell_size" in l:
            sw, sh = l["sheet_size"]; cw, ch = l["cell_size"]
            if sw % cw or sh % ch:
                e.append(f"E_SHEET_NOT_DIVISIBLE {l['id']}")
    # Pivots inside cell (rel. centre, half-cell bound).
    cw, ch = m["coordinate_space"]["cell_size"]
    for c in m["components"]:
        for p in ([c["pivot"]] if "pivot" in c else c.get("pivots", [])):
            if abs(p[0]) > cw / 2 + 60 or abs(p[1]) > ch / 2 + 60:
                e.append(f"E_PIVOT_OUTSIDE_CELL {c['id']}")
    # Irrelevant fields must be explicit with reasons.
    for f in m["irrelevant_fields"]:
        if f.get("status") != "not_applicable" or not f.get("reason"):
            e.append(f"E_IRRELEVANT_FIELD_UNMARKED {f.get('field')}")
    # Damage debris harmless by default.
    for d in m["damage_states"]:
        fd = d.get("falling_debris")
        if fd and fd.get("harmless") is not True and not fd.get("telegraph"):
            e.append(f"E_DAMAGE_DEBRIS_HAZARD_UNTELEGRAPHED {d['id']}")
    return e


def main(argv):
    if len(argv) != 2:
        print("usage: validate_manifest.py <manifest.json>")
        return 2
    with open(argv[1]) as fh:
        m = json.load(fh)
    errors = validate(m)
    for err in errors:
        print(err)
    print("VALID" if not errors else f"INVALID {len(errors)} error(s)")
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
