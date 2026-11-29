"""Step 3: Parquet tables -> the analysis page.

Usage: python -I build_eda_page.py [--data DIR] [--raw DIR] [--last-year YEAR] [--source TEXT]
Needs game_flags.parquet in --data (made by build_flags.py).
Reads eda_template.html and writes eda.html, both next to this file.
"""
import argparse
import base64
import html
import json
import re
from pathlib import Path

import duckdb
import pandas as pd

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("--data", type=Path, default=Path.home() / "Downloads/Pudding Cup/Data/threnjen_parquet")
ap.add_argument("--raw", type=Path, help="raw CSV folder of the same dataset",
                default=Path.home() / "Downloads/Pudding Cup/Data/boardgames_threnjen/datasets/threnjen/board-games-database-from-boardgamegeek/versions/4")
ap.add_argument("--last-year", type=int, help="latest publication year to include (default: latest in the data)")
ap.add_argument("--source", default="Kaggle threnjen/board-games-database-from-boardgamegeek, version 4")
args = ap.parse_args()
GAMES = (args.data / "games.parquet").resolve().as_posix()
MECHS = (args.data / "mechanics_long.parquet").resolve().as_posix()
FIRST_YEAR = 1950
LAST_YEAR = args.last_year or int(duckdb.sql(f"select max(year_published) from '{GAMES}'").fetchall()[0][0])
assert LAST_YEAR >= FIRST_YEAR

con = duckdb.connect()

# ---- flags ------------------------------------------------------------------
# A "flagged game" passes all three: enough weight votes, has a mechanic, enough ratings.
flags = pd.read_parquet(args.data / "game_flags.parquet")


def flag_column(pattern):
    found = [(c, m) for c in flags.columns if (m := re.fullmatch(pattern, c))]
    assert len(found) == 1, f"expected one column like {pattern} in game_flags.parquet"
    return found[0]


votes_col, votes_match = flag_column(r"has_(\d+)plus_weight_votes")
ratings_col, ratings_match = flag_column(r"has_(\d+)plus_ratings")
passing = pd.DataFrame({"bgg_id": flags.bgg_id,
                        "flagged": flags[votes_col] & ~flags["no_mechanic"] & flags[ratings_col],
                        "removed": flags["duplicate_edition"]})
con.register("passing", passing)

# One row per game with its number of mechanics (0 = none listed).
con.execute(f"""
    create table every_game as
    select g.bgg_id, g.year_published as year, g.game_weight as weight,
           g.num_weight_votes as votes, g.num_user_ratings as ratings,
           any_value(p.flagged) as flagged, any_value(p.removed) as removed, count(m.mechanic) as n_mech
    from '{GAMES}' g left join '{MECHS}' m using (bgg_id) left join passing p using (bgg_id)
    where g.year_published is null or g.year_published <= {LAST_YEAR}
    group by all
""")
# Duplicate editions are left out of everything except the section 9 list.
con.execute("create table base as select * from every_game where not removed")
n_removed = con.execute("select count(*) from every_game where removed").fetchall()[0][0]


def rows(sql):
    return con.execute(sql).fetchall()


assert rows("select count(*) from every_game where flagged is null or removed is null")[0][0] == 0, "game_flags.parquet is out of date"
max_k = rows("select max(n_mech) from base")[0][0]
min_ratings = rows("select min(ratings) from base")[0][0]


def period(y):
    """5-year periods, with everything before 1950 in the first."""
    if y < 1950:
        return 0
    return 1 + (int(y) - FIRST_YEAR) // 5


def period_label(start):
    end = min(start + 4, LAST_YEAR)
    return str(start) if end == start else f"{start}–{str(end)[2:]}"


labels = ["Before 1950"] + [period_label(y) for y in range(FIRST_YEAR, LAST_YEAR + 1, 5)]


