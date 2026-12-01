# Reddit recommendations, 2026 reputable list

This run uses the same raw Reddit snapshot as `../README.md` (21,894 threads, 671,974 comments, no new downloads) and the same matching rules (Medium dropped, `../data/aliases.csv`, guarded-name logic with `wordfreq`). Two things changed: the name list, and 110 rename aliases added (described below).

## The 2026 list
- Source: `threnjen_parquet_2026` `games.parquet` + `game_flags.parquet`. The definition is the same as in 2021: not `duplicate_edition`, more than 1,000 user ratings, and `bayes_avg_rating` at or above the median of the 21,826 non-duplicate games (5.5415). That gives **3,592 games** (2021 list: 2,789).
- `names_reputable.csv` has **3,589** rows. Medium (242529) is dropped. Where two games share a name, the most-rated row is kept, so Clue 130592 (2012) and War of the Ring 2228 (1977) are not searched and count as 0.
- All 30 aliases in `../data/aliases.csv` still point to names in the list.
- **Rename aliases:** BGG changed the primary name of 111 games that are on both lists. `aliases_renamed.csv` (built by `build_aliases_renamed.py`) maps each 2021 name to the game's 2026 name and `bgg_id` (110 rows). For example, "Eclipse" still counts for Eclipse: New Dawn for the Galaxy. Aliases go through the same guarded-name rule as names. One rename is skipped: "Tokyo Highway" (215463, now "Tokyo Highway: 2 Players Version"), because "Tokyo Highway" is now the name of a different listed game. The run used both alias files together (140 aliases).
- `build_names_2026.py` builds the list and `stats_2026.py` computes the figures. `entered.csv` and `left.csv` list the games that joined or left the list, with their `rec_threads`.

## Results side by side
| Figure | 2021 list | 2026 list |
|---|---|---|
| Reputable games | 2,789 | 3,592 |
| Rows in CSV | 2,787 | 3,589 |
| Total `rec_threads` (game-thread pairs) | 245,891 | 258,263 |
| `rec_comments` | 321,409 | 335,307 |
| Threads incl. replies | 436,663 | 462,813 |
| Top 10 share | 11.78% | 11.18% |
| Top 20 share | 19.48% | 18.52% |
| Top 30 share | 25.38% | 24.13% |
| Top 50 share | 34.26% | 32.67% |
| Top 100 share | 49.10% | 46.97% |
| X for 50% | 105 | 115 |
| X for 75% | 310 | 356 |
| X for 90% | 689 | 827 |
| 0 `rec_threads` | 361 (360 in CSV + 1 unsearched) | 533 (531 in CSV + 2 unsearched) |
| No mention at all, incl. replies | 235 | 344 |
| Fewer than 5 threads | 914 | 1,328 |

Top 10 (2026 list): Ticket to Ride 3,662; Catan 3,523; Pandemic 3,251; Carcassonne 3,148; Codenames 2,923; Azul 2,660; 7 Wonders 2,649; Splendor 2,426; Gloomhaven 2,409; Wingspan 2,225. These are the same games in the same order as 2021. The counts shift a little because some new longer names now win the longest match (for example, Catan Junior takes some Catan hits).

## Games that entered and left
- **Entered: 808** (median year 2019). Most are 2016 to 2023 games that the 2021 table lacked or that have passed 1,000 ratings since. Highest `rec_threads`: Quest 946, Dune (283355, 2019 edition) 591, Ark Nova 510, Dice Throne 373, Radlands 366, Golem 353, Regicide 194, Caper 166, Unfathomable 147, Haven 136, Farkle 128, Hues and Cues 126, Merchants 120, Poetry for Neanderthals 117, Moonrakers 110. The full list is in `entered.csv`.
- **Left: 6**: Cards Against Humanity (798 threads in the 2021 run), Dune 121 (1979; the name "Dune" now matches the 2019 edition), Age of War, Kittens in a Blender, Frag, The Walking Dead: The Board Game.

## Suspected inflated one-word titles (not spot-checked, user to decide)
These new entries are common words that may pick up ordinary text, as Medium did. Each is still counted in the results above.

| Game | bgg_id | rec_threads |
|---|---|---|
| Quest | 316287 | 946 |
| Golem | 298383 | 353 |
| Caper | 232824 | 166 |
| Haven | 205127 | 136 |
| Merchants | 32114 | 120 |
| Orchard | 5770 | 92 |
| Trails | 338628 | 87 |
| Harvest | 200058 | 77 |

## Caveats
- The caveats in `../README.md` still apply. For example, unlisted expansions and editions still count towards a listed base name.
