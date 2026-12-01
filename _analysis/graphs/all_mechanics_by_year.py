"""% of each year's games with each mechanic, as sheets of small graphs (most common first).

Add --themes for the same sheets for themes.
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
FIRST_YEAR, COLS, ROWS = 1980, 5, 8
KIND = "theme" if "--themes" in sys.argv[1:] else "mechanic"

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
shown = games[games.year_published.between(FIRST_YEAR, PLOT_LAST_YEAR)]
per_year = shown.groupby("year_published").size()
pairs = (pd.read_parquet(DATA / f"{KIND}s_long.parquet").drop_duplicates()
         .merge(shown[["bgg_id", "year_published"]], on="bgg_id"))
counts = (pairs.groupby(["year_published", KIND]).size().unstack(fill_value=0)
          .reindex(per_year.index, fill_value=0))
totals = counts.sum()
order = sorted(counts.columns, key=lambda m: (-totals[m], m))
share = counts.div(per_year, axis=0) * 100
years, last = share.index.astype(int), int(share.index.max())

LINE, INK, MUTED, GRID, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
size = COLS * ROWS
sheets = [order[i:i + size] for i in range(0, len(order), size)]
for old in OUT.glob(f"all_{KIND}s_sheet*.png"):
    old.unlink()
for n, names in enumerate(sheets, 1):
    fig, axes = plt.subplots(ROWS, COLS, figsize=(16, 18.5), dpi=130, facecolor=SURFACE)
    for ax in axes.flat:
        ax.axis("off")
    for ax, name in zip(axes.flat, names):
        ax.axis("on")
        ax.set_facecolor(SURFACE)
        ax.plot(years, share[name], color=LINE, lw=1.6)
        top = share[name].max() * 1.1
        ax.set_ylim(0, top)
        ax.set_xlim(FIRST_YEAR, last)
        ax.set_xticks([FIRST_YEAR, 2000, last])
        ax.set_yticks([share[name].max()])
        ax.yaxis.set_major_formatter(lambda v, _: f"{v:.0f}%" if v >= 10 else f"{v:.1f}%")
        for side in ("top", "right", "left"):
            ax.spines[side].set_visible(False)
        ax.spines["bottom"].set_color(GRID)
        ax.grid(axis="y", color=GRID, lw=0.8)
        ax.tick_params(colors=MUTED, length=0, labelsize=8)
        title = name if len(name) <= 36 else name[:35] + "…"
        ax.set_title(f"{title}\n{totals[name]:,} games", loc="left", color=INK, fontsize=9)
    fig.suptitle(f"Share of each year's games with each {KIND}, {FIRST_YEAR}–{last}. Sheet {n} of {len(sheets)}. "
                 "Each graph has its own scale.", x=0.01, ha="left", color=INK, fontsize=13)
    fig.tight_layout(rect=(0, 0, 1, 0.985), h_pad=1.6)
    for ax in axes.flat:
        if ax.axison:
            mark_incomplete(ax, note=False)
    fig.savefig(OUT / f"all_{KIND}s_sheet{n}.png", facecolor=SURFACE)
    plt.close(fig)

print(f"{KIND}s:", len(order), "| sheets:", len(sheets), "| games:", len(shown), "of", len(games),
      "| under 50 games:", int((totals < 50).sum()), "| smallest:", int(totals.min()))
