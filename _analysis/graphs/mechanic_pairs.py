"""Which mechanic pairs appear together more often than chance, overall and by period.

"Chance" = the mechanics shuffled between games so that every game keeps its number of mechanics
and every mechanic keeps its number of games (curveball swaps). Colour = observed / chance.
"""
import sys
import random
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import TABLES, RAW, LAST_YEAR, PLOT_LAST_YEAR, OUT, drop_future, mark_incomplete  # noqa: E402
DATA = TABLES
FIRST, SAMPLES, MIN_EXPECTED = 1980, 100, 5
PERIODS = [(1980, 1999), (2000, 2009), (2010, 2015), (2016, PLOT_LAST_YEAR)]

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition]) & (games.year_published.between(FIRST, PLOT_LAST_YEAR))]
mech = pd.read_parquet(DATA / "mechanics_long.parquet").drop_duplicates()
mech = mech[mech.bgg_id.isin(games.bgg_id)]
names = sorted(mech.mechanic.unique())
code = {m: i for i, m in enumerate(names)}
top = mech.mechanic.value_counts().head(20).index.tolist()


def compare(ids, columns):
    """Observed and chance numbers of games having both mechanics, for the given columns."""
    rows = [set(code[m] for m in g) for _, g in mech[mech.bgg_id.isin(ids)].groupby("bgg_id").mechanic]
    pick = [code[m] for m in columns]
    where = {c: i for i, c in enumerate(pick)}

    def count():
        M = np.zeros((len(rows), len(pick)), dtype=np.int32)
        for r, have in enumerate(rows):
            for c in have:
                i = where.get(c)
                if i is not None:
                    M[r, i] = 1
        return M.T @ M

    rng = random.Random(1)
    n = len(rows)

    def shuffle(trades):
        for _ in range(trades):
            a, b = rng.randrange(n), rng.randrange(n)
            only_a, only_b = rows[a] - rows[b], rows[b] - rows[a]
            if a == b or not only_a or not only_b:
                continue
            pool = list(only_a) + list(only_b)
            rng.shuffle(pool)
            shared = rows[a] & rows[b]
            rows[a], rows[b] = shared | set(pool[:len(only_a)]), shared | set(pool[len(only_a):])

    observed = count()
    shuffle(10 * n)
    total = np.zeros_like(observed, dtype=float)
    for _ in range(SAMPLES):
        shuffle(n)
        total += count()
    return observed, total / SAMPLES, n


INK, MUTED, SURFACE, THIN = "#0b0b0b", "#52514e", "#fcfcfb", "#d6d4cd"
CMAP = LinearSegmentedColormap.from_list("ratio", ["#e34948", "#f0efec", "#2a78d6"])
CMAP.set_bad(THIN)
plt.rcParams["font.family"] = "Segoe UI"
LIMIT = 2.0  # colour runs from a quarter of chance to four times chance


def draw(ax, observed, expected, labels, numbers, fontsize):
    k = len(labels)
    ratio = np.divide(observed, expected, out=np.zeros_like(expected), where=expected > 0)
    value = np.log2(np.clip(ratio, 2 ** -LIMIT, 2 ** LIMIT))
    value = np.ma.masked_where(expected < MIN_EXPECTED, value)
    shown = np.ma.masked_where(np.triu(np.ones((k, k)), 0) == 1, value)
    cmap = CMAP.copy()
    image = np.array(cmap((np.ma.filled(shown, 0) + LIMIT) / (2 * LIMIT)))
    image[np.ma.getmaskarray(value)] = matplotlib.colors.to_rgba(THIN)
    image[np.triu_indices(k)] = matplotlib.colors.to_rgba(SURFACE)
    ax.imshow(image, interpolation="nearest")
    if numbers:
        for i in range(k):
            for j in range(i):
                if expected[i, j] >= MIN_EXPECTED:
                    ax.text(j, i, f"{ratio[i, j]:.1f}", ha="center", va="center", fontsize=8,
                            color="white" if abs(value[i, j]) > 1.25 else INK)
    ax.set_xticks(range(k), labels, rotation=55, ha="right", fontsize=fontsize)
    ax.set_yticks(range(k), labels, fontsize=fontsize)
    ax.tick_params(colors=MUTED, length=0)
    for side in ax.spines.values():
        side.set_visible(False)
    ax.set_facecolor(SURFACE)


