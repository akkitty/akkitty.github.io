"""The 100 games with the most user ratings per year since release: ratings / (LAST_YEAR - year + 1), LAST_YEAR from snapshot.py (default 2021)."""
from pathlib import Path

import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
TOP = 100

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])].copy()
# BGG rank among all non-duplicate games, including those with no year.
games["bgg_rank"] = games.bayes_avg_rating.rank(ascending=False, method="min").astype(int)
no_year = games.year_published.isna().sum()
after = (games.year_published > LAST_YEAR).sum()
dated = games[games.year_published.notna() & (games.year_published <= LAST_YEAR)].copy()
dated["ratings_per_year"] = dated.num_user_ratings / (LAST_YEAR - dated.year_published + 1)
top = dated.sort_values(["ratings_per_year", "bgg_id"], ascending=[False, True]).head(TOP)
top = top[["name", "year_published", "ratings_per_year", "num_user_ratings", "bgg_rank"]].copy()
top.insert(0, "position", range(1, len(top) + 1))
top.year_published = top.year_published.astype(int)
top.to_csv(OUT / "most_rated_per_year.csv", index=False)

BLUE, INK, MUTED, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(11, 28), dpi=110, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
y = range(len(top))
ax.barh(y, top.ratings_per_year, color=BLUE, height=0.72)
labels = [f"{p}. {name} ({year})" for p, name, year in zip(top.position, top["name"], top.year_published)]
ax.set_yticks(list(y), labels)
for i, (v, n, r) in enumerate(zip(top.ratings_per_year, top.num_user_ratings, top.bgg_rank)):
    ax.text(v + top.ratings_per_year.max() * 0.01, i, f"{v:,.0f}/yr  ({int(n):,} total, rank {r:,})",
            va="center", fontsize=9, color=INK)
ax.set_ylim(len(top) - 0.4, -0.6)
ax.set_xlim(0, top.ratings_per_year.max() * 1.35)
ax.set_xticks([])
for side in ax.spines.values():
    side.set_visible(False)
ax.tick_params(colors=INK, length=0, labelsize=9.5)
ax.set_title(f"The {TOP} games with the most user ratings per year since release", loc="left",
             color=INK, fontsize=15, pad=10)
fig.tight_layout()
fig.savefig(OUT / "most_rated_per_year.png", facecolor=SURFACE)

print("games (non-duplicate):", len(games), "| no year, left out:", no_year, "| after", LAST_YEAR, "left out:", after,
      "| ranked by ratings per year:", len(dated), "| shown:", len(top))
print(top.head(10).to_string(index=False))
print("100th:", top.iloc[-1].to_dict())
