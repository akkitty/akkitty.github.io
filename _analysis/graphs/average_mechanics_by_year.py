"""Average mechanics per game by publication year, with T bars of 1 standard deviation each way.

Counts games with at least one mechanic listed, as the analysis page does.
"""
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
FIRST = 1980

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition]) & (games.year_published.between(FIRST, PLOT_LAST_YEAR))]
count = pd.read_parquet(DATA / "mechanics_long.parquet").drop_duplicates().groupby("bgg_id").size()
n = games.bgg_id.map(count).fillna(0)
used = games.assign(n=n)[n > 0]
s = used.groupby("year_published").n.agg(["mean", "std", "size"])
years, last = s.index.astype(int), int(s.index.max())

BLUE, INK, MUTED, GRID, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(16, 8), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
ax.errorbar(years, s["mean"], yerr=s["std"], color=BLUE, lw=2.2, marker="o", ms=6,
            ecolor=MUTED, elinewidth=1.2, capsize=5, capthick=1.2,
            label="Average, with 1 standard deviation above and below")
for year in sorted({FIRST, 1990, 2000, 2010, 2020, last}):
    ax.annotate(f"{s['mean'].loc[year]:.1f}", (year, s["mean"].loc[year]), xytext=(7, 7),
                textcoords="offset points", fontsize=11, color=INK,
                bbox=dict(facecolor=SURFACE, edgecolor="none", pad=0.5))
ax.set_xlim(FIRST - 0.8, last + 0.8)
ax.set_ylim(0, (s["mean"] + s["std"]).max() * 1.1)
ax.set_xticks(list(range(FIRST, PLOT_LAST_YEAR - 1, 5)) + [last])
ax.grid(axis="y", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=12)
ax.set_xlabel("Year published", color=MUTED, fontsize=12)
ax.set_ylabel("Mechanics per game", color=MUTED, fontsize=12)
ax.set_title(f"Average mechanics per game by publication year, {FIRST}–{last}", loc="left", color=INK, fontsize=16, pad=14)
ax.legend(frameon=False, loc="upper left", fontsize=11)
fig.tight_layout()
mark_incomplete(ax)
fig.savefig(OUT / "average_mechanics_by_year.png", facecolor=SURFACE)

print("games used:", len(used), "| left out, no mechanic:", int((n == 0).sum()), "| from", len(games))
print(s.loc[[1980, 1990, 2000, 2010, 2020, PLOT_LAST_YEAR]].round(2).to_string())
