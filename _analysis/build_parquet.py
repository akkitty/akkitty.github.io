"""Step 1: raw BGG CSVs -> analysis-ready Parquet tables.

Based on Scripts/build_threnjen_parquet.py, with the same data changes. Added:
a column check, protection against overwriting, and a saved report.

Usage: python -I build_parquet.py <folder with the raw CSVs> <output folder> [--overwrite]
"""
import argparse
import ast
import re
import warnings
from pathlib import Path

import pandas as pd

# Harmless with a few hundred tag columns.
warnings.simplefilter("ignore", pd.errors.PerformanceWarning)

# Our name -> column name in the raw games.csv.
# If a newer dataset uses different names, change the right-hand side only.
SOURCE_COLUMNS = {
    "bgg_id": "BGGId",
    "name": "Name",
    "year_published": "YearPublished",
    "game_weight": "GameWeight",
    "min_players": "MinPlayers",
    "max_players": "MaxPlayers",
    "best_players": "BestPlayers",
    "good_players": "GoodPlayers",
    "mfg_playtime": "MfgPlaytime",
    "com_min_playtime": "ComMinPlaytime",
    "com_max_playtime": "ComMaxPlaytime",
    "avg_rating": "AvgRating",
    "bayes_avg_rating": "BayesAvgRating",
    "num_user_ratings": "NumUserRatings",
    "num_weight_votes": "NumWeightVotes",
    "num_owned": "NumOwned",
}

ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("src", type=Path)
ap.add_argument("out", type=Path)
ap.add_argument("--overwrite", action="store_true")
args = ap.parse_args()
src, out = args.src, args.out

missing_files = [f for f in ("games.csv", "mechanics.csv", "themes.csv") if not (src / f).is_file()]
if missing_files:
    raise SystemExit(f"Missing in {src}: {missing_files}")
if (out / "games.parquet").exists() and not args.overwrite:
    raise SystemExit(f"{out} already has tables. Choose another folder, or add --overwrite.")

raw = pd.read_csv(src / "games.csv", encoding="utf-8-sig")
missing = [c for c in SOURCE_COLUMNS.values() if c not in raw.columns]
if missing:
    raise SystemExit(f"games.csv is missing columns {missing}.\nIt has: {list(raw.columns)}\n"
                     "Update SOURCE_COLUMNS at the top of build_parquet.py.")
if not raw[SOURCE_COLUMNS["bgg_id"]].is_unique:
    raise SystemExit("games.csv has repeated game IDs.")
out.mkdir(parents=True, exist_ok=True)


def col(name):
    return raw[SOURCE_COLUMNS[name]]


def zero_na(name, dtype):
    """The source uses 0 for "unknown"."""
    s = col(name).astype("float64").where(col(name) != 0)
    return s.astype(dtype)


unreadable_lists = 0


def parse_list(v):
    global unreadable_lists
    try:
        return [int(x) for x in ast.literal_eval(v)]
    except Exception:
        unreadable_lists += 1
        return []


# ---- games -----------------------------------------------------------------
g = pd.DataFrame({"bgg_id": col("bgg_id").astype("int32"), "name": col("name")})
g["year_published"] = zero_na("year_published", "Int16")
g["game_weight"] = zero_na("game_weight", "Float32")
g["min_players"] = zero_na("min_players", "Int16")
g["max_players"] = zero_na("max_players", "Int16")
g["best_players"] = zero_na("best_players", "Int8")
g["good_players"] = col("good_players").map(parse_list)
g["mfg_playtime"] = zero_na("mfg_playtime", "Int32")
g["com_min_playtime"] = zero_na("com_min_playtime", "Int32")
g["com_max_playtime"] = zero_na("com_max_playtime", "Int32")
g["avg_rating"] = col("avg_rating").astype("float32")
g["bayes_avg_rating"] = col("bayes_avg_rating").astype("float32")
g["num_user_ratings"] = col("num_user_ratings").astype("int32")
g["num_weight_votes"] = col("num_weight_votes").astype("int32")
g["num_owned"] = col("num_owned").astype("int32")

# flags instead of silently changing suspicious rows
g["flag_players_min_gt_max"] = (g["min_players"] > g["max_players"]).fillna(False)
g["flag_playtime_min_gt_max"] = (g["com_min_playtime"] > g["com_max_playtime"]).fillna(False)
g["flag_ratings_500plus"] = g["num_user_ratings"] >= 500
g.to_parquet(out / "games.parquet", index=False)


# ---- tag tables ------------------------------------------------------------
def tags(file, prefix, label):
    t = pd.read_csv(src / file, encoding="utf-8-sig")
    id_col = SOURCE_COLUMNS["bgg_id"]
    assert t[id_col].is_unique and set(t[id_col]) == set(raw[id_col]), f"{file}: game IDs differ from games.csv"
    t = t.set_index(id_col).loc[raw[id_col]]
    t.columns = [re.sub("^" + prefix, "", c).strip() for c in t.columns]
    assert not pd.Index(t.columns).duplicated().any(), f"{file}: repeated tag names"
    assert t.isin([0, 1]).all().all(), f"{file}: expected only 0/1 tag columns"
    wide = t.astype("int8").reset_index().rename(columns={id_col: "bgg_id"})
    wide["bgg_id"] = wide["bgg_id"].astype("int32")
    wide.to_parquet(out / f"{label}s_wide.parquet", index=False)

    stacked = t.stack()
    stacked = stacked[stacked == 1].reset_index()
    stacked.columns = ["bgg_id", label, "v"]
    long = stacked[["bgg_id", label]].copy()
    long["bgg_id"] = long["bgg_id"].astype("int32")
    long[label] = long[label].astype("category")
    long.to_parquet(out / f"{label}s_long.parquet", index=False)
    assert len(long) == int(t.values.sum())  # round-trip check
    return t, long


m, mlong = tags("mechanics.csv", "", "mechanic")
th, thlong = tags("themes.csv", "Theme_", "theme")

# ---- report ----------------------------------------------------------------
report = [f"source folder: {src}", f"games: {len(g)}",
          f"year range: {g.year_published.min()} to {g.year_published.max()}"]
for c in ["year_published", "game_weight", "min_players", "max_players", "best_players",
          "mfg_playtime", "com_min_playtime", "com_max_playtime"]:
    report.append(f"  {c:18s} missing {int(g[c].isna().sum()):6d}  ({g[c].isna().mean():.1%})")
report += [
    f"unreadable good_players values: {unreadable_lists}",
    f"flags: players min>max {int(g.flag_players_min_gt_max.sum())}, playtime min>max "
    f"{int(g.flag_playtime_min_gt_max.sum())}, 500+ ratings {int(g.flag_ratings_500plus.sum())}",
    f"mechanics: {m.shape[1]} tags, {len(mlong)} pairs, {int((m.sum(axis=1) == 0).sum())} games with none",
    f"themes: {th.shape[1]} tags, {len(thlong)} pairs, {int((th.sum(axis=1) == 0).sum())} games with none",
]
(out / "build_report.txt").write_text("\n".join(report) + "\n", encoding="utf-8")
print("\n".join(report))
