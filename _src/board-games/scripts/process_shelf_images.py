"""Make the bookshelf box images for the opening scene.

Input: a folder of cut-out box photos with transparent backgrounds (untrusted; only opened as images by
Pillow, never run), named "<game> front.png" (the lid) and "<game> side.png" (a spine or side).

Output:
  static/images/shelf/<slug>-front.webp   longest side ~480 px, WebP with alpha, no metadata
  static/images/shelf/<slug>-side.webp    longest side ~360 px
  static/data/shelf-boxes.json            image sizes are (re)written; every other field already in the
                                          file (box_cm, edition, sources, notes, spine) is kept

The cut-out edges are kept exactly as they are (imperfect on purpose); only empty transparent margins are
trimmed.

Usage:
  python -I scripts/process_shelf_images.py <input_dir>
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageOps

SITE = Path(__file__).resolve().parent.parent
OUT_DIR = SITE / "static" / "images" / "shelf"
DATA = SITE / "static" / "data" / "shelf-boxes.json"
FRONT_MAX = 480
SIDE_MAX = 360
QUALITY = 82
ALPHA_FLOOR = 8  # margin trim ignores near-invisible specks; the alpha itself is never changed

# (file name stem in the input folder, slug, display name)
GAMES = [
    ("avalon", "avalon", "Avalon"),
    ("azul", "azul", "Azul"),
    ("camel up", "camel-up", "Camel Up"),
    ("carcassone", "carcassonne", "Carcassonne"),
    ("century golem", "century-golem", "Century: Golem Edition"),
    ("citadels", "citadels", "Citadels"),
    ("codenames", "codenames", "Codenames"),
    ("courtisans", "courtisans", "Courtisans"),
    ("dune imperium", "dune-imperium", "Dune: Imperium"),
    ("everdell", "everdell", "Everdell"),
    ("giza", "giza", "Giza"),
    ("hanabi", "hanabi", "Hanabi"),
    ("no thanks", "no-thanks", "No Thanks!"),
    ("parks", "parks", "Parks"),
    ("race for the galaxy", "race-for-the-galaxy", "Race for the Galaxy"),
    ("san francisco", "san-francisco", "San Francisco"),
    ("skyteam", "sky-team", "Sky Team"),
    ("sushi go", "sushi-go-party", "Sushi Go Party!"),  # the photo is the Sushi Go Party! tin
    ("terraforming mars", "terraforming-mars", "Terraforming Mars"),
    ("wingspan", "wingspan", "Wingspan"),
]


def find(in_dir, stem, face):
    want = f"{stem} {face}.png".lower()
    for p in in_dir.iterdir():
        if p.name.lower() == want:
            return p
    return None


def process(src, dst, longest):
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
    alpha = im.getchannel("A").point(lambda a: 255 if a > ALPHA_FLOOR else 0)
    box = alpha.getbbox()
    if box:
        im = im.crop(box)
    scale = longest / max(im.size)
    if scale < 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=QUALITY, method=6, exact=False)  # no exif/icc passed: metadata stripped
    return im.width, im.height


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    in_dir = Path(sys.argv[1])
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    old = {}
    if DATA.exists():
        old = {e["slug"]: e for e in json.loads(DATA.read_text(encoding="utf-8"))}

    out, total = [], 0
    for stem, slug, name in GAMES:
        prev = old.get(slug, {})
        entry = {"name": name, "slug": slug}
        for face, longest in (("front", FRONT_MAX), ("side", SIDE_MAX)):
            src = find(in_dir, stem, face)
            if not src:
                print(f"missing: {stem} {face}")
                entry[face] = None
                continue
            rel = f"images/shelf/{slug}-{face}.webp"
            w, h = process(src, SITE / "static" / rel, longest)
            total += (SITE / "static" / rel).stat().st_size
            img = {"src": rel, "w": w, "h": h, "aspect": round(w / h, 4)}
            if face == "side":
                img["spine"] = None
            # keep hand-written notes about the photo (spine, text direction, which face it shows)
            for k, v in (prev.get(face) or {}).items():
                if k not in img or img[k] is None:
                    img[k] = v
            entry[face] = img
        for k in ("box_cm", "edition", "sources", "notes", "confidence"):
            entry[k] = prev.get(k, {"box_cm": None, "edition": None, "sources": [], "notes": "", "confidence": None}[k])
        out.append(entry)
        print(f"{slug:22} front {entry['front'] and (entry['front']['w'], entry['front']['h'])}"
              f"  side {entry['side'] and (entry['side']['w'], entry['side']['h'])}")

    DATA.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"total {total / 1024 / 1024:.2f} MB")


if __name__ == "__main__":
    main()
