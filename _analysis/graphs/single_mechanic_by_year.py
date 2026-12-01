"""% of each year's games with one mechanic, usually with one game marked on the line. One image each."""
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
FIRST_YEAR = 1980
# file stem, mechanic as named in the data, title wording, game to mark, its year
GRAPHS = [
    ("deckbuilding", "Deck, Bag, and Pool Building", "deck, bag or pool building", "Dominion", 2008),
    ("drafting", "Drafting", "drafting", "7 Wonders", 2010),
    ("worker_placement", "Worker Placement", "worker placement", "Caylus", 2005),
    # The starred games of the user's table; hex grid has none.
    ("variable_player_powers", "Variable Player Powers", "variable player powers", "Cosmic Encounter", 1977),
    ("hand_management", "Hand Management", "hand management", "Bohnanza", 1997),
    ("set_collection", "Set Collection", "set collection", "Ra", 1999),
    ("tile_placement", "Tile Placement", "tile placement", "Carcassonne", 2000),
    ("area_majority", "Area Majority / Influence", "area majority or influence", "El Grande", 1995),
    ("modular_board", "Modular Board", "a modular board", "Catan", 1995),
    ("hex_grid", "Hexagon Grid", "a hex grid", None, None),
    ("simultaneous_action", "Simultaneous Action Selection", "simultaneous action selection", "Race for the Galaxy", 2007),
    ("betting_bluffing", "Betting and Bluffing", "betting and bluffing", "Skull", 2011),
    ("negotiation_trading", ["Negotiation", "Trading"], "negotiation or trading", "Catan", 1995),
    # For the "Selected mechanics" view; no game marked.
    ("solo", "Solo / Solitaire Game", "solo play", None, None),
    ("cooperative", "Cooperative Game", "cooperative play", None, None),
    ("take_that", "Take That", "take that", None, None),
    ("push_your_luck", "Push Your Luck", "push your luck", None, None),
    ("variable_setup", "Variable Set-up", "variable set-up", None, None),
    ("tableau_building", "TableauBuilding", "tableau building", None, None),
]
# Cosmic Encounter came out in 1977, but the data keeps its most rated edition (2008).
# So its graph starts earlier and is marked at 1977.
EARLY_START = {"variable_player_powers": 1970}
MARK_ONLY = {"Cosmic Encounter": 2008}  # game: year the data gives it

games = pd.read_parquet(DATA / "games.parquet")
games = drop_future(games)
flags = pd.read_parquet(DATA / "game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
mech = pd.read_parquet(DATA / "mechanics_long.parquet")

LINE, INK, MUTED, GRID, SURFACE = "#2a78d6", "#0b0b0b", "#52514e", "#e4e3df", "#fcfcfb"
plt.rcParams["font.family"] = "Segoe UI"

for stem, mechanic, wording, game, year in GRAPHS:
    first = EARLY_START.get(stem, FIRST_YEAR)
    shown = games[games.year_published.between(first, PLOT_LAST_YEAR)]
    per_year = shown.groupby("year_published").size()
    names = [mechanic] if isinstance(mechanic, str) else mechanic
    ids = set(mech.bgg_id[mech.mechanic.isin(names)])
    # The marked game must be in the data, in that year, with this mechanic.
    if not ids:  # newer BGG data may no longer use this mechanic (e.g. TableauBuilding)
        print(stem, "| skipped: no game has", names)
        continue
    if game:
        in_data = MARK_ONLY.get(game, year)
        if not ((shown["name"] == game) & (shown.year_published == in_data) & shown.bgg_id.isin(ids)).any():
            print(stem, "| not marked:", game, "is no longer in the data with this mechanic in", in_data)
            game = None
    share = shown.bgg_id.isin(ids).groupby(shown.year_published).sum().reindex(per_year.index) / per_year * 100
    years, last = share.index.astype(int), int(share.index.max())

    fig, ax = plt.subplots(figsize=(16, 7.5), dpi=150, facecolor=SURFACE)
    ax.set_facecolor(SURFACE)
    ax.plot(years, share.values, color=LINE, lw=2.4)
    top = share.max() * 1.15
    ax.set_ylim(0, top)
    ax.set_xlim(first, last + 2)

    if game:
        y = share.loc[year]
        side = 1 if (year - first) / (last - first) < 0.3 else -1
        ax.axvline(year, color=MUTED, lw=1, ls=(0, (3, 3)))
        ax.plot(year, y, "o", ms=10, color=LINE, mec=SURFACE, mew=2)
        ax.annotate(f"{game} ({year})\n{y:.1f}% of that year's games", (year, y),
                    xytext=(year + side, min(y + top * 0.28, top * 0.88)), ha="left" if side > 0 else "right", va="center",
                    fontsize=13, color=INK, arrowprops=dict(arrowstyle="-", color=MUTED, lw=1))
    ax.plot(last, share.iloc[-1], "o", ms=8, color=LINE, mec=SURFACE, mew=2)
    ax.annotate(f"{share.iloc[-1]:.1f}%", (last, share.iloc[-1]), xytext=(8, 0),
                textcoords="offset points", va="center", fontsize=12, color=INK)

    ax.set_xticks(list(range(first, PLOT_LAST_YEAR - 1, 5)) + [last])
    ax.yaxis.set_major_formatter(lambda v, _: f"{v:g}%")
    ax.grid(axis="y", color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    for side in ("top", "right", "left"):
        ax.spines[side].set_visible(False)
    ax.spines["bottom"].set_color(GRID)
    ax.tick_params(colors=MUTED, length=0, labelsize=12)
    ax.set_xlabel("Year published", color=MUTED, fontsize=12)
    ax.set_title(f"Share of each year's games with {wording}, {first}–{last}",
                 loc="left", color=INK, fontsize=16, pad=16)
    fig.tight_layout()
    mark_incomplete(ax)
    fig.savefig(OUT / f"{stem}_by_year.png", facecolor=SURFACE)
    plt.close(fig)
    marked = f"{share.loc[year]:.1f}%" if game else "-"
    print(stem, "| games:", len(shown), "of", len(games), "| with:", int(shown.bgg_id.isin(ids).sum()),
          "| marked:", marked, "| last:", f"{share.iloc[-1]:.1f}%")
