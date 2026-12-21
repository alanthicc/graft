#!/usr/bin/env python3
"""Export approved Gunship v02 at production resolution, without a redesign.

Run from a checkout containing the original Foundry generator and private
.graft-local/concepts/Gunship/v02 + Gunship-v02.zip:
    python laboratory/foundry/gunship_native.py --self-test
    python laboratory/foundry/gunship_native.py
Output: .graft-local/gunship-v02-native (or --output NEW_DIRECTORY).

This stages an art candidate only. No production assets or runtime are touched.
Rebuild production looks and normals from the native Modern output, not with
gunship_scale.py. Retain existing gameplay anchors, filenames and atlas layout.
The existing source-hash and anchor-coverage gates run at the new resolution.
"""
import argparse
import json
import math
from pathlib import Path
import tempfile

from PIL import Image

LOGICAL = (144, 200)
NATIVE = (216, 300)
WORKING = (1152, 1600)
SCALE = 1.5
MODES = ("classic", "neo", "modern")
SHEETS = {"rear": (1, 1), "armor": (8, 1), "turrets": (7, 4),
          "cloth_left": (7, 1), "cloth_right": (7, 1), "falls": (8, 1)}


def cell(image):
    if image.size != WORKING:
        raise ValueError(f"Expected full-resolution composite, got {image.size}")
    return image.resize(NATIVE, Image.Resampling.LANCZOS)


def sheet(images, columns):
    rows = math.ceil(len(images) / columns)
    result = Image.new("RGBA", (columns * NATIVE[0], rows * NATIVE[1]))
    for i, im in enumerate(images):
        result.paste(cell(im), (i % columns * NATIVE[0], i // columns * NATIVE[1]))
    return result


def coverage(image, point, min_alpha=150):
    x, y = (round(float(v) * n / w) for v, n, w in zip(point, NATIVE, WORKING))
    return (0 <= x < image.width and 0 <= y < image.height
            and image.getpixel((x, y))[3] >= min_alpha)


def validate(dest):
    for mode in MODES:
        for name, (cols, rows) in SHEETS.items():
            with Image.open(dest / mode / (name + ".png")) as im:
                if im.size != (cols * NATIVE[0], rows * NATIVE[1]) or "A" not in im.getbands():
                    raise ValueError(f"Invalid atlas: {mode}/{name}")
                im.load()
    with Image.open(dest / "core.png") as im:
        if im.size != NATIVE or "A" not in im.getbands():
            raise ValueError("Invalid core mask")
        im.load()


def export(dest):
    import gunship as g
    if tuple(g.FRAME) != LOGICAL or tuple(g.TARGET_SIZE) != WORKING or g.SCALE != 8:
        raise RuntimeError("Foundry geometry changed; review native export before running")
    if tuple(g.spear.MODES) != MODES:
        raise RuntimeError("Foundry palette convention changed")
    archive = g.SOURCE.parents[1] / "Gunship-v02.zip"
    if not archive.is_file() or not (g.SOURCE / "SHA256SUMS").is_file():
        raise FileNotFoundError(f"Missing original registered source: {archive} and {g.SOURCE}")
    if dest.exists():
        raise FileExistsError(f"Refusing to overwrite {dest}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Keep all geometry in Foundry working coordinates. Change only final
    # sampling, atlas assembly and the pixel coordinate of coverage tests.
    original = (g.cell, g.sheet, g.coverage)
    with tempfile.TemporaryDirectory(prefix="gunship-native-", dir=dest.parent) as tmp:
        candidate = Path(tmp) / "candidate"
        try:
            g.cell, g.sheet, g.coverage = cell, sheet, coverage
            g.generate(candidate)
        finally:
            g.cell, g.sheet, g.coverage = original
        validate(candidate)
        rig_file = candidate / "Gunship.rig.json"
        rig = json.loads(rig_file.read_text())
        if rig["frame"] != list(LOGICAL):
            raise ValueError("Unexpected Foundry rig convention")
        # Preserve logical anchors and embedded frozen gameplay unchanged.
        # The native scale is recorded separately so consumers don't
        # multiply existing gameplay positions twice.
        rig.update(frame=list(NATIVE), logicalFrame=list(LOGICAL),
                   nativeScale=SCALE, workingFrame=list(WORKING),
                   nativeArtScale=rig["artScale"] * SCALE,
                   nativePaddingPx=[v * SCALE for v in rig["paddingUnits"]],
                   nativeClothRootsPx=[[v * SCALE for v in p] for p in rig["clothRootsUnits"]])
        rig_file.write_text(json.dumps(rig, indent=2) + "\n")
        if dest.exists():
            raise FileExistsError(f"Refusing to overwrite {dest}")
        candidate.rename(dest)
    print(f"PASS native atlas dimensions and Foundry registration: {dest}")


def self_test():
    a = Image.new("RGBA", WORKING, (0, 0, 0, 0))
    a.paste((228, 210, 173, 255), (560, 780, 592, 820))
    b = Image.new("RGBA", WORKING, (20, 30, 40, 255))
    out = cell(a)
    assert out.size == NATIVE
    assert coverage(out, (576, 800))
    assert not coverage(out, (0, 0))
    assert not coverage(out, (-100, 0))
    assert not coverage(out, WORKING)
    atlas = sheet([a, b, a], 2)
    assert atlas.size == (432, 600)
    assert atlas.getpixel((216 + 108, 150)) == (20, 30, 40, 255)
    assert atlas.getpixel((108, 300 + 150))[3] >= 150
    assert atlas.getpixel((216 + 108, 300 + 150))[3] == 0
    with tempfile.TemporaryDirectory() as d:
        dest = Path(d)
        for mode in MODES:
            (dest / mode).mkdir()
            for name, (cols, rows) in SHEETS.items():
                Image.new("RGBA", (cols * 216, rows * 300)).save(dest / mode / (name + ".png"))
        out.save(dest / "core.png")
        validate(dest)
        Image.new("RGBA", (144, 200)).save(dest / "core.png")
        try:
            validate(dest)
        except ValueError:
            pass
        else:
            raise AssertionError("Accepted wrong-sized core")
    print("PASS synthetic native sampling, coverage, atlas layout and validation (not real art)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path,
                        default=Path(__file__).resolve().parents[2] / ".graft-local/gunship-v02-native")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    else:
        export(args.output.resolve())
