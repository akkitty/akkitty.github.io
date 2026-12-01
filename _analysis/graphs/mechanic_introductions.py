"""New mechanic introductions: the first year a mechanic had 5 or more games released.

Writes the list (mechanic_introductions.csv) and the graph of introductions per year.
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
MIN_GAMES = 5

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
dated = games[games.year_published.notna()]
mech = pd.read_parquet(DATA / "mechanics_long.parquet").drop_duplicates()
pairs = mech.merge(dated[["bgg_id", "year_published"]], on="bgg_id")

n = pairs.groupby(["mechanic", "year_published"]).size().rename("games_that_year").reset_index()
intro = (n[n.games_that_year >= MIN_GAMES].sort_values("year_published")
         .groupby("mechanic", as_index=False).first()
         .rename(columns={"year_published": "year"}).astype({"year": int})
         .sort_values(["year", "mechanic"]))
intro.to_csv(OUT / "mechanic_introductions.csv", index=False)

first, last = int(intro.year.min()), min(int(dated.year_published.max()), PLOT_LAST_YEAR)
per_year = intro.year.value_counts().reindex(range(first, last + 1), fill_value=0)

BAR, INK, MUTED, GRID, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(16, 7.5), dpi=150, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
ax.bar(per_year.index, per_year.values, width=0.75, color=BAR)
for year, v in per_year[per_year > 0].items():
    ax.text(year, v + 0.15, str(v), ha="center", va="bottom", fontsize=9, color=INK)
ax.set_ylim(0, per_year.max() * 1.12)
ax.set_xlim(first - 1, last + 1)
step = 5 if last - first <= 80 else 10
ax.set_xticks(range(-(-first // step) * step, last + 1, step))
ax.yaxis.get_major_locator().set_params(integer=True)
ax.grid(axis="y", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for side in ("top", "right", "left"):
    ax.spines[side].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(colors=MUTED, length=0, labelsize=12)
ax.set_xlabel("First year with 5 or more games", color=MUTED, fontsize=12)
ax.set_title(f"New mechanic introductions per year, {first}–{last}", loc="left", color=INK, fontsize=16, pad=16)
fig.tight_layout()
mark_incomplete(ax)
fig.savefig(OUT / "mechanic_introductions_per_year.png", facecolor=SURFACE)

never = sorted(set(mech.mechanic[mech.bgg_id.isin(games.bgg_id)]) - set(intro.mechanic))
print("games:", len(dated), "of", len(games), "| introduced:", len(intro), "| never reached:", len(never))
for year, group in intro.groupby("year"):
    print(f"{year} ({len(group)}): " + "; ".join(group.mechanic))
