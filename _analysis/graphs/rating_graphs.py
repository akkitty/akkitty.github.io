"""Three rating graphs: by year, against weight, and by mechanic among similar games.

Rating = plain average user rating (as in the Knizia graph). Duplicate editions are left out.
"""
from pathlib import Path

import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, PLOT_LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
FIRST = 1980
MIN_MECH_GAMES = 500  # graph 3 shows mechanics with at least this many of the games used

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games.merge(flags[["bgg_id", "duplicate_edition", "has_10plus_weight_votes"]], on="bgg_id", validate="one_to_one")
games = games[~games.duplicate_edition]
dated = games[games.year_published.between(FIRST, PLOT_LAST_YEAR)].astype({"year_published": int})
last = int(dated.year_published.max())

BLUE, ORANGE, INK, MUTED, GRID, SURFACE = "#2a78d6", "#eb6834", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"


def style(fig, ax, title, grid="y"):
    fig.set_facecolor(SURFACE)
    ax.set_facecolor(SURFACE)
    ax.grid(axis=grid, color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    for side in ("top", "right", "left"):
        ax.spines[side].set_visible(False)
    ax.spines["bottom"].set_color(GRID)
    ax.tick_params(colors=MUTED, length=0, labelsize=12)
    ax.set_title(title, loc="left", color=INK, fontsize=15, pad=14)


def save(fig, name):
    fig.tight_layout()
    fig.savefig(OUT / name, facecolor=SURFACE)
    plt.close(fig)


# ---- 1. Rating by year, with Reiner Knizia's games on top -----------------------
q = dated.groupby("year_published").avg_rating.quantile([0.25, 0.5, 0.75]).unstack()
d = pd.read_csv(RAW / "designers_reduced.csv", encoding="utf-8-sig", usecols=["BGGId", "Reiner Knizia"])
knizia = dated[dated.bgg_id.isin(d.BGGId[d["Reiner Knizia"] == 1])]
others = dated.groupby("year_published").avg_rating.median()
k_med = knizia.groupby("year_published").avg_rating.agg(["median", "size"])
k_med = k_med[k_med["size"] >= 5]

fig, ax = plt.subplots(figsize=(16, 8), dpi=150)
style(fig, ax, f"Average user rating by publication year, {FIRST}–{last}: all games, with Reiner Knizia's for comparison")
ax.fill_between(q.index, q[0.25], q[0.75], color=BLUE, alpha=0.18, lw=0, label="All games: middle half")
ax.plot(q.index, q[0.5], color=BLUE, lw=2.6, label="All games: median")
ax.scatter(knizia.year_published, knizia.avg_rating, s=16, color=ORANGE, alpha=0.4, lw=0, label="Each Knizia game")
ax.plot(k_med.index, k_med["median"], color=ORANGE, lw=2.2, marker="o", ms=4,
        label="Knizia median (years with 5+ of their games)")
ax.set_xlim(FIRST - 0.5, last + 0.5)
ax.set_xticks(list(range(FIRST, PLOT_LAST_YEAR - 1, 5)) + [last])
ax.set_xlabel("Year published", color=MUTED, fontsize=12)
ax.set_ylabel("Average user rating (axis does not start at 0)", color=MUTED, fontsize=12)
ax.legend(frameon=False, loc="upper left", fontsize=11)
mark_incomplete(ax)
save(fig, "rating_by_year.png")
print("[1] games:", len(dated), "| Knizia:", len(knizia))
print("    median rating by year:", q[0.5].loc[[1980, 1990, 2000, 2010, 2015, 2020, PLOT_LAST_YEAR]].round(2).to_dict())
diff = knizia.avg_rating - knizia.year_published.map(others)
print("    Knizia games above their year's median:", int((diff > 0).sum()), "of", len(diff), "| median gap:", round(diff.median(), 2))

# ---- 2. Weight against rating ---------------------------------------------------
w = games[games.has_10plus_weight_votes & games.game_weight.notna()]
bins = (w.game_weight / 0.25).round() * 0.25
by_bin = w.groupby(bins).avg_rating.agg(["median", "size", lambda s: s.quantile(0.25), lambda s: s.quantile(0.75)])
by_bin.columns = ["median", "size", "low", "high"]
by_bin = by_bin[by_bin["size"] >= 30]
r, rho = w.game_weight.corr(w.avg_rating), w.game_weight.corr(w.avg_rating, method="spearman")

fig, ax = plt.subplots(figsize=(16, 8.5), dpi=150)
style(fig, ax, f"Weight against average user rating: {len(w):,} games with 10+ weight votes (correlation {r:.2f})")
ax.scatter(w.game_weight, w.avg_rating, s=7, color=BLUE, alpha=0.13, lw=0, label="One game")
ax.errorbar(by_bin.index, by_bin["median"], yerr=[by_bin["median"] - by_bin.low, by_bin.high - by_bin["median"]],
            color=ORANGE, lw=2.4, marker="o", ms=6, elinewidth=1.4,
            label="Median and middle half, in weight steps of 0.25 (30+ games)")
for x, row in by_bin.iterrows():
    ax.text(x, 2.1, f"{int(row['size']):,}", ha="center", fontsize=9, color=MUTED)
ax.text(1.0, 2.45, "Games in each step:", fontsize=9, color=MUTED, ha="left")
ax.set_xlim(0.9, 5.1)
ax.set_ylim(1.9, 9.8)
ax.set_xlabel("Weight (complexity), 1 to 5", color=MUTED, fontsize=12)
ax.set_ylabel("Average user rating", color=MUTED, fontsize=12)
ax.legend(frameon=False, loc="upper left", fontsize=11)
save(fig, "weight_vs_rating.png")
print("[2] games:", len(w), "| pearson", round(r, 3), "spearman", round(rho, 3))
print(by_bin[["median", "size"]].round(2).to_string())

# ---- 3. Mechanics and rating among games of the same year and weight ------------
s = w[w.year_published.between(FIRST, PLOT_LAST_YEAR)].astype({"year_published": int}).reset_index(drop=True)
cell = s.groupby([s.year_published, (s.game_weight / 0.25).round()]).ngroup().to_numpy()
y = s.avg_rating.to_numpy(float)
mech = pd.read_parquet(DATA / "mechanics_long.parquet").drop_duplicates()
X = (pd.crosstab(mech.bgg_id, mech.mechanic).reindex(s.bgg_id, fill_value=0) > 0).astype(float)
n_cells = cell.max() + 1
size = np.bincount(cell, minlength=n_cells)


def within(v):
    """Subtract each game's year-and-weight group average."""
    return v - (np.bincount(cell, weights=v, minlength=n_cells) / size)[cell]


def effect(x, rows=None):
    """Difference with the mechanic, inside year-and-weight groups, and its 95% margin."""
    xd, yd = within(x), within(y)
    b = (xd @ yd) / (xd @ xd)
    e = yd - b * xd
    se = np.sqrt(((xd * e) ** 2).sum() * len(y) / (len(y) - n_cells - 1)) / (xd @ xd)
    return b, 1.96 * se


chosen = [m for m in X.columns if X[m].sum() >= MIN_MECH_GAMES]
res = []
for m in chosen:
    x = X[m].to_numpy()
    b, margin = effect(x)
    res.append((m, int(x.sum()), y[x == 1].mean() - y[x == 0].mean(), b, margin))
res = pd.DataFrame(res, columns=["mechanic", "games", "raw", "adjusted", "margin"]).sort_values("adjusted")
res.to_csv(OUT / "mechanic_rating_difference.csv", index=False)

fig, ax = plt.subplots(figsize=(16, 0.34 * len(res) + 2.6), dpi=150)
style(fig, ax, f"Rating difference for games with each mechanic: {len(s):,} games with 10+ weight votes, {FIRST}–{last}\n"
               f"Mechanics with {MIN_MECH_GAMES}+ of these games", grid="x")
pos = np.arange(len(res))
ax.axvline(0, color=MUTED, lw=1)
for p, row in zip(pos, res.itertuples()):
    ax.plot([row.raw, row.adjusted], [p, p], color=GRID, lw=2, zorder=1)
ax.scatter(res.raw, pos, s=46, facecolor=SURFACE, edgecolor=MUTED, lw=1.4, zorder=2, label="Compared with all other games")
ax.errorbar(res.adjusted, pos, xerr=res.margin, fmt="o", color=BLUE, ms=7, elinewidth=1.6, zorder=3,
            label="Compared with games of the same year and weight (bar: 95% margin)")
ax.set_yticks(pos, [f"{m}  ({n:,})" for m, n in zip(res.mechanic, res.games)])
for label, name in zip(ax.get_yticklabels(), res.mechanic):
    if name in ("Solo / Solitaire Game", "Worker Placement"):
        label.set_color(INK)
        label.set_fontweight("bold")
        ax.axhspan(res.mechanic.tolist().index(name) - 0.5, res.mechanic.tolist().index(name) + 0.5,
                   color=ORANGE, alpha=0.12, lw=0)
ax.set_ylim(-0.8, len(res) - 0.2)
ax.set_xlabel("Difference in average user rating (points out of 10)", color=MUTED, fontsize=12)
ax.legend(frameon=False, loc="upper center", bbox_to_anchor=(0.4, -0.07), ncols=2, fontsize=11)
save(fig, "mechanic_rating_difference.png")

print("[3] games:", len(s), "| mechanics shown:", len(res))
print(res[res.mechanic.isin(["Solo / Solitaire Game", "Worker Placement"])].round(3).to_string(index=False))
# Check: all common mechanics together, so each is also compared holding the others fixed.
many = [m for m in X.columns if X[m].sum() >= 100]
Xd = np.column_stack([within(X[m].to_numpy()) for m in many])
coef = np.linalg.lstsq(Xd, within(y), rcond=None)[0]
for m in ("Solo / Solitaire Game", "Worker Placement"):
    print("    holding other mechanics fixed too:", m, round(coef[many.index(m)], 3))
# Check: only games with 100+ ratings.
keep = (s.num_user_ratings >= 100).to_numpy()
for m in ("Solo / Solitaire Game", "Worker Placement"):
    part = pd.DataFrame({"c": cell[keep], "x": X[m].to_numpy()[keep], "y": y[keep]})
    dm = part[["x", "y"]] - part.groupby("c")[["x", "y"]].transform("mean")
    print("    100+ ratings only:", m, round((dm.x @ dm.y) / (dm.x @ dm.x), 3), "| games", int(keep.sum()))
