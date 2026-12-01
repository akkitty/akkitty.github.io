"""Build static/data/bubble-games.json for section 3 (the bubble map).

Joins the user's hand-themed game list (scripts/data/board_game_themes.csv) to the
BoardGameGeek tables (games.parquet, game_flags.parquet).

Run from anywhere:
    python -I scripts/build_bubble_data.py

Paths (environment variables, all optional):
    PUDDING_DATA   folder with games.parquet and game_flags.parquet
                   (default: ~/Downloads/Pudding Cup/Data/threnjen_parquet; PC_TABLES also accepted)
    PC_OUT         folder for bubble-games.json and box-credits.json (default: static/data)
    PC_IMAGES      folder holding games/ and boxes/ image folders (default: static/images)
    BUBBLE_CSV     the game list (default: scripts/data/board_game_themes.csv)
    THRENJEN_RAW   folder with the raw threnjen CSVs, for publishers_reduced.csv (default:
                   ~/Downloads/Pudding Cup/Data/boardgames_threnjen/datasets/threnjen/
                   board-games-database-from-boardgamegeek/versions/4); optional

CSV columns: rank, game, main_theme, sub_theme, description, bgg_id, bgg_url, link_checked.

Rules
- Join on the CSV's bgg_id. Duplicate editions (game_flags.duplicate_edition) are left out.
- Name check: if the data's name for that bgg_id differs from the CSV name (ignoring capitals,
  spaces, and a subtitle the data name adds after a colon) and the CSV name matches another game in the data, the game the user named is
  used and a warning is printed. Known case: row 134, "Sherlock Holmes Consulting Detective:
  The Thames Murders & Other Cases" has bgg_id 204305 (Jack the Ripper & West End Adventures,
  2016); the script uses 2511 (The Thames Murders), as the user decided (2026-11-29).
- If a row has no bgg_id, it falls back to the name; several games with that name -> the
  most rated (earlier list: Eclipse 72125, Trajan 102680, Samurai 3, Port Royal 156009).
- description: the CSV text as written (null if blank or missing).
- bgg_url: the CSV's bgg_url, unless the id was changed by the name check or the URL is
  missing; then https://boardgamegeek.com/boardgame/<bgg_id>.
- Images: static/images/games/<bgg_id>.jpg if that file exists, else null (free-licence
  gameplay photos, credits in image-credits.json).
- Box images: static/images/boxes/<bgg_id>.webp (BGG box thumbnails, made by
  process_box_images.py) -> box, box_w, box_h; null if the file is missing.
- Box credits: static/data/box-credits.json, one entry per game: bgg_id, name, bgg_url,
  publisher. publisher is only filled when the data lists exactly one publisher for the game;
  most games list every licensed edition (unordered), so the box's own publisher can't be told.
- Anchors: the storyboard's first choice per theme, else the backup, if it is in the
  list with that main_theme. If neither fits, the first choice is still used when it is
  in the list (and a warning is printed); see ANCHORS.
"""

import json
import os
import sys
from pathlib import Path

import pandas as pd
from PIL import Image

HERE = Path(__file__).resolve().parent
SITE = HERE.parent
DATA = Path(os.environ.get(
    "PUDDING_DATA", os.environ.get("PC_TABLES") or Path.home() / "Downloads" / "Pudding Cup" / "Data" / "threnjen_parquet"))
CSV = Path(os.environ.get("BUBBLE_CSV", HERE / "data" / "board_game_themes.csv"))
OUT_DIR = Path(os.environ.get("PC_OUT", SITE / "static" / "data"))
IMG_DIR = Path(os.environ.get("PC_IMAGES", SITE / "static" / "images"))
OUT = OUT_DIR / "bubble-games.json"
IMAGES = IMG_DIR / "games"
BOXES = IMG_DIR / "boxes"
BOX_CREDITS = OUT_DIR / "box-credits.json"
RAW = Path(os.environ.get(
    "THRENJEN_RAW", os.environ.get("PC_RAW") or Path.home() / "Downloads" / "Pudding Cup" / "Data" / "boardgames_threnjen" /
    "datasets" / "threnjen" / "board-games-database-from-boardgamegeek" / "versions" / "4"))

