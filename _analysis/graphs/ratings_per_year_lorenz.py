"""Lorenz curve of user ratings per year since release, ratings / (LAST_YEAR - year + 1), LAST_YEAR from snapshot.py (default 2021), with the Gini coefficient: all games."""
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

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games.merge(flags[["bgg_id", "duplicate_edition"]], on="bgg_id")
g = games[~games.duplicate_edition & games.num_user_ratings.notna()]
no_year = int(g.year_published.isna().sum())
after = int((g.year_published > LAST_YEAR).sum())
g = g[g.year_published.notna() & (g.year_published <= LAST_YEAR)]

x = np.sort((g.num_user_ratings / (LAST_YEAR - g.year_published + 1)).to_numpy(dtype=float))
n = len(x)
share_games = np.arange(n + 1) / n * 100
share_ratings = np.concatenate([[0], np.cumsum(x)]) / x.sum() * 100
gini = 2 * np.sum(np.arange(1, n + 1) * x) / (n * x.sum()) - (n + 1) / n

INK, MUTED, GRID, SURFACE = "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(10, 10), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
ax.plot([0, 100], [0, 100], color=MUTED, lw=1.4, ls="--", label="Line of equality (every game has the same rate)")
ax.fill_between(share_games, share_ratings, share_games, color="#2a78d6", alpha=0.10, lw=0)
ax.plot(share_games, share_ratings, color="#2a78d6", lw=2.6, label="Lorenz curve of ratings per year")
ax.text(8, 74, f"Gini coefficient: {gini:.3f}", fontsize=18, color=INK)
ax.text(8, 69, f"{n:,} games; {no_year} with no year left out\nRatings per year = ratings / ({LAST_YEAR} - year published + 1)",
        fontsize=12, color=MUTED, va="top", linespacing=1.5)
ax.set_xlim(0, 100)
ax.set_ylim(0, 100)
ax.set_aspect("equal")
ax.set_xticks(range(0, 101, 10))
ax.set_yticks(range(0, 101, 10))
ax.xaxis.set_major_formatter(lambda v, _: f"{v:.0f}%")
ax.yaxis.set_major_formatter(lambda v, _: f"{v:.0f}%")
ax.grid(color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=12)
ax.set_xlabel("Cumulative share of games, from fewest to most ratings per year", color=MUTED, fontsize=12)
ax.set_ylabel("Cumulative share of the sum of ratings per year", color=MUTED, fontsize=12)
ax.set_title("Lorenz curve of user ratings per year since release", loc="left", color=INK, fontsize=16, pad=14)
ax.legend(frameon=False, loc="upper left", fontsize=11)
fig.tight_layout()
fig.savefig(OUT / "ratings_per_year_lorenz.png", facecolor=SURFACE)

print("games:", n, "| no year, left out:", no_year, "| after", LAST_YEAR, "left out:", after,
      "| sum per year:", round(x.sum()), "| median:", round(float(np.median(x)), 2), "| min:", x[0], "| Gini:", round(gini, 4))
print("years before 1 CE:", int((g.year_published < 1).sum()), f"| year {LAST_YEAR}:", int((g.year_published == LAST_YEAR).sum()),
      f"| {LAST_YEAR} share of sum:", round((g.num_user_ratings / (LAST_YEAR - g.year_published + 1))[g.year_published == LAST_YEAR].sum() / x.sum() * 100, 1))
for p in (50, 90):
    print(f"bottom {p}% of games hold {np.interp(p, share_games, share_ratings):.1f}% of ratings per year")
