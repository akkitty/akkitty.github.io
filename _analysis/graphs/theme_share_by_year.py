"""% of each year's games with each of the top 20 themes, one line per theme.

Add --top10 to draw only the first 10 of them (saved as a separate image).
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
FIRST_YEAR = 1980
TOP_N = 10 if "--top10" in sys.argv[1:] else 20

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
themes = pd.read_parquet(DATA / "themes_long.parquet")
themes = themes[themes.bgg_id.isin(games.bgg_id)].drop_duplicates()

# Top themes are ranked over all remaining games, whatever their year.
top = themes.theme.value_counts().head(TOP_N).index.tolist()

shown = games[games.year_published.between(FIRST_YEAR, PLOT_LAST_YEAR)]
per_year = shown.groupby("year_published").size()
pairs = themes.merge(shown[["bgg_id", "year_published"]], on="bgg_id")
share = (pairs[pairs.theme.isin(top)]
         .groupby(["year_published", "theme"]).size()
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
for i, name in enumerate(top):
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
    i = top.index(name)
    y_end = share[name].iloc[-1]
    ax.plot([last, last + 0.6, last + 1.8, last + 3.2], [y_end, y_end, y_label, y_label],
            color=HUES[i % 8], ls=STYLES[i // 8], lw=1.4, clip_on=False)
    ax.text(last + 3.5, y_label, f"{name}  {y_end:.0f}%", va="center",
            fontsize=10.5, color=INK, clip_on=False)

ax.set_xticks(list(range(FIRST_YEAR, PLOT_LAST_YEAR - 1, 5)) + [last])
ax.yaxis.set_major_formatter(lambda v, _: f"{v:g}%")
ax.grid(axis="y", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=11)
ax.set_xlabel("Year published", color=MUTED, fontsize=11)
ax.set_title(f"Share of each year's games with the top {TOP_N} themes, {FIRST_YEAR}–{last}",
             loc="left", color=INK, fontsize=15, pad=16)
fig.subplots_adjust(left=0.045, right=0.78, top=0.93, bottom=0.07)
mark_incomplete(ax)
fig.savefig(OUT / ("theme_share_by_year" + ("_top10" if TOP_N == 10 else "") + ".png"), facecolor=SURFACE)
no_theme = int((~shown.bgg_id.isin(themes.bgg_id)).sum())
print("games:", len(shown), "of", len(games), "| no theme:", no_theme, f"({no_theme / len(shown):.1%})")
