"""Turn downloaded BoardGameGeek box images into small WebP thumbnails for the bubble map.

Input: a folder of downloads named <bgg_id>.<ext> (untrusted; only opened as images by Pillow,
never run). The images came from the ImagePath column of the threnjen BoardGameGeek dataset
(games.csv), i.e. BGG's own box image for each game. The user accepted the copyright and
BGG-terms risk (storyboard, section 3, 2026-11-29); Methods credits BGG and the publishers.

Output: static/images/boxes/<bgg_id>.webp
  - long side LONG px (aspect ratio kept, never enlarged), WebP quality QUALITY
  - EXIF orientation applied, then all metadata dropped (EXIF, ICC, XMP)
Only ids that are in static/data/bubble-games.json are processed.

Usage:
  python -I scripts/process_box_images.py <downloads_dir>
Then rerun scripts/build_bubble_data.py so bubble-games.json gets box, box_w and box_h.
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageOps

SITE = Path(__file__).resolve().parent.parent
OUT_DIR = SITE / "static" / "images" / "boxes"
GAMES = SITE / "static" / "data" / "bubble-games.json"
LONG = 160
QUALITY = 78
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
Image.MAX_IMAGE_PIXELS = 60_000_000  # refuse absurdly large (decompression bomb) files


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    wanted = {g["bgg_id"] for g in json.loads(GAMES.read_text(encoding="utf-8"))}
    files = {}
    for f in src.iterdir():
        if f.is_file() and f.suffix.lower() in EXTS and f.stem.isdigit():
            files[int(f.stem)] = f
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    done, total = 0, 0
    for bid in sorted(wanted):
        f = files.get(bid)
        if f is None:
            continue
        try:
            with Image.open(f) as im:
                im = ImageOps.exif_transpose(im)
                im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
                if im.mode == "RGBA":
                    # Flatten transparency onto the card colour so every box has a solid edge.
                    bg = Image.new("RGB", im.size, (255, 253, 248))
                    bg.paste(im, mask=im.getchannel("A"))
                    im = bg
                im.thumbnail((LONG, LONG), Image.LANCZOS)
                out = OUT_DIR / f"{bid}.webp"
                # A fresh image with no info dict: nothing but pixels is written.
                clean = Image.new("RGB", im.size)
                clean.paste(im)
                clean.save(out, "WEBP", quality=QUALITY, method=6)
        except Exception as e:  # noqa: BLE001 - report and carry on with the rest
            print(f"WARNING {bid}: could not process {f.name}: {e}")
            continue
        done += 1
        total += out.stat().st_size

    missing = sorted(wanted - set(files))
    print(f"Wrote {done} of {len(wanted)} box images to {OUT_DIR.relative_to(SITE)} "
          f"({total / 1024:.0f} KB total)")
    if missing:
        print("Missing (no download):", missing)


if __name__ == "__main__":
    main()
