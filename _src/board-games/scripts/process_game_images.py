"""Resize downloaded game images and write the credits list.

Input: a folder of downloads (searched recursively) (untrusted; only opened as images by Pillow, never run) plus
one or more credits JSON files, each a list of
  {bgg_id, name, source_page, file_url, author, licence, licence_url, downloaded}
where `downloaded` is a file name in the downloads folder, or null.

Output:
  static/images/games/<bgg_id>.jpg   ~320 px wide JPEG, no metadata
  static/data/image-credits.json     one entry per game in bubble-games.json (image or not)

Usage:
  python -I scripts/process_game_images.py <downloads_dir> <credits.json> [<credits.json> ...]
Then rerun build_bubble_data.py so bubble-games.json picks up the image paths.
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageOps

SITE = Path(__file__).resolve().parent.parent
OUT_DIR = SITE / "static" / "images" / "games"
CREDITS = SITE / "static" / "data" / "image-credits.json"
GAMES = SITE / "static" / "data" / "bubble-games.json"
WIDTH = 320
FREE = ("cc0", "public domain", "pdm", "cc by", "cc-by")


def ok_licence(lic):
    s = (lic or "").lower()
    return any(k in s for k in FREE) and not any(k in s for k in ("-nc", " nc", "-nd", " nd", "noncommercial", "noderiv"))


def tidy_author(a):
    """Commons metadata sometimes repeats the author text ("Unknown authorUnknown author")."""
    if not a:
        return a
    a = " ".join(a.split())
    half = len(a) // 2
    return a[:half] if len(a) % 2 == 0 and a[:half] == a[half:] else a


def tidy_url(u):
    """Drop tracking query strings (utm_*) from file URLs."""
    return u.split("?")[0] if u and "utm_" in u else u


def main(dl_dir, *credit_files):
    dl_dir = Path(dl_dir)
    entries = {}
    for f in credit_files:
        for e in json.loads(Path(f).read_text(encoding="utf-8-sig")):
            entries[int(e["bgg_id"])] = e

    games = json.loads(GAMES.read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    credits = []
    done = skipped = 0
    for g in sorted(games, key=lambda g: g["rank"]):
        bid = g["bgg_id"]
        e = entries.get(bid) or {}
        out = OUT_DIR / f"{bid}.jpg"
        rec = {
            "bgg_id": bid,
            "name": g["name"],
            "image": None,
            "source_page": e.get("source_page"),
            "file_url": tidy_url(e.get("file_url")),
            "author": tidy_author(e.get("author")),
            "licence": e.get("licence"),
            "licence_url": e.get("licence_url"),
        }
        # Downloads may sit in sub-folders of dl_dir (one per search batch).
        src = next(iter(dl_dir.rglob(e["downloaded"])), None) if e.get("downloaded") else None
        if src and src.is_file() and ok_licence(e.get("licence")):
            try:
                with Image.open(src) as im:
                    im = ImageOps.exif_transpose(im).convert("RGB")
                    if im.width > WIDTH:
                        im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
                    # A fresh image without info/exif, so no metadata is carried over.
                    clean = Image.new("RGB", im.size)
                    clean.paste(im)
                    clean.save(out, "JPEG", quality=80, optimize=True, progressive=True)
                rec["image"] = f"images/games/{bid}.jpg"
                done += 1
            except Exception as err:  # bad or non-image download
                print(f"skip {bid} {g['name']}: {err}")
                skipped += 1
        elif src:
            print(f"skip {bid} {g['name']}: licence {e.get('licence')!r} or file missing")
            skipped += 1
        if rec["image"] is None:
            out.unlink(missing_ok=True)
        credits.append(rec)

    CREDITS.write_text(json.dumps(credits, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{done} images written, {skipped} skipped, {len(credits)} credit rows")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