def colour_bar(fig, axes):
    sm = plt.cm.ScalarMappable(cmap=CMAP, norm=plt.Normalize(-LIMIT, LIMIT))
    bar = fig.colorbar(sm, ax=axes, shrink=0.5, ticks=[-2, -1, 0, 1, 2], pad=0.02)
    bar.ax.set_yticklabels(["¼× or less", "½×", "as chance", "2×", "4× or more"], fontsize=10, color=INK)
    bar.outline.set_visible(False)
    bar.ax.tick_params(length=0)


# ---- all years -------------------------------------------------------------------
observed, expected, n_all = compare(set(games.bgg_id), top)
fig, ax = plt.subplots(figsize=(16, 13), dpi=150, facecolor=SURFACE, layout="constrained")
draw(ax, observed, expected, top, True, 11)
ax.set_title(f"Mechanic pairs compared with chance, {FIRST}–{PLOT_LAST_YEAR}: {n_all:,} games with a mechanic, top 20 mechanics\n"
             "Each number is how many times as often as chance the two appear together", loc="left", color=INK, fontsize=15)
colour_bar(fig, ax)
fig.savefig(OUT / "mechanic_pairs.png", facecolor=SURFACE)
plt.close(fig)

pairs = pd.DataFrame([(top[i], top[j], int(observed[i, j]), expected[i, j], observed[i, j] / expected[i, j])
                      for i in range(20) for j in range(i) if expected[i, j] >= MIN_EXPECTED],
                     columns=["a", "b", "observed", "chance", "ratio"])
print("all years: games", n_all)
print("most above chance:\n", pairs[pairs.observed >= 50].nlargest(8, "ratio").round(2).to_string(index=False))
print("most below chance:\n", pairs.nsmallest(5, "ratio").round(2).to_string(index=False))

# ---- by period ------------------------------------------------------------------
short = top[:15]
fig, axes = plt.subplots(2, 2, figsize=(18, 17), dpi=140, facecolor=SURFACE, layout="constrained")
by_period = []
for ax, (a, b) in zip(axes.flat, PERIODS):
    o, e, n = compare(set(games.bgg_id[games.year_published.between(a, b)]), short)
    draw(ax, o, e, short, True, 9.5)
    ax.set_title(f"{a}–{b}  ({n:,} games)", loc="left", color=INK, fontsize=13)
    by_period.append((o, e))
    print(f"period {a}-{b}: games {n}")
fig.suptitle("How mechanic pairs compare with chance over time (top 15 mechanics; grey = too few games to judge)",
             x=0.01, ha="left", color=INK, fontsize=15)
colour_bar(fig, axes)
fig.savefig(OUT / "mechanic_pairs_by_period.png", facecolor=SURFACE)
plt.close(fig)

rows = []
for i in range(15):
    for j in range(i):
        r = [o[i, j] / e[i, j] if e[i, j] >= MIN_EXPECTED else np.nan for o, e in by_period]
        rows.append((short[i], short[j], *r, *[int(o[i, j]) for o, _ in by_period]))
t = pd.DataFrame(rows, columns=["a", "b", "r80", "r00", "r10", "r16", "n80", "n00", "n10", "n16"])
t.to_csv(OUT / "mechanic_pairs_by_period.csv", index=False)
t = t.dropna(subset=["r80", "r16"]).assign(change=lambda d: np.log2(d.r16.clip(0.1) / d.r80.clip(0.1)))
big = t[(t.n80 + t.n16) >= 60]
print("biggest rises 1980-99 to 2016-21:\n", big.nlargest(6, "change").round(2).to_string(index=False))
print("biggest falls:\n", big.nsmallest(6, "change").round(2).to_string(index=False))
