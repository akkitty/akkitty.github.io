"""Average game weight (complexity) by publication year: all games with a weight, and 10+ weight votes."""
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
games = games.merge(flags[["bgg_id", "duplicate_edition", "has_10plus_weight_votes"]], on="bgg_id")
w = games[~games.duplicate_edition & games.game_weight.notna() & (games.year_published.between(FIRST, PLOT_LAST_YEAR))]
sets = [("Games with 10+ weight votes", w[w.has_10plus_weight_votes], "#2a78d6"),
        ("All games with a weight", w, "#eb6834")]
last = int(w.year_published.max())

INK, MUTED, GRID, SURFACE = "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(16, 8), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
for label, d, colour in sets:
    mean = d.groupby("year_published").game_weight.mean()
    years = mean.index.astype(int)
    ax.plot(years, mean, color=colour, lw=2.6, marker="o", ms=4, label=label)
    for year in (FIRST, 2000, last):
        ax.annotate(f"{mean.loc[year]:.2f}", (year, mean.loc[year]), textcoords="offset points",
                    xytext=(0, 10 if colour == "#2a78d6" else -18), ha="center", fontsize=11, color=INK)
    periods = {f"{a}-{b}": (round(d[d.year_published.between(a, b)].game_weight.mean(), 2),
                            round(d[d.year_published.between(a, b)].game_weight.median(), 2),
                            int(d.year_published.between(a, b).sum()))
               for a, b in ((1980, 1984), (1998, 2002), (2008, 2012), (PLOT_LAST_YEAR - 4, PLOT_LAST_YEAR))}
    print(label, "| games:", len(d), "| (mean, median, n):", periods)
ax.set_ylim(1, 3)
ax.set_xlim(FIRST - 1, last + 1)
ax.set_xticks(list(range(FIRST, PLOT_LAST_YEAR - 1, 5)) + [last])
ax.grid(axis="y", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=12)
ax.set_xlabel("Year published", color=MUTED, fontsize=12)
ax.set_ylabel("Average weight, on a 1 to 5 scale (axis shows 1 to 3)", color=MUTED, fontsize=12)
ax.set_title(f"Average game weight (complexity) by publication year, {FIRST}–{last}", loc="left", color=INK, fontsize=16, pad=14)
ax.legend(frameon=False, loc="upper left", fontsize=11)
fig.tight_layout()
mark_incomplete(ax)
fig.savefig(OUT / "weight_by_year.png", facecolor=SURFACE)
