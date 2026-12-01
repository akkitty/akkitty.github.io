# Reddit recommendations, full 2026 snapshot list

Same raw Reddit snapshot (21,894 threads, 671,974 comments) and same matching as `../README.md` and `../data_2026/RESULTS.md`: Medium dropped, `../data/aliases.csv` plus rename aliases, guarded-name logic with `wordfreq`. Only the name list changed.

## The list
- Source: `threnjen_parquet_all2026` `games.parquet` + `game_flags.parquet` (32,542 games, including everything published since 2021 with 30+ ratings). The 54 games dated after 2026 are excluded (`build_names_all2026.py`); games with no year are kept.
- Same definition: not `duplicate_edition`, more than 1,000 user ratings, `bayes_avg_rating` at or above the median of the 32,159 non-duplicate games (5.5372). That gives **4,318 games**.
- `names_reputable.csv` has **4,311** rows. Medium is dropped. Where two games share a name, the most-rated row is searched; the other counts as 0: Cities 38657 (2008), Iliad 420914 (2025), Magical Athlete 24565 (2003), Mycelia 378476 (2024), Terra Nova 20022 (2006), War of the Ring 2228 (1977). Clue 130592 is not reputable on this list, so only Clue 1294 is involved.
- Rename aliases: `aliases_renamed.csv` (built by `build_aliases_renamed.py`, same rule): 110 rows; "Tokyo Highway" skipped as before. The run used `aliases_combined.csv` (30 + 110).
- `stats_all2026.py` computes the figures and writes `entered.csv` / `left.csv` (compared with the 2021 list).

## Results side by side
| Figure | 2021 list | 2026 (2021 IDs only) | 2026 full |
|---|---|---|---|
| Reputable games | 2,789 | 3,592 | 4,318 |
| Rows in CSV | 2,787 | 3,589 | 4,311 |
| Total `rec_threads` | 245,891 | 258,263 | 270,436 |
| `rec_comments` | 321,409 | 335,307 | 349,386 |
| Threads incl. replies | 436,663 | 462,813 | 488,276 |
| Top 10 share | 11.78% | 11.18% | 10.64% |
| Top 20 share | 19.48% | 18.52% | 17.64% |
| Top 30 share | 25.38% | 24.13% | 22.99% |
| Top 50 share | 34.26% | 32.67% | 31.14% |
| Top 100 share | 49.10% | 46.97% | 44.82% |
| X for 50% | 105 | 115 | 129 |
| X for 75% | 310 | 356 | 412 |
| X for 90% | 689 | 827 | 989 |
| 0 `rec_threads` | 361 (360 + 1 unsearched) | 533 (531 + 2) | 665 (659 + 6) |
| No mention at all, incl. replies | 235 | 344 | 418 |
| Fewer than 5 threads | 914 | 1,328 | 1,667 |

Top 10 (full list): Ticket to Ride 3,662; Catan 3,523; Pandemic 3,251; Carcassonne 3,140; Codenames 2,923; Azul 2,657; 7 Wonders 2,646; Gloomhaven 2,407; Splendor 2,342; Wingspan 2,213. Same ten games; Gloomhaven and Splendor swap (Splendor Duel now takes some Splendor hits).

## Entered and left (vs 2021 list)
- **Entered: 1,533** (median year 2021; 918 from 2021 or later; 728 not in the 2026-IDs-only list). Highest `rec_threads`: Quest 932, Earth 687, Dune (2019) 578, Ark Nova 510, Ink 419, Dice Throne 369, Radlands 366, Golem 353, Rise 307, Cities (2024) 296, Odin 295, Flip 7 271, Flamecraft 262, Frosthaven 258, Blood on the Clocktower 253, Harmonies 250, Sky Team 247. Full list in `entered.csv`.
- **Left: 9**: Cards Against Humanity (798 in 2021 run), Dune 121 (1979), Cities 38657 (2008), Age of War, Magical Athlete 24565 (2002), Kittens in a Blender, Eat Poop You Cat, Terra Nova 20022 (2006), Carrom. Cities, Magical Athlete and Terra Nova left only because a newer game with the same name is now the one searched (like Dune).

## Suspected inflated one-word titles (not spot-checked, user to decide)
New entries whose title is a common English word (50+ threads). All are still counted above.

| Game | bgg_id | rec_threads |
|---|---|---|
| Quest | 316287 | 932 |
| Earth | 350184 | 687 |
| Ink | 437301 | 419 |
| Golem | 298383 | 353 |
| Rise | 369282 | 307 |
| Cities | 402676 | 296 |
| Harmonies | 414317 | 250 |
| Arcs | 359871 | 191 |
| Voyages | 350736 | 139 |
| Haven | 205127 | 136 |
| Merchants | 32114 | 120 |
| Caper | 232824 | 114 |
| Spots | 372559 | 101 |
| Daybreak | 334986 | 97 |
| Sail | 377470 | 93 |
| Orchard | 5770 | 92 |
| Trio | 352515 | 90 |
| Trails | 338628 | 87 |
| Leaders | 432716 | 87 |
| Harvest | 395623 | 77 |
| Moon | 358386 | 76 |
| Recall | 446493 | 73 |
| Crossfire | 230059 | 69 |
| Explorers | 330174 | 59 |
| Seaside | 406660 | 58 |
| Nature | 330152 | 58 |
| Pyramids | 213492 | 52 |
| Vantage | 420033 | 50 |

## Caveats
- The caveats in `../README.md` still apply. Many new games are newer than most threads (2015 to 2026), so they had fewer chances to be recommended.
