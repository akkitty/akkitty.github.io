"""Turn the user's photos of the Catan box into textures for the 3D box in section 5.

Input: a folder with the user's six photos (PNG with the background removed; opened only as images):
  "catan front.png", "catan back.png", "catan left.png", "catan right.png", "catan top.png", "catan bottom.png"
The names describe the box standing upright with the front (the lid art) facing you.

Output (WebP, no metadata) in static/images/catan/:
  front.webp, back.webp   the big faces (front is also the no-WebGL / reduced-motion image)
  left.webp, right.webp   long sides  (depth x height)
  top.webp, bottom.webp   short sides (width x depth), turned to lie flat
  box.json                the box proportions measured from the photos, and the edge colour

Usage:
  python -I scripts/process_catan_box.py <photos_dir>
"""

import json
import sys
from pathlib import Path

from PIL import Image

SITE = Path(__file__).resolve().parent.parent
OUT = SITE / "static" / "images" / "catan"

# Box proportions, height = 1. Measured from the photos: the front is 1839 x 2285 px and the back
# 1867 x 2324 px (both 0.80); the long sides are about 0.26 of the height deep.
W, H, D = 0.80, 1.0, 0.26
PX = 1024  # pixels for the height of the big faces

# Crop inside each photo's alpha bounding box, as fractions (left, top, right, bottom). Trims the rim and
# corners that show around the big faces, and the strip of the box's bottom tray beside "top" and "right".
CROPS = {
    "front": (0.035, 0.042, 0.97, 0.982),
    "back": (0.022, 0.026, 0.981, 0.982),
    "left": (0.03, 0.012, 0.97, 0.988),
    "right": (0.03, 0.012, 0.885, 0.988),
    "top": (0.03, 0.012, 0.88, 0.988),
    "bottom": (0.03, 0.012, 0.97, 0.988),
}


def load(folder, name):
    im = Image.open(folder / f"catan {name}.png")
    im.load()
    im = im.convert("RGBA")
    l, t, r, b = im.getchannel("A").getbbox()
    fl, ft, fr, fb = CROPS[name]
    w, h = r - l, b - t
    im = im.crop((int(l + fl * w), int(t + ft * h), int(l + fr * w), int(t + fb * h)))
    # Flatten any see-through edge pixels onto a dark red.
    bg = Image.new("RGB", im.size, (120, 30, 40))
    bg.paste(im, mask=im.getchannel("A"))
    return bg


def save(im, name, size, quality=80):
    im = im.resize(size, Image.LANCZOS)
    path = OUT / f"{name}.webp"
    im.save(path, "WEBP", quality=quality, method=6)  # Pillow writes no EXIF unless asked
    print(f"{name}: {size[0]}x{size[1]}, {path.stat().st_size // 1024} KB")


def main(folder):
    folder = Path(folder)
    OUT.mkdir(parents=True, exist_ok=True)

    big = (round(W * PX), PX)
    front = load(folder, "front")
    save(front, "front", big)
    save(load(folder, "back"), "back", big)

    # Long sides stand upright as photographed.
    side = (round(D * 768), 768)
    save(load(folder, "left"), "left", side)
    save(load(folder, "right"), "right", side)

    # Short sides were photographed standing up: a quarter turn makes them lie flat, turned so the
    # lettering reads the right way up when the face is seen from the front.
    flat = (round(W * 768), round(D * 768))
    save(load(folder, "top").rotate(-90, expand=True), "top", flat)
    save(load(folder, "bottom").rotate(-90, expand=True), "bottom", flat)

    # Edge colour (used for the page's placeholder before the textures load): median red of the front.
    px = list(front.resize((80, 100)).getdata())
    reds = [p for p in px if p[0] > p[1] + 50 and p[0] > p[2] + 30] or px
    red = tuple(sorted(c[i] for c in reds)[len(reds) // 2] for i in range(3))

    (OUT / "box.json").write_text(
        json.dumps({"width": W, "height": H, "depth": D, "edge": "#%02x%02x%02x" % red}) + "\n"
    )
    total = sum(p.stat().st_size for p in OUT.glob("*.webp"))
    print(f"edge {red}, total {total // 1024} KB")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
