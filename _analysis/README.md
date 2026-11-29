# Pudding Cup board game analysis

## Files
| File | What it does |
|---|---|
| `run_all.py` | Runs both steps for a new dataset |
| `build_parquet.py` | Step 1: raw CSVs to Parquet tables |
| `build_flags.py` | Step 2: Parquet tables to `game_flags.parquet` |
| `build_eda_page.py` | Step 3: Parquet tables to `eda.html` |
| `eda_template.html` | Page text and chart code |
| `requirements.txt` | Library versions used |

`eda.html` is generated. Edit the template, not `eda.html`.

## Set up (once per computer)
```
python -m venv "%USERPROFILE%\Downloads\Pudding Cup\.venv"
"%USERPROFILE%\Downloads\Pudding Cup\.venv\Scripts\python.exe" -m pip install -r requirements.txt
```
Made with Python 3.12.

## Update with a newer dataset
1. Download it into its own new folder under `Pudding Cup\Data`. Keep the old one.
2. It needs `games.csv`, `mechanics.csv` and `themes.csv`.
3. From this folder, in PowerShell:
```
& "$env:USERPROFILE\Downloads\Pudding Cup\.venv\Scripts\python.exe" -I run_all.py --raw "<folder with the CSVs>" --name 2026 --last-year 2026 --source "Kaggle owner/dataset, version N"
```
4. Tables go to `Data\threnjen_parquet_2026`, with `build_report.txt`. The page is rewritten as `eda.html`.
5. Compare the report with the 2021 figures below. A large jump in missing values suggests a column changed meaning.
6. Open `eda.html` to check it, then publish it to the existing page (ask Claude).

`--last-year` leaves out games dated after it, such as announced but unreleased titles.

To rebuild the page from the 2021 tables: run `build_eda_page.py` with no arguments.

## If the new data is shaped differently
- **Renamed columns:** the script stops and lists them. Edit `SOURCE_COLUMNS` in `build_parquet.py`.
- **A different publisher:** `mechanics.csv` and `themes.csv` must have a `BGGId` column and one 0/1 column per tag, covering the same games as `games.csv`. Otherwise step 1 needs new code.
- **Meaning:** check that 0 still means unknown, and that weight is still on a 1 to 5 scale.

## Before comparing 2021 with a newer snapshot
- Ratings and weights of older games keep changing as people vote.
- BoardGameGeek may add, rename or merge mechanics and themes.
- The newest year or two are likely to be incomplete.
- Written conclusions do not update themselves. Re-read the charts.

## What step 1 changes
1. Keeps selected columns from `games.csv` and renames them.
2. Turns 0 into missing for year, weight, player counts and playtimes.
3. Converts `good_players` text to a list. Unreadable values become empty lists (20 in 2021).
4. Sets smaller number types.
5. Adds flags for players min > max, playtime min > max, and 500+ ratings.
6. Builds wide and long mechanic and theme tables, removing the `Theme_` prefix.

No games are removed. Duplicate editions are only marked, in step 2.

## 2021 reference figures
| | |
|---|---|
| Games | 21,925 |
| Missing year / weight / best players | 193 / 506 / 19,944 |
| Mechanics | 157 tags, 68,080 pairs, 1,084 games with none |
| Themes | 217 tags, 32,379 pairs, 4,410 games with none |

The older README beside the 2021 tables says 156 mechanics and 216 themes. The tables hold 157 and 217.

