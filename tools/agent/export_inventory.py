#!/usr/bin/env python3
"""HO-11 / M4 export resource inventory + dedup report (Muse, 2026-12-21).

Walks a Godot project tree (default: godot/) and reports, per export preset
in export_presets.cfg, what would ship vs stay raw/lab:

- bytes + file counts by category (art, audio, scripts, shaders, data,
  docs, tools, other), split shipped / excluded;
- exact-duplicate files by SHA-256 (dedup candidates; report only, this
  tool never deletes);
- largest shipped files.

Classification model (Godot 4, export_filter="all_resources"):
- Resource files (.png/.mp3/.wav/.gd/.tscn/.tres/.gdshader/.json data...)
  ship unless they match the preset exclude_filter.
- Non-resource files (.md/.py/.txt/.cfg...) ship only when matched by
  include_filter.
- `.import` sidecars never ship as themselves; Godot ships the imported
  form under .godot/imported inside the pck. Their source bytes are the
  inventory proxy here, so shipped bytes are a source-size estimate, not
  the measured pck size. Measure the real export separately (HO-02/C3).

Usage:
  export_inventory.py [--root godot] [--json] [--top N]
  export_inventory.py --self-test
"""
import argparse
import fnmatch
import hashlib
import json
import os
import re
import sys
import tempfile

RESOURCE_EXTS = {
    ".png", ".jpg", ".jpeg", ".webp", ".svg", ".mp3", ".wav", ".ogg",
    ".gd", ".tscn", ".tres", ".res", ".gdshader", ".shader", ".json",
    ".ttf", ".otf", ".woff", ".woff2", ".bin", ".dat",
}
CATEGORIES = ("art", "audio", "scripts", "shaders", "data", "docs",
              "tools", "other")


def category(rel):
    top = rel.split("/")[0]
    return top if top in CATEGORIES else "other"


def parse_presets(text):
    """Return [{name, include:[globs], exclude:[globs]}] from cfg text."""
    presets = []
    current = None
    for line in text.splitlines():
        line = line.strip()
        m = re.match(r"\[preset\.(\d+)\]$", line)
        if m:
            current = {"name": "?", "include": [], "exclude": []}
            presets.append(current)
            continue
        if line.startswith("["):
            current = None
            continue
        if current is None or "=" not in line:
            continue
        key, _, val = line.partition("=")
        val = val.strip().strip('"')
        if key == "name":
            current["name"] = val
        elif key == "include_filter":
            current["include"] = [g.strip() for g in val.split(",") if g.strip()]
        elif key == "exclude_filter":
            current["exclude"] = [g.strip() for g in val.split(",") if g.strip()]
    return presets


def matches(rel, globs):
    return any(fnmatch.fnmatch(rel, g) or fnmatch.fnmatch(rel, g.rstrip("/*") + "/*")
               for g in globs)


def ships(rel, preset):
    if rel.endswith(".import"):
        return False
    if matches(rel, preset["exclude"]):
        return False
    ext = os.path.splitext(rel)[1].lower()
    if ext in RESOURCE_EXTS:
        return True
    return matches(rel, preset["include"])


