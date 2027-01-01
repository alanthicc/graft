"""Read-only production handoff gate. Python 3.10+, standard library only."""
import argparse
import hashlib
import json
import math
from pathlib import Path, PurePosixPath
import re
import struct
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
GATES = "brief concept concept-approved decomposition implementation validation playable-review accepted blocked".split()
KEY = re.compile(r"[a-zA-Z0-9_-]+")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"duplicate property {key}")
        result[key] = value
    return result


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)


def fields(obj, names):
    require(isinstance(obj, dict), "expected an object")
    for name in names.split():
        require(name in obj and obj[name] not in (None, "", [], {}), f"missing {name}")


def number(n):
    return type(n) in (float, int) and math.isfinite(n)


def point(pair, label):
    require(isinstance(pair, list) and len(pair) == 2 and all(map(number, pair)), f"bad {label}")


def identifier(name):
    require(isinstance(name, str) and KEY.fullmatch(name), f"bad identifier {name!r}")


def source_blob(commit, path):
    require(re.fullmatch("[0-9a-f]{40}", commit), "need full source commit")
    require(not PurePosixPath(path).is_absolute() and ".." not in path.split("/") and
            re.fullmatch(r"[a-zA-Z0-9._/ -]+", path), "unsafe source path")
    result = subprocess.run(["git", "show", commit + ":" + path], cwd=ROOT,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    require(result.returncode == 0, f"missing reference: fetch {commit} ({path})")
    return result.stdout


def sprite(key, atlas):
    identifier(key)
    fields(atlas, key)
    item = atlas[key]
    fields(item, "w h px py")
    require(all(number(item[k]) for k in ("w","h","px","py")), f"{key}: invalid metadata")
    path = ROOT / "godot/art" / (key + ".png")
    with path.open("rb") as f:
        header = f.read(24)
    require(header[:8] == b"\x89PNG\r\n\x1a\n" and header[12:16] == b"IHDR", f"{key}: invalid PNG")
    require(struct.unpack(">II", header[16:24]) == (item["w"], item["h"]), f"{key}: dimensions differ")
    return item


def validate(record, atlas, blob=source_blob):
    fields(record, "schema id issue gate owner next source layers motion damage audio evidence")
    require(record["schema"] == "graft.asset/1", "unknown schema")
    identifier(record["id"])
    require(type(record["issue"]) is int and record["issue"] > 0, "invalid issue")
    require(record["gate"] in GATES, "unknown gate")
    for key in ("owner", "next", "audio", "motion"):
        require(isinstance(record[key], str) and record[key].strip(), "invalid " + key)
    ref = record["source"]
    fields(ref, "commit path sha256 approval")
    approved = blob(ref["commit"], ref["path"])
    require(hashlib.sha256(approved).hexdigest() == ref["sha256"], "master hash mismatch")
    fields(ref["approval"], "path quote")
    evidence = ref["approval"]
    require(evidence["quote"].strip() and evidence["quote"] in
            blob(ref["commit"], evidence["path"]).decode("utf-8"), "approval citation missing")
    # Validate evidence presence only. Pat is the only person who can grant a gate.
    fields(record["evidence"], "issue reference")
    if record["gate"] in ("playable-review", "accepted"):
        fields(record["evidence"], "build tests")
    if record["gate"] == "accepted":
        fields(record["evidence"], "pat_playable")
        require(re.fullmatch(r"https://github.com/[^/]+/[^/]+/issues/\d+#issuecomment-\d+",
                             record["evidence"]["pat_playable"]), "need Pat's issue comment")
    damage = record["damage"]
    fields(damage, "mode")
    require(damage["mode"] in ("none","cosmetic","functional","hybrid"), "invalid damage mode")
    if damage["mode"] in ("functional", "hybrid"):
        fields(damage, "detachable future_fire debris")
        require(damage["debris"] == "harmless" or damage.get("telegraph"), "unannounced hazardous debris")
    layers = record["layers"]
    require(isinstance(layers, list), "layers must be an array")
    parents = {}
    for layer in layers:
        fields(layer, "id sprite pivot cell")
        name = layer["id"]
        identifier(name)
        require(name not in parents, f"duplicate layer {name}")
        for key in ("parent","sockets","collision","emitters"):
            require(key in layer, f"{name}: declare {key} explicitly")
        parents[name] = layer["parent"]
        item = sprite(layer["sprite"], atlas)
        cell = layer["cell"]
        point(cell, "cell")
        require(all(int(v) == v and v > 0 and item[k] % v == 0
                    for v,k in zip(cell, ("w","h"))), f"{name}: bad sheet grid")
        if "grid" in layer:
            point(layer["grid"], "grid")
            require(all(n * size == item[k] for n,size,k in zip(layer["grid"],cell,("w","h"))), f"{name}: grid mismatch")
        point(layer["pivot"], "pivot")
        require(all(0 <= v <= limit for v,limit in zip(layer["pivot"],cell)), f"{name}: outside pivot")
        require(isinstance(layer["sockets"], dict), "sockets must be a map")
        for key, xy in layer["sockets"].items():
            identifier(key)
            point(xy, key)
            require(all(0 <= v <= lim for v,lim in zip(xy,cell)), f"{name}: outside socket")
        require(isinstance(layer["collision"], list), "collision must be an array")
        for circle in layer["collision"]:
            require(isinstance(circle, list) and len(circle)==3 and all(map(number,circle))
                    and circle[2]>0, f"{name}: bad collision circle")
        require(isinstance(layer["emitters"], list), "emitters must be an array")
        for emitter in layer["emitters"]:
            fields(emitter, "socket compatibility")
            require(emitter["socket"] in layer["sockets"], f"{name}: missing emitter socket")
            require(emitter["compatibility"] in ("pink","red"), "unknown compatibility")
    require(list(parents.values()).count(None)==1, "expected one root")
    for name in parents:
        seen = set()
        while name is not None:
            require(name in parents and name not in seen, f"missing or cyclic parent: {name}")
            seen.add(name)
            name = parents[name]
    for layer in layers:
        if "mount" in layer:
            parent = next((x for x in layers if x["id"] == layer["parent"]), None)
            require(parent and layer["mount"] in parent["sockets"], "unknown mount")
    for name in damage.get("detachable", []):
        require(name in parents and parents[name] is not None, f"bad detachable: {name}")
    if record["id"] == "ho-gunship-runtime-baseline":
        # MG uses legacy 114x160 art units, prior to the 1.5 combat scale.
        gun = read(ROOT/"godot/data/gunship.json")
        by_id = {layer["id"]:layer for layer in layers}
        hull = by_id["hull"]["sockets"]
        for key, values in [(["left","right"],gun["sockets"]), (["port1","port2","port3"],gun["ports"])]:
            require([hull[k] for k in key] == values, "legacy socket drift")
        for name in ("left","right"):
            expected = [round(a+b, 3) for a,b in zip(hull[name],gun["muz"]["o"][3])]
            require(by_id[name]["sockets"]["muzzle"]==expected, "legacy muzzle drift")
    return len(parents)


def audit(atlas):
    # Compatibility report: old aliases can be computed at runtime and have no loose PNG.
    missing = sorted(k for k in atlas if not (ROOT/"godot/art"/(k+".png")).is_file())
    gun = read(ROOT/"godot/data/gunship.json")
    for socket in gun["sockets"] + gun["ports"]:
        point(socket, "gunship socket")
    for state in gun["muz"].values():
        for xy in state:
            point(xy, "muzzle")
    return dict(sprite_entries=len(atlas), without_loose_png=missing, sockets=gun["sockets"],
                ports=gun["ports"], muzzle_states=sorted(gun["muz"]),
                provenance="docs/provenance-register.md")


def crosscheck(record, atlas):
    """Join Muse's decomposition to the pinned Godot file versions without copying artwork."""
    fields(record, "schema_version runtime_reference silhouette_lock layers components")
    require(record["schema_version"] == "graft.asset/1", "unsupported decomposition")
    ref = record["runtime_reference"]
    fields(ref, "commit files")
    require(re.fullmatch("[0-9a-f]{40}", ref["commit"]), "invalid runtime commit")
    fields(ref["files"], "stage storm anchors art_manifest lean timeline")
    for entry in ref["files"].values():
        name, oid = entry.rsplit("@", 1)
        path = Path(name)
        require(name.startswith("godot/") and not path.is_absolute() and ".." not in path.parts
                and re.fullmatch(r"[a-zA-Z0-9._/-]+", name)
                and (ROOT/path).resolve().is_relative_to((ROOT/"godot").resolve()), "unsafe runtime path")
        expected = subprocess.check_output(["git","rev-parse",ref["commit"]+":"+name],cwd=ROOT,text=True)
        require(expected.strip()==oid, "wrong dependency blob: "+name)
        current = subprocess.check_output(["git","hash-object","--path="+name,name],cwd=ROOT,text=True)
        require(current.strip()==oid, "runtime drift: "+name)
    lock=record["silhouette_lock"]
    sha=read(ROOT/"godot/data/assets/ho-gunship-runtime-baseline.json")["source"]
    image=source_blob(sha["commit"],sha["path"])
    require(len(image)==lock["source_bytes"] and not lock["redesign"], "source changed")
    oid=subprocess.check_output(["git","rev-parse",sha["commit"]+":"+sha["path"]],cwd=ROOT,text=True)
    require(oid.strip()==lock["source_blob_sha"], "master blob mismatch")
    count=0
    for layer in record["layers"]:
        if layer["kind"]!="sheet":
            continue
        keys=layer.get("keys", [layer.get("key")])
        if "key_pattern" in layer:
            keys=[layer["key_pattern"].format(pose=pose) for pose in ("","bl1_","bl2_","br1_","br2_")]
        for key in keys:
            item=sprite(key, atlas)
            dims=[item["w"],item["h"]]
            require(dims==layer["sheet_size"] and all(b>0 and a%b==0 for a,b in zip(dims,layer["cell_size"])),
                    "bad runtime grid: "+key)
            count+=1
    require(count>0, "missing runtime sheets")
    return count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="*", type=Path)
    parser.add_argument("--audit", action="store_true")
    parser.add_argument("--decomposition", type=Path, help="cross-check Muse's Gunship handoff against this checkout")
    args = parser.parse_args()
    atlas = read(ROOT/"godot/art/manifest.json")
    if args.decomposition:
        try:
            count=crosscheck(read(args.decomposition), atlas)
            print(f"Gunship decomposition: {count} sheets, pinned runtime dependencies and master verified")
        except (KeyError, OSError, ValueError, TypeError, subprocess.CalledProcessError) as exc:
            print(str(exc),file=sys.stderr)
            return 1
    if args.audit:
        print(json.dumps(audit(atlas), sort_keys=True))
        if not args.files:
            return 0
    seen = set()
    failed = False
    for path in args.files or sorted((ROOT/"godot/data/assets").glob("*.json")):
        try:
            record = read(path)
            count = validate(record, atlas)
            require(record["id"] not in seen, "duplicate asset ID")
            seen.add(record["id"])
            print(f'{record["id"]}: {count} layers, {record["gate"]}, next {record["next"]}')
        except (ValueError, OSError, TypeError, KeyError, OverflowError, AttributeError, IndexError) as exc:
            print(f"{path}: {exc}", file=sys.stderr)
            failed = True
    return int(failed or not seen)


if __name__ == "__main__":
    sys.exit(main())