THEMES = ["party", "art", "economic", "history", "war", "scifi", "horror", "fantasy", "nature"]

# User's anchors (storyboard, 2026-11-29): theme -> (first choice, backup), names as in the CSV.
ANCHORS = {
    "horror": ("Arkham Horror", "Mansions of Madness: Second Edition"),
    "nature": ("Wingspan", "Cascadia"),
    "economic": ("Brass: Birmingham", "Power Grid"),
    "art": ("Azul", "Dixit"),
    "history": ("7 Wonders", "Through the Ages: A New Story of Civilization"),
    "party": ("Codenames", "Wavelength"),
    "scifi": ("Terraforming Mars", "Twilight Imperium: Fourth Edition"),
    "fantasy": ("Gloomhaven", "Spirit Island"),
    "war": ("Twilight Struggle", "War of the Ring: Second Edition"),
}


def norm(s):
    return " ".join(str(s).split()).casefold()


def clean(v):
    if v is None or v is pd.NA or (isinstance(v, float) and pd.isna(v)):
        return None
    if hasattr(v, "item"):
        v = v.item()
    if isinstance(v, float) and v.is_integer():
        return int(v)
    if isinstance(v, str) and not v.strip():
        return None
    return v


def box_size(bid):
    f = BOXES / f"{bid}.webp"
    if not f.exists():
        return None
    with Image.open(f) as im:
        return im.size


def sole_publishers():
    """bgg_id -> publisher name, for games whose data lists exactly one publisher."""
    f = RAW / "publishers_reduced.csv"
    if not f.exists():
        print(f"Note: {f.name} not found (set THRENJEN_RAW); box-credits publishers left null")
        return {}
    p = pd.read_csv(f, encoding="utf-8").set_index("BGGId")
    p = p.drop(columns=[c for c in p.columns if c.lower().startswith("low-exp")])
    out = {}
    for bid, row in p.iterrows():
        names = row.index[row == 1]
        if len(names) == 1:
            out[int(bid)] = names[0]
    return out


