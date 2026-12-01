"""How many games have how many user ratings: log x axis, and a plain linear version.

The two use different bins: equal widths on the axis they are drawn on, so heights are
comparable within a graph but not between the two.
"""
from pathlib import Path

import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.ticker import FixedLocator, FuncFormatter, NullLocator

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
BLUE, INK, MUTED, GRID, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
WIDTH = 100  # ratings per bin on the linear graph
CAP = 10_000  # most ratings shown on either graph (user's choice)

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
ratings = games.num_user_ratings[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])].dropna().astype(int)
low, high = int(ratings.min()), int(ratings.max())
plt.rcParams["font.family"] = "Segoe UI"


def draw(name, x, y, title, xlabel, ylabel, log):
    fig, ax = plt.subplots(figsize=(16, 8), dpi=150, facecolor=SURFACE)
    ax.set_facecolor(SURFACE)
    # The linear graph is turned on its side (user's choice): ratings up, games across.
    ax.plot(*((x, y) if log else (y, x)), color=BLUE, lw=2.4 if log else 1.6, marker="o" if log else None, ms=5)
    if log:
        ax.set_xscale("log")
        ax.xaxis.set_major_locator(FixedLocator([30, 100, 300, 1000, 3000, 10000]))
        ax.xaxis.set_minor_locator(NullLocator())
        ax.set_xlim(low * 0.9, CAP)
    else:
        ax.set_ylim(0, CAP * 1.08)  # headroom for the note
        ax.set_xlim(0, max(y) * 1.03)
    ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:,.0f}"))
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:,.0f}"))
    if log:
        ax.set_ylim(0, max(y) * 1.08)
    ax.grid(axis="y" if log else "x", color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    for side in ("top", "right", "left"):
        ax.spines[side].set_visible(False)
    ax.spines["bottom"].set_color(GRID)
    if not log:
        xlabel, ylabel = ylabel, xlabel
    ax.tick_params(colors=MUTED, length=0, labelsize=12)
    ax.set_xlabel(xlabel, color=MUTED, fontsize=12)
    ax.set_ylabel(ylabel, color=MUTED, fontsize=12)
    ax.set_title(title, loc="left", color=INK, fontsize=16, pad=14)
    note = (f"{len(ratings):,} games  ·  median {ratings.median():,.0f} ratings  ·  "
            f"{(ratings < 100).mean():.0%} under 100  ·  {(ratings < 1000).mean():.0%} under 1,000")
    where = "off the right edge" if log else "above the top"
    note += f"\n{(ratings >= CAP).sum():,} games with {CAP:,} or more ratings are {where}"
    ax.text(0.99, 0.97, note, transform=ax.transAxes, ha="right", va="top", fontsize=12, color=INK)
    fig.tight_layout()
    fig.savefig(OUT / name, facecolor=SURFACE)
    plt.close(fig)


# Log axis: 8 bins for each tenfold step, each point at the geometric middle of its bin.
steps = int(np.ceil(8 * np.log10((high + 1) / low)))
edges = np.unique(np.round(low * 10 ** (np.arange(steps + 1) / 8)).astype(int))
counts, _ = np.histogram(ratings, edges)
assert counts.sum() == len(ratings)
draw("ratings_per_game_log.png", np.sqrt(edges[:-1] * edges[1:]), counts,
     "Games by number of user ratings, log scale", "User ratings per game (log scale)",
     "Games in each bin (8 bins for each tenfold step)", True)

# Linear axis: equal bins.
edges_lin = np.arange(0, CAP + 1, WIDTH)
counts_lin, _ = np.histogram(ratings[ratings < CAP], edges_lin)
assert counts_lin.sum() == (ratings < CAP).sum()
draw("ratings_per_game_linear.png", edges_lin[:-1] + WIDTH / 2, counts_lin,
     "Games by number of user ratings, linear scale", "User ratings per game",
     f"Games in each bin of {WIDTH} ratings", False)

print("games:", len(ratings), "| min:", low, "| max:", high, "| median:", ratings.median())
for n in (50, 100, 500, 1000, 10000):
    print(f"under {n}: {(ratings < n).sum()} ({(ratings < n).mean():.1%})")
print("first log bins:", list(zip(edges[:6].tolist(), counts[:5].tolist())), "| peak bin:", edges[counts.argmax()], counts.max())
print("first linear bins:", counts_lin[:5].tolist())
