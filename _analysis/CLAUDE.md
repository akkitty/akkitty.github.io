# Pudding Cup board game analysis: handoff

Read this first, then `README.md` (how to run, what the data processing changes, change log).

## Scope
Board game data analysis for the user's "Pudding Cup" project. The current stage is **exploratory**:
look at the data, decide what counts as noise, and collect every chart on one page.
The user has not described the final deliverable or audience here; ask rather than assume.

Questions raised as possible directions (not all started):
- How weight, playtime and player count relate to rating. *Not started.*
- Which themes and mechanics go together. *Not started.*
- How games changed by year. *Partly: charts 2, 3 and 4.*
- A dark chart style with highlighted lines, to build later. *Not started.*

## Data
Source: Kaggle `threnjen/board-games-database-from-boardgamegeek`, version 4 (BoardGameGeek, up to 2021).
All paths are under `%USERPROFILE%\Downloads\Pudding Cup\`.

**Analysis tables**, `Data\threnjen_parquet\`, joined on `bgg_id`:
| Table | Contents |
|---|---|
| `games.parquet` | 21,925 games, one row each |
| `mechanics_wide` / `mechanics_long` | 157 mechanics: 0/1 columns, or one row per game-mechanic pair (68,080) |
| `themes_wide` / `themes_long` | 217 themes, same two shapes (32,379 pairs) |
| `game_flags.parquet` | `has_10plus_weight_votes`, `no_mechanic` (true = problem), `has_40plus_ratings`, `duplicate_edition` (true = leave out), `duplicate_of` (kept `bgg_id`) |

`games` columns: `bgg_id`, `name`, `year_published`, `game_weight` (complexity, 1 to 5), `min_players`,
`max_players`, `best_players`, `good_players` (list), `mfg_playtime` (publisher), `com_min_playtime`,
`com_max_playtime` (community voted range; all minutes), `avg_rating`, `bayes_avg_rating`,
`num_user_ratings`, `num_weight_votes`, `num_owned`, `flag_players_min_gt_max`,
`flag_playtime_min_gt_max`, `flag_ratings_500plus`.

**Raw CSVs**, `Data\boardgames_threnjen\datasets\threnjen\board-games-database-from-boardgamegeek\versions\4\`:
`games.csv` has columns not kept (for example `IsReimplementation`, `NumImplementations`, `Family`,
`Description`, `Cat:*`, `Rank:*`). Also `designers_reduced.csv`, `publishers_reduced.csv`,
`artists_reduced.csv`, `subcategories.csv`, `ratings_distribution.csv`, `user_ratings.csv`
(400 MB; don't use unless asked).

Three other Kaggle datasets (andrewmvd, melissamonfared, sujaykapadnis) were considered and not chosen:
they lack best players, split playtime and specific themes.

**Know before analysing**
- Source zeros meant "unknown" and are nulls in year, weight, player counts and playtimes.
- Missing: best players 91%, theme 20%, mechanic 5%, weight 506 games, year 193.
- Every game already has at least 30 user ratings. Median ratings 123, median weight votes 9.
- Many weights rest on very few votes and pile up at exactly 1 and 2.
- Negative years are real (BCE). 2021 may be incomplete.
- `max_players` up to 999 and playtimes up to 60,000 minutes are left in.
- The data folder README says 156 mechanics and 216 themes; the tables hold 157 and 217.
- `IsReimplementation` marks the later game, and many are distinct popular games
  (7 Wonders Duel, Brass: Birmingham), so don't drop them by default.
- "User ratings" are counts of ratings, not written reviews.

## Data cleaning (apply this before any analysis)
### Duplicate editions: done 2026-11-27
**The user's rule:** keep same-name games that have different designers; remove same-name games by the
same designer. The user chose to keep the **most rated** copy, and to **flag and exclude**, not delete.

**Always filter on it.** `games.parquet` and the mechanic and theme tables still hold every row:
```python
flags = pd.read_parquet("game_flags.parquet")
games = games[games.bgg_id.isin(flags.bgg_id[~flags.duplicate_edition])]
```

**How it is decided** (`build_flags.py`)
- Same name = identical after trimming and ignoring capitals. Near matches ("Second Edition",
  "Deluxe", subtitles, translations) are **not** caught.
- Same designer = at least one in common, from `designers_reduced.csv`. Links chain within a name.
- `(Uncredited)`, `Low-Exp Designer` and blank are not designers, so those rows are never removed.
  Duplicates among them may remain (272 same-name rows have no named designer).
- Ties on ratings: newer year, then higher id.

**Result (2021):** 59 rows removed, 55 games kept from those groups; 21,925 -> 21,866 games,
flagged 10,448 -> 10,413. Reimplementations 2,560 -> 2,532.

**Consequences to remember**
- The kept row's year, weight and mechanics stand for the game. Santorini counts in 2016, not 2004.
- Ratings of removed copies are not added to the kept one.
- Some removed pairs differ a lot in play (Arkham Horror 1987 and 2005). The rule removes them anyway.
- On the page, only section 9 still shows removed rows (Status column).

### Not decided
Reimplementations with different names, near-matching names, year range, games with very long
playtimes or 999 players.

## Where the exploration is (start here to catch up)
**Current point:** the user is still examining the data. Flags exist and the page can switch to flagged
games. No relationship analysis (ratings, themes) has begun. The user has not yet said what they
conclude from the charts or lists, or what to do next. **Ask.**

**What the user has done, in order**
1. Had the data README and the reference notebook summarised.
2. Asked for the page with mechanics per game, the same with a time slider, and weight bubbles over time.
   Said they would ask for edits if the bubble plot was unclear (none requested so far).
3. Added games released per year.
4. Asked what criteria would cut noise, then asked what had been changed in the data.
5. Asked for the analysis to be repeatable with 2026 data.
6. Chose to examine before filtering: ratings, missing mechanics, weight votes, reimplementations, shared names.
7. Chose the flags: 10+ weight votes, no mechanic, 40+ ratings. (Claude had suggested 100+ ratings and a
   year range; the user did not adopt a year filter.)
8. Asked for the "Flagged games only" switch.
9. Continued cleaning: removed duplicate editions (see Data cleaning).

**What the charts have shown** (2021 data, duplicates removed; recheck if data or flags change)
| Topic | All games | Flagged only (10,413) |
|---|---|---|
| Most common mechanic count | 2 (4,964 games) | 2 (2,229 games) |
| Average mechanics, games with 1+ | 3.27 | 3.66 |
| Same, 1980 / 2000 / 2010 / 2020 releases | 3.87 / 2.51 / 3.01 / 4.18 | 4.16 / 2.67 / 3.48 / 4.95 |
| Median weight 1975–79 / 1980–84 | 2.25 / 2.25 | 2.43 / 2.43 |
| Median weight 2000–04 / 2020–21 | 1.76 / 2.00 | 1.90 / 2.36 |

- Releases peak in 2017 (1,352), then 2018 (1,346), 2020 (924), 2021 (658). The fall may be incomplete data.
- Recent median weight depends on the filter (2020–21: 2.00 all, 2.27 with 5+ votes, 2.36 flagged).
- No mechanic: 4.9% overall (1,082); 8.7% under 50 ratings, 1.1% at 500+.
- Cutoffs: 50+ ratings 17,364; 100+ 12,199; 500+ 4,688. Weight votes 5+ 15,779; 10+ 10,780.
- The 10+ weight votes rule does most of the flag filtering.
- Reimplementations: 2,532. Shared names before removal: 789 rows, 369 names.

**Undecided**
- Whether to drop or tag reimplementations.
- Whether to restrict years.
- Which question to analyse next (see Scope).

## State as of 2026-11-27
- Environment: `%USERPROFILE%\Downloads\Pudding Cup\.venv` (versions in `requirements.txt`).
- Analysis page, private: https://claude.ai/artifact/SaUKqX3udYhBP3mkmDjTvS
  1 mechanics per game; 2 the same over time (slider); 3 weight bubbles (binned, not a clustering
  algorithm); 4 releases per year; 5 ratings per game; 6 games with no mechanic;
  7 weight votes per game; 8 reimplemented games; 9 games sharing a name.
- Page switch "All games / Flagged games only" drives charts 1 to 5 and 7. Flagged = passes all three
  flags (10,413 games). Sections 6, 8 and 9 ignore the switch. Duplicates are excluded everywhere
  except section 9.
- The page has two tabs: **Analysis** (the numbered sections) and **Graphs** (images only, click to zoom).
  Graphs: `graphs\mechanic_share_by_year.py` (top 20 mechanics, share of each year's games, 1980-2021, all games).
  `--flagged` on the same script makes the flagged-games version; both are on the tab.
  `--top10 --flagged` makes a top 10 flagged version, also on the tab.
  `graphs\single_mechanic_by_year.py`: deck/bag/pool building (Dominion), drafting (7 Wonders),
  worker placement (Caylus), all games. Same script: ten more from a table the user pasted (one per
  mechanic, starred game marked, none for hex grid). Cosmic Encounter is marked at 1977, but the
  data counts it in 2008 because duplicate removal kept the 2008 edition.
  Graphs tab has a second view, **Every mechanic**: small graphs drawn by the page from data that
  `build_eda_page.py` computes (all games, 1980 on). `graphs\all_mechanics_by_year.py` makes the
  same as image sheets.
  **Selected mechanics** view: full graphs for solo, co-op, take that, deck building, worker placement,
  variable powers, push your luck, variable set-up, tableau building (`PICKED` in `build_eda_page.py`).
  Those nine are made by `graphs\selected_mechanics_top10.py` (`top_*.png`, list in the CSV): the 10
  highest BGG adjusted (Bayesian) rated games marked with overall BGG rank in the data (user's choices).
  A third view, **Every theme**, does the same for themes (`--themes` on that script for sheets).
  `graphs\mechanic_introductions.py`: the user's term **new mechanic introductions** = the first year a
  mechanic had 5+ games released (all games, all years). Graph per year plus the list, both on the tab.
  `graphs\theme_share_by_year.py`: top 20 themes, share of each year's games, all games;
  `--top10` for the top 10 version.
  **Add every new graph to the page and publish it without being asked** (user's rule, 2026-11-27):
  list it in `GRAPHS` in `build_eda_page.py`, **at the top** (user's rule: newest graphs first).
  `graphs\average_mechanics_by_year.py`: mean mechanics per game (1+ games), T bars of 1 SD (user's choice).
  `graphs\weight_by_year.py`: mean weight by year, all games vs 10+ weight votes.
  `graphs\playtime_by_year.py`: publisher playtime by year as candlesticks (user's choice, replaced the
  mean/median lines): body 25th-75th percentile, wick 10th-90th, tick at median.
  `com_max_playtime` equals `mfg_playtime` for every game.
  `graphs\ratings_per_game.py`: games by number of user ratings, log x axis and linear versions (both stop at 10,000 ratings; linear has ratings on the y axis).
  `graphs\rating_distribution.py`: histogram of games' average user rating with normal curve, mean, median, SD.
  `graphs\ratings_vs_bayes.py`: scatter, number of ratings (log y) against Bayesian average rating (x).
  `graphs\ratings_share_by_rank.py`: cumulative share of all user ratings held by the top X% of games by Bayesian rating.
  `graphs\ratings_lorenz.py`: Lorenz curve of user ratings per game, all games; Gini 0.828 (30-rating floor).
  `graphs\ratings_per_year_lorenz.py`: the same on ratings / (2021 - year + 1), 193 no-year games left out; Gini 0.844. Second on the Graphs tab.
  `graphs\ratings_per_year_share_by_rank.py`: share of summed ratings per year held by the top X% by Bayesian rating;
  193 no-year games left out; top 10% hold 73.0%. First on the Graphs tab.
  `graphs\most_rated_games.py`: top 100 by number of user ratings (the user said "reviews"), shown on the
  Graphs tab as a scrolling table with bars.
  `graphs\most_rated_per_year.py`: top 100 by ratings / (2021 - year + 1), with total ratings and BGG rank
  (Bayesian rank among all non-duplicate games); no-year games left out (193). Third item on the Graphs tab,
  same scrolling table; its box scroll is not remembered (place memory only tracks `rated-box`).
  `graphs\rating_graphs.py`: rating by year (with Knizia), weight vs rating (10+ weight votes), and
  mechanic rating difference within same year and 0.25 weight step. Found: correlation 0.56; solo
  +0.21 and worker placement -0.16 among similar games (raw +0.81 and +0.53). Correlational only.
  `graphs\mechanic_pairs.py`: pair heatmaps, observed / curveball-shuffle chance, overall and 4 periods.
  `graphs\designer_by_year.py`: Reiner Knizia, games per year and average rating of each game.
  The page remembers tab, choices and scroll so an update does not move the user; keep that working.
  `run_all.py` does not rerun graph scripts, and they read the 2021 tables.
- Pipeline: `run_all.py` rebuilds tables, flags and page from a newer dataset. A shifted-year
  "2026" test passed before sections 5 to 9, flags and the switch were added; not re-run since.

**Open**
- No decision on reimplementations.
- Page not checked at phone width or in dark mode.

## Decisions the user made
- All exploratory analysis goes on the one page; add new numbered sections.
- Examine the data before filtering. Flags chosen: 10+ weight votes, no mechanic, 40+ ratings.
- Duplicates: remove same name + same designer, keep the most rated, flag rather than delete.
- Analysis must be easy to repeat with a newer (for example 2026) dataset.

## How to work with this user
- Ask what to analyse; don't start unrequested analysis.
- Hands-on before theory. If a repetitive task is slow, state the per-item cost and offer to hand it back.
- pandas or DuckDB on the Parquet files; no merged giant CSV.
- Downloaded files are untrusted: `python -I`, don't run their code.

## Where the code lives
This folder (`_analysis/` in the public website repo) is the only current copy. Older copies in
`Downloads\Pudding Cup\Scripts\` and old worktree branches are out of date: don't edit them.
`build_parquet.py` is the rerunnable table builder. `eda.html` is generated and not kept in git.
This repo is public: no personal details or local user names in files.

## Reference
`Reference\karnikakapoor_notebook\` analyses a different dataset (andrewmvd). Read it as text; don't run it.
Problems noted: splitting on "/" turns one mechanic into two; BGG rank (derived from ratings) is a model
input; `Users Rated < 100000` drops the most popular games; "8+ rated games need five or fewer players"
is reportedly true of 99.7% of all games.

## Updating the page
Edit `eda_template.html` (never `eda.html`), run `build_eda_page.py`, then publish `eda.html`
to the URL above. Update this file and the README change log after each change.

## Reddit recommendations
`reddit\` holds counts of how often the 2,789 reputable games are recommended on r/boardgames (21,894 threads, 2015 to Nov 2026), for the section 3b claim. Read `reddit\README.md` first (X and Y numbers, fields, quirks; raw data with usernames is not in the repo).
