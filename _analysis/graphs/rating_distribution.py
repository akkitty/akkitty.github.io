"""Distribution of games' average user rating, with mean, median, standard deviation and a normal curve."""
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
WIDTH = 0.2  # rating points per bar

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
r = games.avg_rating[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])].dropna()
mean, median, sd = r.mean(), r.median(), r.std()
within = [(r.sub(mean).abs() <= k * sd).mean() for k in (1, 2)]

BLUE, ORANGE, INK, MUTED, GRID, SURFACE = "#2a78d6", "#eb6834", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(16, 8), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
ax.axvspan(mean - sd, mean + sd, color=BLUE, alpha=0.08, lw=0, label=f"Mean ± 1 SD ({mean - sd:.2f} to {mean + sd:.2f})")
edges = np.arange(np.floor(r.min()), np.ceil(r.max()) + WIDTH / 2, WIDTH)
counts, _, _ = ax.hist(r, edges, color=BLUE, alpha=0.55, rwidth=0.92, label=f"Games in each {WIDTH}-point bin")
assert counts.sum() == len(r)
x = np.linspace(edges[0], edges[-1], 500)
bell = len(r) * WIDTH * np.exp(-0.5 * ((x - mean) / sd) ** 2) / (sd * np.sqrt(2 * np.pi))
ax.plot(x, bell, color=INK, lw=2, label="Normal curve with the same mean and SD")
ax.axvline(mean, color=ORANGE, lw=2.2, label=f"Mean (average) {mean:.2f}")
ax.axvline(median, color=INK, lw=1.8, ls="--", label=f"Median {median:.2f}")
ax.set_xlim(edges[0], edges[-1])
ax.set_ylim(0, max(counts.max(), bell.max()) * 1.08)
ax.set_xticks(np.arange(edges[0], edges[-1] + 0.5, 1))
ax.grid(axis="y", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=12)
ax.set_xlabel("Average user rating of the game, 1 to 10", color=MUTED, fontsize=12)
ax.set_ylabel("Games", color=MUTED, fontsize=12)
ax.set_title("Distribution of games' average user rating", loc="left", color=INK, fontsize=16, pad=14)
ax.legend(frameon=False, loc="upper left", fontsize=11)
note = (f"{len(r):,} games\nStandard deviation {sd:.2f}\n"
        f"{within[0]:.1%} within 1 SD (normal: 68.3%)\n{within[1]:.1%} within 2 SD (normal: 95.4%)")
ax.text(0.99, 0.97, note, transform=ax.transAxes, ha="right", va="top", fontsize=12, color=INK, linespacing=1.6)
fig.tight_layout()
fig.savefig(OUT / "rating_distribution.png", facecolor=SURFACE)
print("games:", len(r), "| mean:", round(mean, 3), "| median:", round(median, 3), "| sd:", round(sd, 3),
      "| min/max:", round(r.min(), 2), round(r.max(), 2), "| within 1,2 sd:", [round(w, 3) for w in within],
      "| skew:", round(r.skew(), 2))
