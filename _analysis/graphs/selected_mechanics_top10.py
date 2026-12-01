"""The "Selected mechanics" graphs with each mechanic's 10 highest rated games marked.

"Highest rated" = BoardGameGeek adjusted (Bayesian) average. The rank is the overall BGG rank
recorded in the dataset (up to LAST_YEAR, default 2021). Writes top_<name>.png and selected_mechanics_top10.csv.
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
# stem, mechanic in the data, title wording, first year on the axis, game already marked (name, year)
GRAPHS = [
    ("solo", "Solo / Solitaire Game", "solo play", 1980, None),
    ("cooperative", "Cooperative Game", "cooperative play", 1980, None),
    ("take_that", "Take That", "take that", 1980, None),
    ("deckbuilding", "Deck, Bag, and Pool Building", "deck, bag or pool building", 1980, ("Dominion", 2008)),
    ("worker_placement", "Worker Placement", "worker placement", 1980, ("Caylus", 2005)),
    ("variable_player_powers", "Variable Player Powers", "variable player powers", 1970, ("Cosmic Encounter", 1977)),
    ("push_your_luck", "Push Your Luck", "push your luck", 1980, None),
    ("variable_setup", "Variable Set-up", "variable set-up", 1980, None),
    ("tableau_building", "TableauBuilding", "tableau building", 1980, None),
]

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
raw = pd.read_csv(RAW / "games.csv", encoding="utf-8-sig", usecols=["BGGId", "Rank:boardgame"])
games = games.merge(raw, left_on="bgg_id", right_on="BGGId", how="left", validate="one_to_one")
mech = pd.read_parquet(DATA / "mechanics_long.parquet")
UNRANKED = int(raw["Rank:boardgame"].max())  # the data gives every unranked game the same last number

LINE, MARK, INK, MUTED, GRID, SURFACE = "#2a78d6", "#eb6834", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"
listed = []

for stem, mechanic, wording, first, marked in GRAPHS:
    shown = games[games.year_published.between(first, PLOT_LAST_YEAR)]
    per_year = shown.groupby("year_published").size()
    ids = set(mech.bgg_id[mech.mechanic == mechanic])
    if not ids:  # newer BGG data may no longer use this mechanic (e.g. TableauBuilding)
        print(stem, "| skipped: no game has", mechanic)
        continue
    share = shown.bgg_id.isin(ids).groupby(shown.year_published).sum().reindex(per_year.index) / per_year * 100
    years, last = share.index.astype(int), int(share.index.max())

    best = games[games.bgg_id.isin(ids)].nlargest(10, "bayes_avg_rating")
    rank = lambda r: "unranked" if r >= UNRANKED else f"#{int(r):,}"
    for place, (_, g) in enumerate(best.iterrows(), 1):
        listed.append((mechanic, place, g["name"], None if pd.isna(g.year_published) else int(g.year_published),
                       round(float(g.bayes_avg_rating), 2), rank(g["Rank:boardgame"])))
    on_axis = best[best.year_published.between(first, PLOT_LAST_YEAR)].sort_values(["year_published", "bayes_avg_rating"])
    off_axis = best[~best.bgg_id.isin(on_axis.bgg_id)]

    # The line keeps to the lower part; the game names are stacked above it, one row each.
    data_top = share.max() * 1.1
    top = data_top / 0.52
    fig, ax = plt.subplots(figsize=(16, 10), dpi=150, facecolor=SURFACE)
    ax.set_facecolor(SURFACE)
    ax.set_xlim(first, last + 2)
    ax.set_ylim(0, top)
    ax.plot(years, share.values, color=LINE, lw=2.4, zorder=3)
    ax.plot(last, share.iloc[-1], "o", ms=8, color=LINE, mec=SURFACE, mew=2, zorder=4)
    ax.annotate(f"{share.iloc[-1]:.1f}%", (last, share.iloc[-1]), xytext=(8, 0),
                textcoords="offset points", va="center", fontsize=12, color=INK)

    # Earliest year in the lowest row, so no line runs through another game's name.
    rows = len(on_axis)
    for row, (_, g) in enumerate(on_axis.iterrows()):
        year = int(g.year_published)
        height = top * (0.57 + 0.40 * row / max(1, rows - 1))
        ax.vlines(year, 0, height, color=MARK, lw=1, alpha=0.75, zorder=2)
        left = (year - first) / (last - first) < 0.3
        name = g["name"] if len(g["name"]) <= 48 else g["name"][:47] + "…"
        ax.annotate(f"{name} ({year}), rank {rank(g['Rank:boardgame'])}", (year, height),
                    xytext=(5 if left else -5, 0), textcoords="offset points", ha="left" if left else "right",
                    va="center", fontsize=11.5, color=INK, zorder=5,
                    bbox=dict(facecolor=SURFACE, edgecolor="none", pad=1.5))

    if marked and marked[0] not in set(on_axis["name"]):
        name, year = marked
        y = share.loc[year]
        ax.vlines(year, 0, data_top, color=MUTED, lw=1, ls=(0, (3, 3)), zorder=2)
        ax.plot(year, y, "o", ms=9, color=LINE, mec=SURFACE, mew=2, zorder=4)
        side = 5 if (year - first) / (last - first) < 0.3 else -5
        ax.annotate(f"{name} ({year}), marked earlier", (year, data_top * 0.93), xytext=(side, 0),
                    textcoords="offset points", ha="left" if side > 0 else "right", va="center",
                    fontsize=11.5, color=MUTED, zorder=5, bbox=dict(facecolor=SURFACE, edgecolor="none", pad=1.5))

    if len(off_axis):
        text = "; ".join(f"{g['name']} ({'no year' if pd.isna(g.year_published) else int(g.year_published)}), rank "
                         f"{rank(g['Rank:boardgame'])}" for _, g in off_axis.iterrows())
        fig.text(0.01, 0.012, "Also in the top 10 but off the time axis: " + text, fontsize=11, color=INK)

    step = share.max() / 4
    nice = next(s for s in (0.25, 0.5, 1, 2, 2.5, 5, 10, 20) if s >= step)
    ax.set_yticks([i * nice for i in range(int(data_top // nice) + 1)])
    ax.set_xticks(list(range(first, PLOT_LAST_YEAR - 1, 5)) + [last])
    ax.yaxis.set_major_formatter(lambda v, _: f"{v:g}%")
    ax.grid(axis="y", color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    for edge in ("top", "right", "left"):
        ax.spines[edge].set_visible(False)
    ax.spines["bottom"].set_color(GRID)
    ax.tick_params(colors=MUTED, length=0, labelsize=12)
    ax.set_xlabel("Year published", color=MUTED, fontsize=12)
    ax.set_title(f"Share of each year's games with {wording}, {first}–{last}\n"
                 f"Orange lines: its 10 highest rated games (BGG adjusted rating), with overall BGG rank up to {LAST_YEAR}",
                 loc="left", color=INK, fontsize=15, pad=14)
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    mark_incomplete(ax)
    fig.savefig(OUT / f"top_{stem}.png", facecolor=SURFACE)
    plt.close(fig)
    print(stem, "| marked on axis:", len(on_axis), "| off axis:", off_axis["name"].tolist())

table = pd.DataFrame(listed, columns=["mechanic", "place", "game", "year", "adjusted_rating", "bgg_rank"])
table.astype({"year": "Int64"}).to_csv(OUT / "selected_mechanics_top10.csv", index=False, encoding="utf-8-sig")
print("unranked in lists:", int((table.bgg_rank == "unranked").sum()))
