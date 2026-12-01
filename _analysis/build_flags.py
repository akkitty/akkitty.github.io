"""Tag each game for analysis. Writes game_flags.parquet; changes no other table.

Usage: python -I build_flags.py [--data DIR] [--raw DIR] [--last-year YEAR] [--out FILE]
By default it reads the 2021 tables and writes the file beside them.

Duplicates: rows with the same name (ignoring capitals) and at least one designer in common are one
game. The row with the most user ratings is kept (ties: newer year, then higher id) and the others get
duplicate_edition = True, with duplicate_of = the kept bgg_id. Same name with different designers is
not a duplicate. A row with no named designer is never marked, as there is nothing to compare.
Reprints under a different name (special, anniversary, big box editions) are listed by hand in
SAME_GAME below; there the original is kept whatever its ratings.
"""
import argparse
from pathlib import Path

import pandas as pd

# Thresholds: change here, then run again.
MIN_WEIGHT_VOTES = 10
MIN_USER_RATINGS = 40

ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("--data", type=Path, default=Path.home() / "Downloads/Pudding Cup/Data/threnjen_parquet")
ap.add_argument("--raw", type=Path, help="raw CSV folder of the same dataset, for designers_reduced.csv",
                default=Path.home() / "Downloads/Pudding Cup/Data/boardgames_threnjen/datasets/threnjen/board-games-database-from-boardgamegeek/versions/4")
ap.add_argument("--last-year", type=int, help="games published later are ignored when looking for duplicates")
ap.add_argument("--out", type=Path, help="default: game_flags.parquet inside --data")
args = ap.parse_args()
out = args.out or args.data / "game_flags.parquet"

games = pd.read_parquet(args.data / "games.parquet", columns=["bgg_id", "name", "year_published", "num_weight_votes", "num_user_ratings"])
with_mechanic = pd.read_parquet(args.data / "mechanics_long.parquet", columns=["bgg_id"]).bgg_id.unique()

# Placeholder columns that do not identify a person.
NOT_A_PERSON = ["Low-Exp Designer", "(Uncredited)"]

table = pd.read_csv(args.raw / "designers_reduced.csv", encoding="utf-8-sig").set_index("BGGId")
assert games.bgg_id.isin(table.index).all(), "--raw and --data come from different datasets"
table = table.drop(columns=NOT_A_PERSON, errors="ignore")


def duplicates():
    """{removed bgg_id: kept bgg_id}"""
    pool = games if args.last_year is None else games[~(games.year_published > args.last_year).fillna(False)]
    key = pool["name"].astype(str).str.strip().str.casefold()
    pool = pool.assign(key=key)[key.duplicated(keep=False)]
    order = pool.assign(year=pool.year_published.astype("float64").fillna(float("-inf"))).sort_values(
        ["num_user_ratings", "year", "bgg_id"], ascending=False)
    removed = {}
    for _, group in order.groupby("key", sort=False):
        clusters = []  # [ids, designers]; rows linked through any shared designer
        for i in group.bgg_id:
            row = table.loc[i]
            ids, people = [i], set(row.index[row == 1])
            for other in [c for c in clusters if c[1] & people]:
                ids, people = other[0] + ids, people | other[1]
                clusters.remove(other)
            clusters.append([ids, people])
        rank = {i: n for n, i in enumerate(group.bgg_id)}  # 0 = most rated
        for ids, _people in clusters:
            keep = min(ids, key=rank.get)
            removed.update({i: keep for i in ids if i != keep})
    return removed


# Reprints whose name differs from the original, so the name rule cannot see them.
# {reprint bgg_id: original bgg_id}. Only same-rules reprints (new components, bundled expansions);
# editions that change the rules (Agricola Revised, Viticulture Essential, Vinhos Deluxe, Clash of
# Cultures Monumental, second editions) stay separate games. Ids missing from the data are skipped.
SAME_GAME = {
    363622: 84876,   # The Castles of Burgundy: Special Edition -> The Castles of Burgundy
    160069: 9209,    # Ticket to Ride: 10th Anniversary -> Ticket to Ride
    329841: 14996,   # Ticket to Ride: Europe - 15th Anniversary -> Ticket to Ride: Europe
    255668: 163068,  # Trickerion: Collector's Edition -> Trickerion: Legends of Illusion
    296100: 144344,  # Rococo: Deluxe Edition -> Rococo
    248562: 96848,   # Mage Knight: Ultimate Edition -> Mage Knight Board Game
    286749: 43015,   # Hansa Teutonica: Big Box -> Hansa Teutonica
    359609: 205637,  # Arkham Horror: The Card Game (Revised Core Set) -> Arkham Horror: The Card Game
    349067: 77423,   # The Lord of the Rings: The Card Game - Revised Core Set -> the 2011 core set
}

removed = duplicates()
present = set(games.bgg_id)
removed.update({k: v for k, v in SAME_GAME.items() if k in present and v in present})

flags = pd.DataFrame({
    "bgg_id": games.bgg_id,
    f"has_{MIN_WEIGHT_VOTES}plus_weight_votes": games.num_weight_votes >= MIN_WEIGHT_VOTES,
    "no_mechanic": ~games.bgg_id.isin(with_mechanic),
    f"has_{MIN_USER_RATINGS}plus_ratings": games.num_user_ratings >= MIN_USER_RATINGS,
    "duplicate_edition": games.bgg_id.isin(removed),
    "duplicate_of": games.bgg_id.map(removed).astype("Int64"),
})
assert flags.bgg_id.is_unique and len(flags) == len(games)
assert not flags.drop(columns="duplicate_of").isna().any().any()
assert not set(removed) & set(removed.values()), "a kept game was also marked as a duplicate"
flags.to_parquet(out, index=False)

weight_col, none_col, ratings_col = flags.columns[1:4]
print("wrote", out)
for c in (weight_col, none_col, ratings_col):
    print(f"  {c:28s} true for {int(flags[c].sum()):6d} of {len(flags)}")
passes = flags[weight_col] & ~flags[none_col] & flags[ratings_col]
print(f"  duplicate_edition            true for {len(removed):6d} of {len(flags)} ({len(set(removed.values()))} games kept)")
print(f"  passes all three (enough votes and ratings, has a mechanic): {int(passes.sum())}, "
      f"{int((passes & ~flags.duplicate_edition).sum())} after removing duplicates")