def inventory(root):
    files = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in (".godot", ".git")]
        for name in filenames:
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            files.append({"path": rel, "bytes": os.path.getsize(full),
                          "category": category(rel)})
    presets_path = os.path.join(root, "export_presets.cfg")
    presets = []
    if os.path.exists(presets_path):
        with open(presets_path, encoding="utf-8") as fh:
            presets = parse_presets(fh.read())
    report = {"root": root, "files": len(files),
              "total_bytes": sum(f["bytes"] for f in files), "presets": {}}
    for preset in presets:
        cats = {c: {"shipped_files": 0, "shipped_bytes": 0,
                    "excluded_files": 0, "excluded_bytes": 0}
                for c in CATEGORIES}
        shipped = []
        for f in files:
            if f["path"] == "export_presets.cfg":
                continue
            slot = cats[f["category"]]
            if ships(f["path"], preset):
                slot["shipped_files"] += 1
                slot["shipped_bytes"] += f["bytes"]
                shipped.append(f)
            else:
                slot["excluded_files"] += 1
                slot["excluded_bytes"] += f["bytes"]
        report["presets"][preset["name"]] = {
            "include": preset["include"], "exclude": preset["exclude"],
            "categories": cats,
            "shipped_files": sum(c["shipped_files"] for c in cats.values()),
            "shipped_bytes": sum(c["shipped_bytes"] for c in cats.values()),
            "excluded_files": sum(c["excluded_files"] for c in cats.values()),
            "excluded_bytes": sum(c["excluded_bytes"] for c in cats.values()),
        }
    # Exact duplicates across the whole tree (sidecars excluded: they are
    # near-identical by design and never ship).
    by_hash = {}
    for f in files:
        if f["path"].endswith(".import") or f["bytes"] == 0:
            continue
        h = hashlib.sha256()
        with open(os.path.join(root, f["path"]), "rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""):
                h.update(chunk)
        by_hash.setdefault(h.hexdigest(), []).append(f)
    dupes = [{"bytes_each": g[0]["bytes"], "copies": len(g),
              "wasted_bytes": g[0]["bytes"] * (len(g) - 1),
              "paths": sorted(x["path"] for x in g)}
             for g in by_hash.values() if len(g) > 1]
    dupes.sort(key=lambda d: -d["wasted_bytes"])
    report["duplicates"] = dupes
    report["duplicate_wasted_bytes"] = sum(d["wasted_bytes"] for d in dupes)
    report["largest"] = sorted(files, key=lambda f: -f["bytes"])[:20]
    return report


def human(n):
    for unit in ("B", "KiB", "MiB", "GiB"):
        if n < 1024 or unit == "GiB":
            return f"{n:.1f} {unit}" if unit != "B" else f"{n} B"
        n /= 1024.0


def print_report(report, top):
    print(f"root {report['root']}: {report['files']} files, "
          f"{human(report['total_bytes'])} source bytes")
    for name, p in report["presets"].items():
        print(f"\n[{name}] shipped {p['shipped_files']} files / "
              f"{human(p['shipped_bytes'])}; excluded {p['excluded_files']} "
              f"files / {human(p['excluded_bytes'])}")
        for cat, c in p["categories"].items():
            if c["shipped_files"] or c["excluded_files"]:
                print(f"  {cat:8s} ship {c['shipped_files']:5d} "
                      f"{human(c['shipped_bytes']):>10s}   "
                      f"excl {c['excluded_files']:5d} "
                      f"{human(c['excluded_bytes']):>10s}")
    print(f"\nexact duplicates: {len(report['duplicates'])} groups, "
          f"{human(report['duplicate_wasted_bytes'])} wasted")
    for d in report["duplicates"][:top]:
        print(f"  {d['copies']}x {human(d['bytes_each'])}: "
              + ", ".join(d["paths"][:4])
              + (" ..." if len(d["paths"]) > 4 else ""))
    print("\nlargest files:")
    for f in report["largest"][:top]:
        print(f"  {human(f['bytes']):>10s}  {f['path']}")


def self_test():
    with tempfile.TemporaryDirectory() as root:
        def put(rel, data):
            full = os.path.join(root, rel)
            os.makedirs(os.path.dirname(full), exist_ok=True)
            with open(full, "wb") as fh:
                fh.write(data)
        put("export_presets.cfg",
            b'[preset.0]\nname="Windows Desktop"\n'
            b'export_filter="all_resources"\n'
            b'include_filter="data/*, art/manifest.json"\n'
            b'exclude_filter="README.md"\n')
        put("art/a.png", b"PNGDATA")
        put("art/a.png.import", b"sidecar")
        put("art/copy.png", b"PNGDATA")          # exact duplicate
        put("art/manifest.json", b"{}")
        put("audio/music/title.mp3", b"MUSIC")
        put("data/timeline.json", b"[]")
        put("docs/notes.md", b"notes")           # non-resource, excluded
        put("tools/agent/x.py", b"pass")         # lab, excluded
        put("README.md", b"readme")              # explicitly excluded
        put("scripts/game.gd", b"extends Node")
        report = inventory(root)
        p = report["presets"]["Windows Desktop"]
        assert p["categories"]["art"]["shipped_files"] == 3, p
        assert p["categories"]["docs"]["shipped_files"] == 0, p
        assert p["categories"]["tools"]["shipped_files"] == 0, p
        assert p["categories"]["audio"]["shipped_files"] == 1, p
        assert len(report["duplicates"]) == 1, report["duplicates"]
        assert report["duplicates"][0]["wasted_bytes"] == 7
        # Negative: excluded glob must beat resource extension.
        assert not ships("art/look/x.png",
                         {"include": [], "exclude": ["art/look/*"]})
        assert ships("data/x.txt", {"include": ["data/*"], "exclude": []})
        assert not ships("art/a.png.import",
                         {"include": [], "exclude": []})
    print("export_inventory self-test PASS")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", default="godot")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--top", type=int, default=10)
    ap.add_argument("--self-test", action="store_true")
    args = ap.parse_args(argv)
    if args.self_test:
        self_test()
        return 0
    report = inventory(args.root)
    if args.json:
        print(json.dumps(report, indent=1))
    else:
        print_report(report, args.top)
    return 0


if __name__ == "__main__":
    sys.exit(main())
