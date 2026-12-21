"""Tile existing proof frames at native resolution for a single visual review."""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("frames", type=Path, nargs="+")
    parser.add_argument("--columns", type=int, default=3)
    parser.add_argument("--label", default="")
    args = parser.parse_args()
    if args.columns < 1:
        parser.error("--columns must be positive")
    if args.output.resolve() in {frame.resolve() for frame in args.frames}:
        parser.error("output must differ from every source frame")

    images = []
    for frame in args.frames:
        with Image.open(frame) as source:
            images.append(source.convert("RGBA"))
    columns = min(args.columns, len(images))
    rows = (len(images) + columns - 1) // columns
    padding, caption = 8, 18
    cell_width = max(image.width for image in images) + padding * 2
    cell_height = max(image.height for image in images) + caption + padding * 2
    header = 26 if args.label else 0
    sheet = Image.new("RGBA", (cell_width * columns, header + cell_height * rows), "#12141a")
    draw = ImageDraw.Draw(sheet)
    if args.label:
        draw.text((padding, 6), args.label, fill="white")
    for index, (frame, image) in enumerate(zip(args.frames, images)):
        x = (index % columns) * cell_width + padding
        y = header + (index // columns) * cell_height + padding
        draw.text((x, y), frame.stem[:max(8, cell_width // 7)], fill="white")
        sheet.alpha_composite(image, (x + (cell_width - padding * 2 - image.width) // 2, y + caption))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(args.output)
    print(f"{args.output}: {len(images)} frames, {sheet.width}x{sheet.height}, native size")


if __name__ == "__main__":
    main()
