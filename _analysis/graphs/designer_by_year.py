"""Reiner Knizia: games published per year, and each game's average rating by publication year."""
from pathlib import Path

import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, PLOT_LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
DESIGNER = "Reiner Knizia"

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
designers = pd.read_csv(RAW / "designers_reduced.csv", encoding="utf-8-sig", usecols=["BGGId", DESIGNER])
his = games[games.bgg_id.isin(designers.BGGId[designers[DESIGNER] == 1])]
dated = his[his.year_published.between(-10000, PLOT_LAST_YEAR)].astype({"year_published": int})
first, last = dated.year_published.min(), min(int(games.year_published.max()), PLOT_LAST_YEAR)

DOT, INK, MUTED, GRID, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"


def chart(title):
    fig, ax = plt.subplots(figsize=(16, 7.5), dpi=150, facecolor=SURFACE)
    ax.set_facecolor(SURFACE)
    ax.set_xlim(first - 1, last + 1)
    ax.set_xticks(range(-(-first // 5) * 5, last + 1, 5))
    ax.grid(axis="y", color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    for side in ("top", "right", "left"):
        ax.spines[side].set_visible(False)
    ax.spines["bottom"].set_color(GRID)
    ax.tick_params(colors=MUTED, length=0, labelsize=12)
    ax.set_xlabel("Year published", color=MUTED, fontsize=12)
    ax.set_title(title, loc="left", color=INK, fontsize=16, pad=16)
    return fig, ax


per_year = dated.year_published.value_counts().reindex(range(first, last + 1), fill_value=0)
fig, ax = chart(f"Games designed by {DESIGNER}, by publication year ({len(dated)} games)")
ax.bar(per_year.index, per_year.values, width=0.75, color=DOT)
for year, v in per_year[per_year > 0].items():
    ax.text(year, v + 0.2, str(v), ha="center", va="bottom", fontsize=9, color=INK)
ax.set_ylim(0, per_year.max() * 1.12)
ax.set_ylabel("Games", color=MUTED, fontsize=12)
fig.tight_layout()
mark_incomplete(ax)
fig.savefig(OUT / "knizia_games_per_year.png", facecolor=SURFACE)

fig, ax = chart(f"Average rating of {DESIGNER}'s games, by publication year ({len(dated)} games, one dot each)")
ax.scatter(dated.year_published, dated.avg_rating, s=38, color=DOT, alpha=0.6, edgecolors=SURFACE, linewidths=0.8)
ax.set_ylabel("Average user rating (out of 10)", color=MUTED, fontsize=12)
fig.tight_layout()
mark_incomplete(ax)
fig.savefig(OUT / "knizia_ratings_by_year.png", facecolor=SURFACE)

print("games:", len(his), "| with a year:", len(dated), "| years:", first, "to", dated.year_published.max())
print("rating min/median/max:", dated.avg_rating.min().round(2), dated.avg_rating.median().round(2), dated.avg_rating.max().round(2))
print("user ratings min/median:", dated.num_user_ratings.min(), dated.num_user_ratings.median(),
      "| busiest:", per_year.idxmax(), per_year.max())
