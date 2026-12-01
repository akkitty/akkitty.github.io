"""Publisher playtime by publication year as candlesticks.

Each candle: body = middle half of the year's games (25th to 75th percentile),
wick = 10th to 90th percentile, tick across the body = median.
"""
from pathlib import Path

import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from matplotlib.lines import Line2D
from matplotlib.patches import Patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, PLOT_LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
FIRST = 1980

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition]) & (games.year_published.between(FIRST, PLOT_LAST_YEAR))]
used = games[games.mfg_playtime.notna()]
q = used.mfg_playtime.astype(float).groupby(used.year_published).quantile([.1, .25, .5, .75, .9]).unstack()
q.columns = ["p10", "p25", "p50", "p75", "p90"]
years, last = q.index.astype(int), int(q.index.max())

BLUE, INK, MUTED, GRID, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(16, 8), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
ax.vlines(years, q.p10, q.p90, color=MUTED, lw=1.4, zorder=2)
ax.bar(years, q.p75 - q.p25, bottom=q.p25, width=0.64, color=BLUE, zorder=3)
ax.hlines(q.p50, years - 0.4, years + 0.4, color=INK, lw=2.4, zorder=4)
ax.set_xlim(FIRST - 1, last + 1)
ax.set_ylim(0, q.p90.max() * 1.08)
ax.set_xticks(list(range(FIRST, PLOT_LAST_YEAR - 1, 5)) + [last])
ax.grid(axis="y", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=12)
ax.set_xlabel("Year published", color=MUTED, fontsize=12)
ax.set_ylabel("Publisher's playtime, minutes", color=MUTED, fontsize=12)
ax.set_title(f"Playtime by publication year, {FIRST}–{last}", loc="left", color=INK, fontsize=16, pad=14)
ax.legend(handles=[Line2D([], [], color=INK, lw=2.4, label="Median"),
                   Patch(color=BLUE, label="Middle half of games (25th to 75th percentile)"),
                   Line2D([], [], color=MUTED, lw=1.4, label="10th to 90th percentile")],
          frameon=False, loc="upper right", fontsize=11)
fig.tight_layout()
mark_incomplete(ax)
fig.savefig(OUT / "playtime_by_year.png", facecolor=SURFACE)

print("games used:", len(used), "| no playtime:", len(games) - len(used))
print(q.loc[[1980, 1990, 2000, 2010, 2020, PLOT_LAST_YEAR]].to_string())
