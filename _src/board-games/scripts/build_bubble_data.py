"""Build static/data/bubble-games.json for section 3 (the bubble map).

Joins the user's hand-themed game list (scripts/data/board_game_themes.csv) to the
BoardGameGeek tables (games.parquet, game_flags.parquet) by name.

Run from anywhere:
    python -I scripts/build_bubble_data.py

Paths (environment variables, all optional):
    PUDDING_DATA   folder with games.parquet and game_flags.parquet
                   (default: ~/Downloads/Pudding Cup/Data/threnjen_parquet)
    BUBBLE_CSV     the game list (default: scripts/data/board_game_themes.csv)

Rules
- Duplicate editions (game_flags.duplicate_edition) are always left out.
- Names are matched after trimming and ignoring capitals.
- Names that still match several games take the most rated one. In the current list:
  Eclipse, Trajan, Samurai, Port Royal (the script prints every such case it finds).
- If the CSV has a `description` column it is used; otherwise description is null.
- Images: static/images/games/<bgg_id>.jpg if that file exists, else null.
- Anchors: the storyboard's first choice per theme, else the backup, if it is in the
  list with that main_theme. If neither fits, the first choice is still used when it is
  in the list (and a warning is printed); see ANCHORS.
"""

import json
import os
import sys
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
SITE = HERE.parent
DATA = Path(os.environ.get(
    "PUDDING_DATA", Path.home() / "Downloads" / "Pudding Cup" / "Data" / "threnjen_parquet"))
CSV = Path(os.environ.get("BUBBLE_CSV", HERE / "data" / "board_game_themes.csv"))
OUT = SITE / "static" / "data" / "bubble-games.json"
IMAGES = SITE / "static" / "images" / "games"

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
    return str(s).strip().casefold()


def clean(v):
    if v is None or (isinstance(v, float) and pd.isna(v)) or v is pd.NA:
        return None
    if hasattr(v, "item"):
        v = v.item()
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v


def main():
    games = pd.read_parquet(DATA / "games.parquet")
    flags = pd.read_parquet(DATA / "game_flags.parquet")
    games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])].copy()
    games["key"] = games.name.map(norm)

    lst = pd.read_csv(CSV, encoding="utf-8-sig")
    lst.columns = [c.strip().lower() for c in lst.columns]
    for c in ("game", "main_theme", "sub_theme"):
        lst[c] = lst[c].astype("string").str.strip()
    lst["main_theme"] = lst.main_theme.str.lower()
    lst["sub_theme"] = lst.sub_theme.str.lower()
    lst["key"] = lst.game.map(norm)

    bad = set(lst.main_theme.dropna()) - set(THEMES) | set(lst.sub_theme.dropna()) - set(THEMES)
    if bad:
        print("WARNING: unknown themes:", sorted(bad))

    counts = games.groupby("key").size()
    multi = sorted(set(lst.key) & set(counts[counts > 1].index))
    for k in multi:
        rows = games[games.key == k].sort_values("num_user_ratings", ascending=False)
        print(f"Several games named {rows.name.iloc[0]!r}: taking bgg_id {rows.bgg_id.iloc[0]} "
              f"({int(rows.num_user_ratings.iloc[0])} ratings) over "
              + ", ".join(f"{b} ({int(n)})" for b, n in zip(rows.bgg_id.iloc[1:], rows.num_user_ratings.iloc[1:])))
    best = games.sort_values("num_user_ratings", ascending=False).drop_duplicates("key")

    merged = lst.merge(best, on="key", how="left", suffixes=("", "_bgg"))
    missing = merged[merged.bgg_id.isna()]
    if len(missing):
        print("WARNING: no match in the data for:", list(missing.game))
    merged = merged[merged.bgg_id.notna()]

    # Anchors
    by_game = {norm(g): t for g, t in zip(merged.game, merged.main_theme)}
    anchor_keys = set()
    for theme, (first, backup) in ANCHORS.items():
        chosen = None
        for name in (first, backup):
            if by_game.get(norm(name)) == theme:
                chosen = name
                break
        if chosen is None and norm(first) in by_game:
            chosen = first
            print(f"WARNING anchor {theme}: neither {first!r} nor {backup!r} has main_theme {theme}; "
                  f"using {first!r} (main_theme {by_game[norm(first)]}) anyway")
        elif chosen is None:
            print(f"WARNING anchor {theme}: neither {first!r} nor {backup!r} is in the list; no anchor")
        elif chosen != first:
            print(f"Anchor {theme}: {first!r} not usable, using backup {chosen!r}")
        if chosen:
            anchor_keys.add(norm(chosen))

    has_desc = "description" in merged.columns
    out = []
    for r in merged.itertuples(index=False):
        bid = int(r.bgg_id)
        img = IMAGES / f"{bid}.jpg"
        desc = clean(getattr(r, "description")) if has_desc else None
        if isinstance(desc, str) and not desc.strip():
            desc = None
        out.append({
            "bgg_id": bid,
            "rank": clean(r.rank),
            "name": r.name,
            "list_name": r.game,
            "year": clean(r.year_published),
            "min_players": clean(r.min_players),
            "max_players": clean(r.max_players),
            "playtime": clean(r.mfg_playtime),
            "num_user_ratings": clean(r.num_user_ratings),
            "main_theme": clean(r.main_theme),
            "sub_theme": clean(r.sub_theme),
            "description": desc,
            "image": f"images/games/{bid}.jpg" if img.exists() else None,
            "bgg_url": f"https://boardgamegeek.com/boardgame/{bid}",
            "is_anchor": norm(r.game) in anchor_keys,
        })

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    n_img = sum(g["image"] is not None for g in out)
    n_desc = sum(g["description"] is not None for g in out)
    print(f"Wrote {len(out)} games ({n_img} images, {n_desc} descriptions, "
          f"{sum(g['is_anchor'] for g in out)} anchors) to {OUT.relative_to(SITE)}")


if __name__ == "__main__":
    sys.exit(main())