## Change log
- 2026-11-27: Page created with charts 1 to 3.
- 2026-11-27: Added chart 4, games per year.
- 2026-11-27: Made the pipeline rerunnable for newer data. Rebuilt 2021 tables matched the originals exactly.
- 2026-11-27: Added sections 5 to 9 to examine the data before filtering (ratings, missing mechanics, weight votes, reimplementations, shared names). These also read `games.csv` and `designers_reduced.csv` from the raw folder (`--raw`). No data was changed.
- 2026-11-27: Added `build_flags.py` (10+ weight votes, no mechanic, 40+ ratings).
- 2026-11-27: Marked duplicate editions (same name and a shared designer; most rated kept) and left them out of the page except section 9. `build_flags.py` now takes `--raw` and `--last-year`.
- 2026-11-27: Added the "Flagged games only" switch for charts 1 to 5 and 7. The page build now needs `game_flags.parquet`.
- 2026-11-27: Added a Graphs tab to the page, with the top 20 mechanics by year graph.
- 2026-11-27: Added the flagged-games version of that graph to the Graphs tab.
- 2026-11-27: Added a top 10 mechanics version (flagged games) to the Graphs tab.
- 2026-11-27: Added deck building, drafting and worker placement graphs to the Graphs tab.
- 2026-11-27: Added ten more single-mechanic graphs to the Graphs tab.
- 2026-11-27: Added an "Every mechanic" view to the Graphs tab.
- 2026-11-27: Added the new mechanic introductions graph and list to the Graphs tab.
- 2026-11-27: Added the top 20 themes by year graph to the Graphs tab.
- 2026-11-27: Added the top 10 themes version to the Graphs tab.
- 2026-11-27: Graphs now show newest first, and the page keeps the viewer's place when it updates.
- 2026-11-27: Added an "Every theme" view to the Graphs tab.
- 2026-11-27: Added two Reiner Knizia graphs to the Graphs tab.
- 2026-11-27: Added a "Selected mechanics" view to the Graphs tab.
- 2026-11-27: Marked each selected mechanic's 10 highest rated games, with BGG rank, on those graphs.
- 2026-11-27: Added rating by year, weight against rating, mechanic rating difference and mechanic pair heatmaps.
- 2026-11-27: Added average mechanics per game by year with standard deviation bars.
- 2026-11-27: Added average game weight by year.
- 2026-11-28: Added playtime by year and the 100 most rated games (scrolling list).
- 2026-11-28: Playtime redrawn as candlesticks; added games by number of user ratings (log and linear).
- 2026-11-28: Linear ratings graph now stops at 10,000 ratings.
- 2026-11-28: Linear ratings graph axes swapped.
- 2026-11-28: Log ratings graph x axis now stops at 10,000 ratings.
- 2026-11-28: Added the distribution of average user rating (bell curve, mean, median, SD).
- 2026-11-28: Added a scatter plot of number of ratings against Bayesian average rating.
- 2026-11-28: Added the share of all user ratings held by the top X% of games by Bayesian average rating.
- 2026-11-28: Added a Lorenz curve of the number of user ratings per game, with the Gini coefficient.
- 2026-11-28: Added the 100 games with the most user ratings per year since release (scrolling list with BGG rank; 193 games with no year left out).
- 2026-11-28: Added a Lorenz curve of user ratings per year since release (21,673 games, Gini 0.844; 193 games with no year left out).
- 2026-11-28: Added the share of ratings per year since release held by the top X% of games by Bayesian average rating (21,673 games; 193 with no year left out).

## Analysis flags
`game_flags.parquet` has one row per game and joins on `bgg_id`. It removes nothing. The page's "Flagged games only" switch shows the games passing all three.

| Column | True means |
|---|---|
| `has_10plus_weight_votes` | 10 or more weight votes |
| `no_mechanic` | No mechanic listed (note: true is the problem case) |
| `has_40plus_ratings` | 40 or more user ratings |
| `duplicate_edition` | Same name and a shared designer as a more-rated row; leave it out |
| `duplicate_of` | `bgg_id` of the row kept instead (empty otherwise) |

```python
import pandas as pd
g = pd.read_parquet("games.parquet").merge(pd.read_parquet("game_flags.parquet"), on="bgg_id")
g = g[~g.duplicate_edition]  # always
usable = g[g.has_10plus_weight_votes & ~g.no_mechanic & g.has_40plus_ratings]
```
To change a threshold, edit the top of `build_flags.py` and run it again. The column name changes with it.