def doubling_bins(values, first):
    """Bins that double in width: [first, 2*first), [2*first, 4*first), ..."""
    bins = [["0", int((values == 0).sum())]] if first == 1 else []
    lo = first
    while lo <= values.max():
        hi = lo * 2 - 1
        bins.append([f"{lo:,}" if lo == hi else f"{lo:,}–{hi:,}", int(values.between(lo, hi).sum())])
        lo *= 2
    assert sum(n for _, n in bins) == len(values)
    return bins


def histogram(values, first, zoom_start, zoom_end, zoom_width, cutoffs):
    v = values.astype("int64")
    return {
        "all": doubling_bins(v, first),
        "zoom": [[str(a) if zoom_width == 1 else f"{a}–{a + zoom_width - 1}", int(v.between(a, a + zoom_width - 1).sum())]
                 for a in range(zoom_start, zoom_end, zoom_width)],
        "beyond": int((v >= zoom_end).sum()),
        "zoomEnd": zoom_end,
        "min": int(v.min()),
        "median": float(v.median()),
        "cutoffs": [[c, int((v >= c).sum())] for c in cutoffs],
    }


def chart_set(where):
    """Everything the charts need, for the games matching `where`."""
    con.execute(f"create or replace view per_game as select * from base where {where}")

    # Chart 1: games for each mechanic count.
    overall = [0] * (max_k + 1)
    for k, n in rows("select n_mech, count(*) from per_game group by 1"):
        overall[k] = n

    # Chart 2: the same counts split by year. Everything before 1950 is one baseline.
    before = [0] * (max_k + 1)
    by_year = {y: [0] * (max_k + 1) for y in range(FIRST_YEAR, LAST_YEAR + 1)}
    unknown_year = 0
    for y, k, n in rows("select year, n_mech, count(*) from per_game group by all"):
        if y is None:
            unknown_year += n
        elif y < FIRST_YEAR:
            before[k] += n
        else:
            by_year[int(y)][k] += n

    # Chart 3: bin by period and by weight (bins centred on 1.00, 1.25, ... 5.00).
    def bubbles(min_votes):
        cond = f"year is not null and weight is not null and coalesce(votes, 0) >= {min_votes}"
        cells, weights = {}, [[] for _ in labels]
        for y, w in rows(f"select year, weight from per_game where {cond}"):
            p = period(y)
            b = min(16, max(0, int((float(w) - 0.875) // 0.25)))
            cells[(p, b)] = cells.get((p, b), 0) + 1
            weights[p].append(float(w))
        medians = []
        for ws in weights:
            ws.sort()
            mid = len(ws) // 2
            medians.append(round(ws[mid] if len(ws) % 2 else (ws[mid - 1] + ws[mid]) / 2, 3) if ws else None)
        total = sum(len(ws) for ws in weights)
        assert total == rows(f"select count(*) from per_game where {cond}")[0][0] == sum(cells.values())
        return {"cells": [[p, b, n] for (p, b), n in sorted(cells.items())],
                "totals": [len(ws) for ws in weights], "medians": medians}

    counts = con.execute("select ratings, votes from per_game").df()
    result = {
        "nGames": sum(overall),
        "overall": overall,
        "before": before,
        "byYear": [by_year[y] for y in range(FIRST_YEAR, LAST_YEAR + 1)],
        "unknownYear": unknown_year,
        "bubbles": {"all": bubbles(0), "voted": bubbles(5)},
        # Charts 5 and 7
        "ratings": histogram(counts.ratings, min_ratings, 30, 300, 10, [30, 50, 100, 200, 500, 1000]),
        "weightVotes": histogram(counts.votes, 1, 0, 51, 1, [0, 1, 5, 10, 30, 100]),
    }
    assert result["nGames"] == len(counts)
    assert sum(before) + sum(map(sum, result["byYear"])) + unknown_year == result["nGames"]
    return result


sets = {"all": chart_set("true"), "flagged": chart_set("flagged")}

later = rows(f"select count(*) from '{GAMES}' where year_published > {LAST_YEAR}")[0][0]
assert sets["all"]["nGames"] + n_removed + later == rows(f"select count(*) from '{GAMES}'")[0][0]

data = {
    "sets": sets,
    "totalGames": sets["all"]["nGames"],
    "nRemoved": n_removed,
    "minWeightVotes": int(votes_match.group(1)),
    "minRatings": int(ratings_match.group(1)),
    "maxK": max_k,
    "firstYear": FIRST_YEAR,
    "lastYear": LAST_YEAR,
    "periods": labels,
    "source": args.source,
    "lastPeriodStart": FIRST_YEAR + (LAST_YEAR - FIRST_YEAR) // 5 * 5,
}

# ---- Sections 6, 8 and 9: ignore the flagged-games switch --------------------
# Section 9 lists removed duplicates too; sections 6 and 8 leave them out.
every = con.execute(f"""
    select g.*, b.n_mech, b.removed from '{GAMES}' g join every_game b using (bgg_id)
""").df()
games = every[~every.removed]


def share_without(groups):
    return [[label, int((games.n_mech[mask] == 0).sum()), int(mask.sum())] for label, mask in groups]


year = games.year_published.astype("float64")
rated = games.num_user_ratings
data["noMech"] = {
    "n": int((games.n_mech == 0).sum()),
    "byYear": share_without(
        [("Before 1980", year < 1980)]
        + [(f"{d}s", year.between(d, d + 9)) for d in range(1980, LAST_YEAR + 1, 10)]
        + [("No year", year.isna())]),
    "byRatings": share_without([("Under 50", rated < 50), ("50–99", rated.between(50, 99)),
                                ("100–499", rated.between(100, 499)), ("500+", rated >= 500)]),
}

raw = pd.read_csv(args.raw / "games.csv", encoding="utf-8-sig",
                  usecols=["BGGId", "IsReimplementation", "NumImplementations", "Family"])
every = every.merge(raw, left_on="bgg_id", right_on="BGGId", how="left", validate="one_to_one")
assert every.BGGId.notna().all(), "--raw and --data come from different datasets"
games = every[~every.removed]
kept = set(flags.duplicate_of.dropna())
assert kept <= set(games.bgg_id), "a kept copy is missing: run build_flags.py with the same --last-year"

designers = {}
designer_file = args.raw / "designers_reduced.csv"
if designer_file.is_file():
    d = pd.read_csv(designer_file, encoding="utf-8-sig").set_index("BGGId")
    d = d.drop(columns=["Low-Exp Designer"], errors="ignore")
    names = d.columns.to_numpy()
    designers = {int(i): list(names[row == 1]) for i, row in zip(d.index, d.to_numpy())}


def num(v, digits=None):
    if pd.isna(v):
        return None
    return round(float(v), digits) if digits else int(v)


def who(i):
    return ", ".join(designers.get(int(i), []))


data["reimpl"] = [
    [int(r.bgg_id), r.name, num(r.year_published), who(r.bgg_id), int(r.num_user_ratings), num(r.avg_rating, 2),
     num(r.game_weight, 2), int(r.NumImplementations), "" if pd.isna(r.Family) else str(r.Family)]
    for r in games[games.IsReimplementation == 1].itertuples()
]

every["key"] = every["name"].astype(str).str.strip().str.casefold()
repeated = every[every.key.duplicated(keep=False)].sort_values(["key", "year_published"])
data["dups"], data["dupNames"] = [], int(repeated.key.nunique())
for _, group in repeated.groupby("key", sort=False):
    years = group.year_published.dropna()
    same_year = bool(years.duplicated().any())
    had_duplicates = bool(group.removed.any())
    for r in group.itertuples():
        players = "" if pd.isna(r.min_players) or pd.isna(r.max_players) else (
            str(int(r.min_players)) if r.min_players == r.max_players else f"{int(r.min_players)}–{int(r.max_players)}")
        data["dups"].append([
            int(r.bgg_id), r.name, num(r.year_published), who(r.bgg_id), players, num(r.mfg_playtime),
            num(r.game_weight, 2), int(r.n_mech), int(r.num_user_ratings), "Yes" if r.IsReimplementation == 1 else "No",
            "Removed" if r.removed else "Kept (most rated)" if r.bgg_id in kept else "Kept",
            int(same_year), int(had_duplicates), r.key])

# ---- Graphs tab, "Every mechanic": games with each mechanic per year, drawn by the page ----
MECH_FIRST = 1980
span = LAST_YEAR - MECH_FIRST + 1
in_range = f"year between {MECH_FIRST} and {LAST_YEAR}"
year_totals = [0] * span
for y, n in rows(f"select year, count(*) from base where {in_range} group by 1"):
    year_totals[int(y) - MECH_FIRST] = n


def yearly(table, column):
    """[name, games per year] for every mechanic or theme, most games first."""
    found = {}
    for name, y, n in rows(f"""select t.{column}, b.year, count(distinct t.bgg_id)
            from base b join '{table}' t using (bgg_id) where {in_range} group by all"""):
        found.setdefault(name, [0] * span)[int(y) - MECH_FIRST] = n
    return sorted(([k, v] for k, v in found.items()), key=lambda r: (-sum(r[1]), r[0]))


THEMES = (args.data / "themes_long.parquet").resolve().as_posix()
data["mechYears"] = {"first": MECH_FIRST, "totals": year_totals,
                     "mechanics": yearly(MECHS, "mechanic"), "themes": yearly(THEMES, "theme")}
data["mechYears"]["noTheme"] = rows(f"""select count(*) from base b where {in_range}
    and not exists (select 1 from '{THEMES}' t where t.bgg_id = b.bgg_id)""")[0][0]

# ---- Graphs tab: ready-made images, every new graph is listed here --------
# Make each image with its script in graphs/ first; this step only embeds it.
# Newest first: add new entries at the TOP of this list.
GRAPHS = [
    ("ratings_per_year_share_by_rank.png", "Cumulative share of the sum of ratings per year since release held by the top X percent of games ranked by Bayesian average rating, against an equal-share diagonal"),
    ("ratings_per_year_lorenz.png", "Lorenz curve of user ratings per year since release, all games with a publication year, with the dashed line of equality and the Gini coefficient"),
    ("ratings_lorenz.png", "Lorenz curve of the number of user ratings per game, all games, with the dashed line of equality and the Gini coefficient"),
    ("ratings_share_by_rank.png", "Cumulative share of all user ratings held by the top X percent of games ranked by Bayesian average rating, against an equal-share diagonal"),
    ("ratings_vs_bayes.png", "Scatter plot of number of user ratings against Bayesian average rating"),
    ("rating_distribution.png", "Distribution of games' average user rating, with mean, median, standard deviation and a normal curve"),
    ("playtime_by_year.png", "Candlestick chart of publisher playtime by publication year"),
    ("ratings_per_game_log.png", "Games by number of user ratings, log scale"),
    ("ratings_per_game_linear.png", "Games by number of user ratings, linear scale"),
    ("weight_by_year.png", "Average game weight by publication year, all games and 10 or more weight votes"),
    ("average_mechanics_by_year.png", "Average mechanics per game by year, with bars of 1 standard deviation"),
    ("rating_by_year.png", "Average user rating by publication year, all games and Reiner Knizia's"),
    ("weight_vs_rating.png", "Weight against average user rating, games with 10 or more weight votes"),
    ("mechanic_rating_difference.png", "Rating difference by mechanic among games of the same year and weight"),
    ("mechanic_pairs.png", "Heatmap of mechanic pairs compared with chance, 1980 to 2021"),
    ("mechanic_pairs_by_period.png", "Heatmaps of mechanic pairs compared with chance in four periods"),
    ("knizia_ratings_by_year.png", "Average rating of Reiner Knizia's games by publication year"),
    ("knizia_games_per_year.png", "Games designed by Reiner Knizia by publication year"),
    ("theme_share_by_year_top10.png", "The same graph with the top 10 themes only"),
    ("theme_share_by_year.png", "Share of each year's games with the top 20 themes, one line per theme"),
    ("mechanic_introductions_per_year.png", "New mechanic introductions per year"),
    ("variable_player_powers_by_year.png", "Share of each year's games with variable player powers, Cosmic Encounter marked at 1977"),
    ("hand_management_by_year.png", "Share of each year's games with hand management, Bohnanza marked"),
    ("set_collection_by_year.png", "Share of each year's games with set collection, Ra marked"),
    ("tile_placement_by_year.png", "Share of each year's games with tile placement, Carcassonne marked"),
    ("area_majority_by_year.png", "Share of each year's games with area majority, El Grande marked"),
    ("modular_board_by_year.png", "Share of each year's games with a modular board, Catan marked"),
    ("hex_grid_by_year.png", "Share of each year's games with a hex grid"),
    ("simultaneous_action_by_year.png", "Share of each year's games with simultaneous action selection, Race for the Galaxy marked"),
    ("betting_bluffing_by_year.png", "Share of each year's games with betting and bluffing, Skull marked"),
    ("negotiation_trading_by_year.png", "Share of each year's games with negotiation or trading, Catan marked"),
    ("deckbuilding_by_year.png", "Share of each year's games with deck, bag or pool building, Dominion marked"),
    ("drafting_by_year.png", "Share of each year's games with drafting, 7 Wonders marked"),
    ("worker_placement_by_year.png", "Share of each year's games with worker placement, Caylus marked"),
    ("mechanic_share_by_year_top10_flagged.png", "Top 10 mechanics only, flagged games"),
    ("mechanic_share_by_year_flagged.png", "The same graph for flagged games only"),
    ("mechanic_share_by_year.png", "Share of each year's games using the top 20 mechanics, one line per mechanic"),
]


def figure(name, alt):
    data_uri = base64.b64encode((HERE / "graphs" / name).read_bytes()).decode()
    return (f'<button type="button" class="graph" aria-pressed="false" title="Click to zoom">'
            f'<img alt="{alt}" src="data:image/png;base64,{data_uri}"></button>')


figures = [figure(name, alt) for name, alt in GRAPHS]

# The "Selected mechanics" view, in the user's order.
PICKED = [("solo", "solo play"), ("cooperative", "cooperative play"), ("take_that", "take that"),
          ("deckbuilding", "deck, bag or pool building"), ("worker_placement", "worker placement"),
          ("variable_player_powers", "variable player powers"), ("push_your_luck", "push your luck"),
          ("variable_setup", "variable set-up"), ("tableau_building", "tableau building")]
picked = "\n".join(figure(f"top_{stem}.png", f"Share of each year's games with {words}, 10 highest rated games marked") for stem, words in PICKED)

# The list behind that graph, made by graphs/mechanic_introductions.py.
intro = pd.read_csv(HERE / "graphs" / "mechanic_introductions.csv")
intro_rows = "".join(f'<tr><td>{year}</td><td class="n">{len(g)}</td><td>{html.escape("; ".join(g.mechanic))}</td></tr>'
                     for year, g in intro.groupby("year"))
intro_list = (f'<section><h2>New mechanic introductions</h2><p class="muted">The first year in which a mechanic had 5 or more '
            f'games released. {len(intro)} mechanics, duplicate editions left out.</p><div class="scroll list"><table>'
            f'<tr><th>Year</th><th class="n">New</th><th>Mechanics</th></tr>{intro_rows}</table></div></section>')
at = [name for name, _ in GRAPHS].index("mechanic_introductions_per_year.png")
figures.insert(at + 1, intro_list)
# Made by graphs/most_rated_games.py; sits above weight_by_year.png, below anything newer.
rated_top = pd.read_csv(HERE / "graphs" / "most_rated_games.csv")
most = rated_top.num_user_ratings.max()
rated_rows = "".join(
    f'<tr><td class="n">{i}</td><td>{html.escape(r["name"])}'
    f'{"" if pd.isna(r.year_published) else f" ({int(r.year_published)})"}'
    f'<div style="height:8px;border-radius:0 4px 4px 0;background:var(--s1);width:{100 * r.num_user_ratings / most:.1f}%"></div></td>'
    f'<td class="n">{int(r.num_user_ratings):,}</td></tr>'
    for i, (_, r) in enumerate(rated_top.iterrows(), 1))
figures.insert([name for name, _ in GRAPHS].index("weight_by_year.png"), f'<section><h2>Games with the most user ratings</h2><p class="muted">Top {len(rated_top)}, duplicate editions '
               f'left out. The data counts ratings, not written reviews. Scroll inside the box.</p><div class="scroll list tall" id="rated-box" tabindex="0"><table>'
               f'<tr><th class="n">#</th><th style="width:100%">Game</th><th class="n">Ratings</th></tr>{rated_rows}</table></div></section>')
# Made by graphs/most_rated_per_year.py; sits below the two newest graphs.
per_year = pd.read_csv(HERE / "graphs" / "most_rated_per_year.csv")
most = per_year.ratings_per_year.max()
per_year_rows = "".join(
    f'<tr><td class="n">{r.position}</td><td>{html.escape(r["name"])} ({int(r.year_published)})'
    f'<div style="height:8px;border-radius:0 4px 4px 0;background:var(--s1);width:{100 * r.ratings_per_year / most:.1f}%"></div></td>'
    f'<td class="n">{r.ratings_per_year:,.0f}</td><td class="n">{int(r.num_user_ratings):,}</td><td class="n">{int(r.bgg_rank):,}</td></tr>'
    for _, r in per_year.iterrows())
figures.insert(2, f'<section><h2>Games with the most user ratings per year</h2><p class="muted">Top {len(per_year)} by ratings / (2021 - year + 1), '
               f'duplicate editions and games with no year left out. BGG rank = rank of Bayesian average rating among all non-duplicate games. '
               f'The data counts ratings, not written reviews. Scroll inside the box.</p><div class="scroll list tall" id="per-year-box" tabindex="0"><table>'
               f'<tr><th class="n">#</th><th style="width:100%">Game</th><th class="n">Per year</th><th class="n">Ratings</th><th class="n">BGG rank</th></tr>'
               f'{per_year_rows}</table></div></section>')
figures = "\n".join(figures)

template = (HERE / "eda_template.html").read_text(encoding="utf-8").replace("__GRAPHS__", figures).replace("__PICKED__", picked)
(HERE / "eda.html").write_text(template.replace("__DATA__", json.dumps(data, separators=(",", ":")).replace("<", "\\u003c")), encoding="utf-8")

print("last year:", LAST_YEAR, "| games published later, left out:", later)
for name, s in sets.items():
    print(f"[{name}] games: {s['nGames']} | unknown year: {s['unknownYear']} | overall mechanics: {s['overall']}")
    for key in ("all", "voted"):
        b = s["bubbles"][key]
        print("  median weight", key, "(" + str(sum(b["totals"])) + " games):", [m for m in b["medians"]])
    for y in (1980, 2000, 2010, LAST_YEAR - 1, LAST_YEAR):
        c = s["byYear"][y - FIRST_YEAR]
        print(" ", y, "games", sum(c), "mean mechanics (1+)", round(sum(k * n for k, n in enumerate(c)) / max(1, sum(c[1:])), 2))
print("no mechanic:", data["noMech"]["n"], "| reimplementations:", len(data["reimpl"]), "| repeated-name rows:", len(data["dups"]),
      "| duplicate editions removed:", n_removed)
print("mechanic graphs:", len(data["mechYears"]["mechanics"]), "| theme graphs:", len(data["mechYears"]["themes"]),
      "| games in them:", sum(year_totals), "| with no theme:", data["mechYears"]["noTheme"])
