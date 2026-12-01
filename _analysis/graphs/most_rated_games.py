"""The 100 games with the most user ratings (the data has no written-review count)."""
from pathlib import Path

import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
TOP = 100

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
top = games.sort_values(["num_user_ratings", "bgg_id"], ascending=[False, True]).head(TOP)
top = top[["name", "year_published", "num_user_ratings"]]
top.to_csv(OUT / "most_rated_games.csv", index=False)

BLUE, INK, MUTED, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
fig, ax = plt.subplots(figsize=(11, 28), dpi=110, facecolor=SURFACE)
ax.set_facecolor(SURFACE)
y = range(len(top))
ax.barh(y, top.num_user_ratings, color=BLUE, height=0.72)
labels = [f"{i}. {name}" + ("" if pd.isna(year) else f" ({int(year)})")
          for i, (name, year) in enumerate(zip(top["name"], top.year_published), 1)]
ax.set_yticks(list(y), labels)
for i, n in enumerate(top.num_user_ratings):
    ax.text(n + 600, i, f"{int(n):,}", va="center", fontsize=9, color=INK)
ax.set_ylim(len(top) - 0.4, -0.6)
ax.set_xlim(0, top.num_user_ratings.max() * 1.1)
ax.set_xticks([])
for side in ax.spines.values():
    side.set_visible(False)
ax.tick_params(colors=INK, length=0, labelsize=9.5)
ax.set_title(f"The {TOP} games with the most user ratings", loc="left", color=INK, fontsize=15, pad=10)
fig.tight_layout()
fig.savefig(OUT / "most_rated_games.png", facecolor=SURFACE)

print("games ranked:", len(games), "| shown:", len(top))
print(top.head(10).to_string(index=False))
print("100th:", top.iloc[-1].to_dict())
