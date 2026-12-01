"""Share of the sum of ratings per year held by the top X% of games, ranked by Bayesian average rating.

Ratings per year = num_user_ratings / (LAST_YEAR - year_published + 1). Games with no year are left out."""
from pathlib import Path

import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
MARKS = (1, 5, 10, 20, 50)

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games.merge(flags[["bgg_id", "duplicate_edition"]], on="bgg_id")
g = games[~games.duplicate_edition]
no_year = int(g.year_published.isna().sum())
after = int((g.year_published > LAST_YEAR).sum())
g = g[g.year_published.notna() & (g.year_published <= LAST_YEAR)]
g = g.assign(rate=g.num_user_ratings / (LAST_YEAR - g.year_published + 1))
missing = int(g.bayes_avg_rating.isna().sum())
zero = int((g.bayes_avg_rating == 0).sum())
# Games with no Bayesian rating (missing or zero) are unranked, so they go last.
g = g.assign(score=g.bayes_avg_rating.where(g.bayes_avg_rating > 0))
g = g.sort_values(["score", "bgg_id"], ascending=[False, True], na_position="last")
n = len(g)
total = g.rate.sum()
x = np.arange(n + 1) / n * 100
y = np.concatenate([[0], g.rate.cumsum().to_numpy() / total * 100])

INK, MUTED, GRID, SURFACE = "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(16, 8), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
ax.plot(x, y, color="#2a78d6", lw=2.6, label="Top games by Bayesian average rating")
ax.plot([0, 100], [0, 100], color=MUTED, lw=1.4, ls="--", label="Equal share")
for p in MARKS:
    k = round(n * p / 100)
    ax.plot(x[k], y[k], "o", color="#2a78d6", ms=6)
    ax.annotate(f"Top {p}%: {y[k]:.1f}%", (x[k], y[k]), textcoords="offset points",
                xytext=(9, -6), ha="left", va="top", fontsize=11, color=INK)
    print(f"top {p}%: {k} games hold {y[k]:.1f}%")
print("games:", n, "| no year, left out:", no_year, "| after", LAST_YEAR, "left out:", after, "| sum per year:", round(total), "| bayes missing:", missing, "| zero:", zero,
      "| missing num_user_ratings:", int(g.num_user_ratings.isna().sum()),
      "| bayes min:", g.bayes_avg_rating.min())
ax.set_xlim(0, 100)
ax.set_ylim(0, 102)
ax.set_xticks(range(0, 101, 10))
ax.set_yticks(range(0, 101, 10))
ax.grid(axis="y", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=12)
ax.set_xlabel(f"Top X% of {n:,} games, highest Bayesian average rating first ({no_year} with no year left out)\n"
              f"Ratings per year = ratings / ({LAST_YEAR} - year published + 1)", color=MUTED, fontsize=12)
ax.set_ylabel("Cumulative share of the sum of ratings per year (%)", color=MUTED, fontsize=12)
ax.set_title("Share of ratings per year since release held by the top-ranked games", loc="left", color=INK, fontsize=16, pad=14)
ax.legend(frameon=False, loc="lower right", fontsize=11)
fig.tight_layout()
fig.savefig(OUT / "ratings_per_year_share_by_rank.png", facecolor=SURFACE)