def main():
    games = pd.read_parquet(DATA / "games.parquet")
    flags = pd.read_parquet(DATA / "game_flags.parquet")
    games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])].copy()
    # BGG rank as on the site: position by Bayesian average among the de-duplicated games (as the
    # catan-again builders build_game_stats.py / build_data.py compute it)
    games["bgg_rank"] = games.bayes_avg_rating.rank(ascending=False, method="min").astype(int)
    games["key"] = games.name.map(norm)
    by_id = games.set_index("bgg_id")
    most_rated = (games.sort_values("num_user_ratings", ascending=False)
                  .drop_duplicates("key").set_index("key").bgg_id)

    lst = pd.read_csv(CSV, encoding="utf-8-sig", dtype=str)
    lst.columns = [c.strip().lower() for c in lst.columns]
    for c in lst.columns:
        lst[c] = lst[c].str.strip()
    lst["main_theme"] = lst.main_theme.str.lower()
    lst["sub_theme"] = lst.sub_theme.str.lower()

    bad = (set(lst.main_theme.dropna()) | set(lst.sub_theme.dropna())) - set(THEMES)
    if bad:
        print("WARNING: unknown themes:", sorted(bad))
    if "link_checked" in lst.columns:
        print(f"Rows with link_checked = 'no': {(lst.link_checked.str.lower() == 'no').sum()}")

    rows = []
    for r in lst.to_dict("records"):
        key = norm(r["game"])
        csv_id = int(float(r["bgg_id"])) if r.get("bgg_id") else None
        bid, url = csv_id, r.get("bgg_url") or None
        if bid is None or bid not in by_id.index:
            if bid is not None:
                print(f"WARNING row {r['rank']} {r['game']!r}: bgg_id {bid} not in the data "
                      "(or a duplicate edition); matching by name")
            bid = int(most_rated[key]) if key in most_rated.index else None
            url = None
        elif (norm(by_id.at[bid, "name"]) != key and key in most_rated.index
              and not norm(by_id.at[bid, "name"]).startswith(key + ":")):
            # (a data name that only adds a subtitle, e.g. 2026 "Eclipse: New Dawn for the Galaxy", is kept)
            alt = int(most_rated[key])
            print(f"WARNING row {r['rank']}: CSV name {r['game']!r} but bgg_id {bid} is "
                  f"{by_id.at[bid, 'name']!r}; using {alt} (the name written)")
            bid, url = alt, None
        elif norm(by_id.at[bid, "name"]) != key:
            print(f"Note row {r['rank']}: CSV name {r['game']!r}, data name "
                  f"{by_id.at[bid, 'name']!r} (bgg_id {bid}); kept")
        if bid is None:
            print(f"WARNING row {r['rank']} {r['game']!r}: no match in the data; left out")
            continue
        g = by_id.loc[bid]
        rows.append((r, bid, url or f"https://boardgamegeek.com/boardgame/{bid}", g))

    # Anchors
    theme_of = {norm(r["game"]): r["main_theme"] for r, *_ in rows}
    anchor_keys = set()
    for theme, (first, backup) in ANCHORS.items():
        chosen = None
        for name in (first, backup):
            if theme_of.get(norm(name)) == theme:
                chosen = name
                break
        if chosen is None and norm(first) in theme_of:
            chosen = first
            print(f"WARNING anchor {theme}: neither {first!r} nor {backup!r} has main_theme {theme}; "
                  f"using {first!r} (main_theme {theme_of[norm(first)]}) anyway")
        elif chosen is None:
            print(f"WARNING anchor {theme}: neither {first!r} nor {backup!r} is in the list; no anchor")
        elif chosen != first:
            print(f"Anchor {theme}: {first!r} not usable, using backup {chosen!r}")
        if chosen:
            anchor_keys.add(norm(chosen))

    out = []
    for r, bid, url, g in rows:
        img = IMAGES / f"{bid}.jpg"
        size = box_size(bid)
        out.append({
            "bgg_id": bid,
            "rank": clean(int(r["rank"])),
            "bgg_rank": clean(g.bgg_rank),
            "name": g["name"],
            "list_name": r["game"],
            "year": clean(g.year_published),
            "min_players": clean(g.min_players),
            "max_players": clean(g.max_players),
            "playtime": clean(g.mfg_playtime),
            "num_user_ratings": clean(g.num_user_ratings),
            "main_theme": clean(r["main_theme"]),
            "sub_theme": clean(r.get("sub_theme")),
            "description": clean(r.get("description")),
            "image": f"images/games/{bid}.jpg" if img.exists() else None,
            "box": f"images/boxes/{bid}.webp" if size else None,
            "box_w": size[0] if size else None,
            "box_h": size[1] if size else None,
            "bgg_url": url,
            "is_anchor": norm(r["game"]) in anchor_keys,
        })

    ids = [g["bgg_id"] for g in out]
    if len(ids) != len(set(ids)):
        print("WARNING: the same bgg_id appears twice:", sorted({i for i in ids if ids.count(i) > 1}))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    pubs = sole_publishers()
    credits = [{
        "bgg_id": g["bgg_id"],
        "name": g["name"],
        "bgg_url": g["bgg_url"],
        "publisher": pubs.get(g["bgg_id"]),
    } for g in out if g["box"]]
    BOX_CREDITS.write_text(json.dumps(credits, ensure_ascii=False, indent=1), encoding="utf-8")
    n_box = len(credits)
    missing = [g["name"] for g in out if not g["box"]]
    print(f"Box images: {n_box} of {len(out)}; box-credits.json written "
          f"({sum(c['publisher'] is not None for c in credits)} with a single listed publisher)")
    if missing:
        print("No box image:", missing)
    n_img = sum(g["image"] is not None for g in out)
    n_desc = sum(g["description"] is not None for g in out)
    print(f"Wrote {len(out)} games ({n_img} images, {n_desc} descriptions, "
          f"{sum(g['is_anchor'] for g in out)} anchors) to {OUT}")


if __name__ == "__main__":
    sys.exit(main())
