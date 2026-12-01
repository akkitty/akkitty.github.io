"""Scatter plot: number of user ratings against BoardGameGeek's Bayesian average rating, one dot per game."""
from pathlib import Path

import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from matplotlib.ticker import FuncFormatter, NullLocator

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
d = games[(games.bayes_avg_rating > 0) & games.num_user_ratings.notna()]

BLUE, INK, MUTED, GRID, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(16, 8), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
ax.scatter(d.bayes_avg_rating, d.num_user_ratings, s=9, color=BLUE, alpha=0.25, linewidths=0)
ax.set_yscale("log")
ax.set_yticks([30, 100, 300, 1000, 3000, 10000, 30000, 100000])
ax.yaxis.set_minor_locator(NullLocator())
ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:,.0f}"))
ax.set_ylim(d.num_user_ratings.min() * 0.85, d.num_user_ratings.max() * 1.4)
ax.grid(color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=12)
ax.set_xlabel("Bayesian average rating (BoardGameGeek's adjusted rating)", color=MUTED, fontsize=12)
ax.set_ylabel("Number of user ratings (log scale)", color=MUTED, fontsize=12)
ax.set_title("Number of user ratings against Bayesian average rating", loc="left", color=INK, fontsize=16, pad=14)
ax.text(0.01, 0.97, f"{len(d):,} games, one dot each", transform=ax.transAxes, ha="left", va="top", fontsize=12, color=INK)
fig.tight_layout()
fig.savefig(OUT / "ratings_vs_bayes.png", facecolor=SURFACE)
b = d.bayes_avg_rating
print("games:", len(d), "| left out:", len(games) - len(d), "| bayes min/median/max:", round(b.min(), 2),
      round(b.median(), 2), round(b.max(), 2), "| share 5.4-5.7:", round(b.between(5.4, 5.7).mean(), 3))
