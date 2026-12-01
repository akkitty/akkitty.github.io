"""% of each year's games that have each of the top 20 mechanics.

Add --flagged to use flagged games only (saved as a separate image).
Add --top10 to draw only the first 10 of the 20.
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, PLOT_LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
FIRST_YEAR, TOP_N = 1980, 20
FLAGGED = "--flagged" in sys.argv[1:]

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
mech = pd.read_parquet(DATA / "mechanics_long.parquet")
every_top = mech[mech.bgg_id.isin(games.bgg_id)].drop_duplicates().mechanic.value_counts().head(TOP_N).index.tolist()
if FLAGGED:
    games = games[games.bgg_id.isin(flags.bgg_id[flags.has_10plus_weight_votes & ~flags.no_mechanic
                                              & flags.has_40plus_ratings])]
mech = mech[mech.bgg_id.isin(games.bgg_id)].drop_duplicates()

# Top mechanics are ranked over the games in use, whatever their year.
top = mech.mechanic.value_counts().head(TOP_N).index.tolist()
# A mechanic keeps the same line style in both versions; newcomers take the freed styles.
free = iter(i for i, name in enumerate(every_top) if name not in top)
slot = {name: every_top.index(name) if name in every_top else next(free) for name in top}
SHOW_N = 10 if "--top10" in sys.argv[1:] else TOP_N
top = top[:SHOW_N]

shown = games[games.year_published.between(FIRST_YEAR, PLOT_LAST_YEAR)]
per_year = shown.groupby("year_published").size()
pairs = mech.merge(shown[["bgg_id", "year_published"]], on="bgg_id")
share = (pairs[pairs.mechanic.isin(top)]
         .groupby(["year_published", "mechanic"]).size()
         .unstack(fill_value=0)
         .reindex(index=per_year.index, columns=top, fill_value=0)
         .div(per_year, axis=0) * 100)

HUES = ["#2a78d6", "#1baf7a", "#eda100", "#008300",
        "#4a3aa7", "#e34948", "#e87ba4", "#eb6834"]
STYLES = ["-", (0, (5, 2)), (0, (1.2, 1.2))]  # ranks 1-8, 9-16, 17-20
INK, MUTED, GRID, SURFACE = "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"

plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(16, 10), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
years = share.index.astype(int)
for name in top:
    i = slot[name]
    ax.plot(years, share[name], color=HUES[i % 8], ls=STYLES[i // 8], lw=1.8)

ymax = share.values.max() * 1.04
ax.set_ylim(0, ymax)
last = years.max()
ax.set_xlim(years.min(), last)

# Spread the end labels so they don't overlap, keeping their order.
gap = ymax / 38
order = share.iloc[-1].sort_values().index.tolist()
pos = []
for name in order:
    y = share[name].iloc[-1]
    pos.append(max(y, pos[-1] + gap) if pos else max(y, gap / 2))
for name, y_label in zip(order, pos):
    i = slot[name]
    y_end = share[name].iloc[-1]
    ax.plot([last, last + 0.6, last + 1.8, last + 3.2],
            [y_end, y_end, y_label, y_label],
            color=HUES[i % 8], ls=STYLES[i // 8], lw=1.4, clip_on=False)
    ax.text(last + 3.5, y_label, f"{name}  {y_end:.0f}%", va="center",
            fontsize=10.5, color=INK, clip_on=False)

ax.set_xticks(list(range(FIRST_YEAR, PLOT_LAST_YEAR - 1, 5)) + [PLOT_LAST_YEAR])
ax.yaxis.set_major_formatter(lambda v, _: f"{v:.0f}%")
ax.grid(axis="y", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=11)
ax.set_xlabel("Year published", color=MUTED, fontsize=11)
ax.set_title(f"Share of each year's games using the top {SHOW_N} mechanics, "
             f"{FIRST_YEAR}–{last}" + (", flagged games only" if FLAGGED else ""), loc="left", color=INK, fontsize=15, pad=16)
fig.subplots_adjust(left=0.045, right=0.78, top=0.93, bottom=0.07)
out = OUT / ("mechanic_share_by_year" + ("_top10" if SHOW_N == 10 else "") + ("_flagged" if FLAGGED else "") + ".png")
mark_incomplete(ax)
fig.savefig(out, facecolor=SURFACE)
print(out, "| games:", len(shown), "| of", len(games))
print("new in top:", [n for n in top if n not in every_top], "| dropped:", [n for n in every_top if n not in top]) if SHOW_N == TOP_N else print("shown:", top)
print(per_year.loc[[1980, 2000, 2020, PLOT_LAST_YEAR]].to_string())
print(share.loc[[1980, 2000, 2020, PLOT_LAST_YEAR]].T.round(1).to_string())
