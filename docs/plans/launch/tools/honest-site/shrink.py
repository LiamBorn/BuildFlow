# Makes the pictures the site shows out of the ones stills.mjs took.
#   python3 shrink.py <folder of PNG files> <folder for the .webp files> [name …]
import os, sys
from PIL import Image

src, out, only = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(out, exist_ok=True)
total = 0
for f in sorted(os.listdir(src)):
    name, kind = os.path.splitext(f)
    if kind != ".png" or name.endswith("-failed") or (only and name not in only):
        continue
    im = Image.open(os.path.join(src, f)).convert("RGB")
    # taken at twice their size: a whole window is shown at 1600 wide at most, a phone at 390 stays sharp at 780
    width = min(im.width, 1600)
    if width < im.width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    to = os.path.join(out, name + ".webp")
    im.save(to, "WEBP", quality=82, method=6)
    total += os.path.getsize(to)
    print(f"{name:20} {im.width}x{im.height} {os.path.getsize(to) // 1024} KB")
print(f"{total // 1024} KB in all")
