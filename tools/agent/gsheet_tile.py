"""Tile DIR/f_TTTT.png frames (from gsheet.sh) into one labelled sheet. Usage: gsheet_tile.py DIR OUT COLS SCALE TAG"""
import glob, os, sys
from PIL import Image, ImageDraw

d, out, cols, scale, tag = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
files = sorted(glob.glob(os.path.join(d, "f_*.png")))
ims = [Image.open(f).convert("RGB") for f in files]
w, h = ims[0].size
tw, th = max(1, round(w * scale)), max(1, round(h * scale))
cols = max(1, min(cols, len(ims)))
rows = (len(ims) + cols - 1) // cols
bar = 14
sheet = Image.new("RGB", (cols * tw, rows * (th + bar)), (0, 0, 0))
dr = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * tw, (i // cols) * (th + bar)
    sheet.paste(im.resize((tw, th), Image.NEAREST), (x, y + bar))
    t = int(os.path.basename(f)[2:6]) / 10
    dr.text((x + 3, y + 1), f"t={t:g}s  {tag}", fill=(255, 255, 255))
sheet.save(out)
print(f"sheet: {out} {sheet.size[0]}x{sheet.size[1]}, {len(ims)} frames, {os.path.getsize(out)//1024} KB")
