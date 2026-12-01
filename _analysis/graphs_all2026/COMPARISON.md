# Graphs: 2021 Kaggle data vs full 2026 snapshot

The graphs here come from a full BGG snapshot taken in late 2026: the 2021 Kaggle games, refreshed, plus
every BGG board game with 30+ ratings, including about 7,000 released 2022–2026. Same cleaning as before
(duplicate editions removed, split mechanics rolled up). The 2021 graphs are in `graphs/`; the run on the
2021 IDs only is in `graphs_2026/`.

How they were made (from `graphs/`):
`PC_TABLES=<threnjen_parquet_all2026> PC_RAW=<bgg_all_2026/csv> PC_LAST_YEAR=2026 PC_PLOT_LAST_YEAR=2026 PC_INCOMPLETE_FROM=2025 PC_OUT=../graphs_all2026 python -I run_all_graphs.py`

## Read this first: 2025 and 2026 are incomplete
- **2026 is a year in progress** (840 games so far vs about 1,500 a year) and **2025 is still gathering
  ratings**. A game enters the data only once it has 30 ratings, so both years are missing games, and the
  games they do hold are the ones that took off quickly.
- On every year chart those two years are shaded, the last line segment is dashed and faded, bars are
  hatched, and a note sits above the plot. The comparisons below use **2021 → 2025** for trends and treat
  2026 as a hint only.
- Ratings of new games are high partly because early raters are fans; the 2021 data showed the same
  (2021 games' median rating 7.43 in 2021 fell to 6.90 by 2026).

## Headline counts
| | 2021 Kaggle | 2026 full |
|---|---|---|
| Games (duplicates removed, none after 2026) | 21,866 | 32,392 |
| Games released 2022–2026 | 0 | 6,969 |
| Total user ratings | 18.8 M | 30.7 M |
| Median ratings per game | 123 | 125 |
| Games with 10,000+ ratings | 352 | 558 |
| Flagged games (all three flags) | 10,413 | 14,127 |
| Games with no mechanic | 1,082 | 1,894 |
| Games with no year | 193 | 233 |
| Mechanics / themes | 157 / 217 | 182 / 288 |

## What the post-2021 games add
**Releases per year** (games in the data, 30+ ratings)
| | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|---|---|---|
| 2021 data | 1,352 | 1,346 | 1,297 | 924 | 658 | | | | | |
| 2026 data | 1,540 | 1,600 | 1,694 | 1,433 | 1,446 | 1,562 | 1,565 | 1,533 | 1,469 | 840 |

The 2020–21 "collapse" in the 2021 data was just missing ratings. Output has been flat at about
1,450–1,700 a year since 2018, peaking in 2019 (1,694).

**Weight** (mean, games with 10+ weight votes): 2017 2.24, 2019 2.30, 2021 2.25, 2022 2.37, 2023 2.42,
2024 2.39, 2025 2.48 (2026: 2.67 on 177 games). Games are getting heavier again after 2021: 2025 is the
heaviest year since the mid-1990s. All-games median stays at 2.0.

**Mechanics per game** (games with 1+): 2021 4.21, 2022 4.36, 2023 4.34, 2024 4.42, 2025 4.57 (2026 4.79).
Still rising steadily; 2000 was 2.64.

**Mechanics rising, share of the year's games, 2021 → 2025**
- Solo / Solitaire 19.6% → 24.0% (now the most common mechanic of 2025 games)
- Multi-Use Cards 0.7% → 4.6%, End Game Bonuses 5.0% → 8.6%, Variable Set-up 6.5% → 9.9%
- Trick-taking 2.6% → 5.2% (the trick-taking revival), Worker Placement 4.8% → 7.4%
- Set Collection 15.6% → 17.8%, Deck/Bag/Pool Building 4.4% → 6.3%, Pattern Building 4.6% → 6.4%

**Mechanics falling, 2021 → 2025**: Dice Rolling 25.1% → 19.5%, Cooperative 19.1% → 14.7%, Storytelling
5.8% → 2.4%, Deduction 8.9% → 5.9%, Simulation 6.2% → 3.9%, Drafting 15.4% → 13.2%.
Co-op peaked around 2021 and is now falling.

**Themes rising, 2021 → 2025**: Animals 9.5% → 13.3%, Fantasy 16.6% → 19.1%, Environmental 1.9% → 3.7%,
Music 0.3% → 1.4%, Video Game 2.1% → 3.1%, Gardening 0.6% → 1.4%.
Falling: Murder/Mystery 5.3% → 1.3%, Movies/TV 5.3% → 2.9%, Science Fiction 8.7% → 6.7%, Fighting 8.4% → 7.1%.

**Ratings of new games**: median average rating by year 2019 6.75, 2021 6.90, 2022 6.98, 2023 7.05,
2024 7.06, 2025 7.19 (2026 7.38). The upward slope continues, but newer years are inflated by early fans.
Bayesian (BGG adjusted) median is flat at 5.55 for every year. Median ratings per game fall with age:
2021 142, 2023 126, 2025 107, 2026 78.

**Most rated per year, top 10** (ratings / (2026 − year + 1)): Wingspan, **Harmonies (2024)**, Azul,
Ark Nova, Terraforming Mars, Cascadia, **Flip 7 (2024)**, 7 Wonders Duel, **Sky Team (2023)**,
**Heat: Pedal to the Metal (2022)**. Four post-2021 games are in the top 10.
Most rated game of each new year: 2022 Heat (44,493), 2023 Sky Team (36,222), 2024 Harmonies (34,973),
2025 The Lord of the Rings: Fate of the Fellowship (13,225), 2026 Nippon: Zaibatsu (3,677).

**Mechanic introductions after 2021** (first year with 5+ games): 13. 2022: Drawing, Neighbor Scope,
Relative Movement, Turn Order: Role Order. 2023: Force Commitment, Physical Removal, Questions and Answers,
Resource Queue, Single Loser Game. 2024: Impulse Movement. 2025: Lane Battler, Prisoner's Dilemma,
Selection Order Bid. Several are new BGG tags rather than new ideas.

## Graph by graph (2021 Kaggle → 2026 full)
**Ratings concentration**
- `ratings_lorenz`: Gini 0.828 → 0.838. Bottom 50% hold 3.6% → 3.3%.
- `ratings_per_year_lorenz`: Gini 0.844 → 0.839; 233 no-year games left out. 2026 games hold 4.4% of the sum.
- `ratings_share_by_rank`: top 1% 25.4% → 27.7%; top 10% 72.2% → 74.4%; top 50% 92.8% → 93.6%.
- `ratings_per_year_share_by_rank`: top 10% 73.0% → 72.6%; top 50% 95.1%.
- `ratings_per_game_*`: under 100 ratings 44.2% → 43.7%; under 1,000 86.7% → 86.2%. Same shape (new games
  sit at the low end, offsetting older games' growth).
- `rating_distribution`: mean 6.42 → 6.52, median 6.45 → 6.55, SD 0.93 → 0.93, skew −0.31 → −0.35.
  The whole distribution shifts up because the added games are new and well rated.
- `ratings_vs_bayes`: same shape.

**Most rated**
- `most_rated_games` top 10: Catan (145,715), Carcassonne, Pandemic, Wingspan, Terraforming Mars,
  7 Wonders, Azul, 7 Wonders Duel, Codenames, Ticket to Ride. Dominion and Agricola drop out (same as the
  2021-ID run; no post-2021 game reaches the top 10 yet).
- `most_rated_per_year`: see above; Gloomhaven, Splendor, The Crew and Pandemic leave the top 10.

**Rating against other things**
- `weight_vs_rating`: correlation 0.558 → 0.561 (Spearman 0.565 → 0.568), on 10,780 → 14,643 games.
- `mechanic_rating_difference` (same year, same weight step): solo +0.21 → +0.17, worker placement
  −0.16 → −0.17. Roll/Spin and Move −0.28 is the lowest; Scenario/Campaign +0.34 and Simulation +0.29
  are highest.
- `rating_by_year`: median 2020 7.27 → 6.83; line now rises steadily to 7.19 in 2025.
  Knizia: 138 of 336 → 183 of 455 games above their year's median.

**Weight, playtime, mechanics per game**: see above. `playtime_by_year`: median 45 minutes every year
since 2015; middle half 30–90 minutes, unchanged after 2021.

**Mechanic and theme shares**
- `mechanic_share_by_year` (top 20): Solo, Team-Based and Action Points in; Betting and Bluffing and
  Deduction out. 2025 leaders: Solo 24.0%, Hand Management 22.7%, Dice Rolling 19.5%.
- Single-mechanic graphs: worker placement 7.4% in 2025 (its high), deck building 6.3%, drafting
  falling since its 2020 peak.
- `top_*`: post-2021 games enter several lists (e.g. Sky Team, SETI, Heat in their mechanics).
- `all_mechanics_sheet*` / `all_themes_sheet*`: 182 mechanics, 288 themes.
- `mechanic_introductions`: peak still 2017 (13); after 2021 a steady 1–5 a year.
- `theme_share_by_year`: Fantasy up and World War II down still hold; Animals is now second.

**Pairs**: `mechanic_pairs` strongest: Simulation + Hex grid 4.3x → 4.2x, Grid Movement + Hex grid 3.2x,
Solo + Cooperative 2.5x.

**Knizia**: 336 → 455 games; busiest year 2008 (22) → 2025 (26), with 2023 at 23. Median ratings per game 344.

## Data notes
- **Excluded**: 54 games dated after 2026 (2027: 51, 2028: 3) are left out of every graph by
  `snapshot.drop_future` (games with no year stay in).
- 2025 and 2026 are incomplete (see top). Ratings per year divide by 2026, so 2026 games count one year.
- No-mechanic games rose to 1,894 (5.8%): BGG moved Dexterity, Deduction, Betting and Bluffing,
  Negotiation and Real-Time to categories (see `graphs_2026/COMPARISON.md`), and new games have
  fewer tags while they are fresh.
- Mechanic split roll-up and unmatched mechanics/themes as in the 2021-ID run.
- Tableau Building has no games (not a BGG mechanic any more): its graphs are skipped.
- Weight of new games rests on few votes (2026: 177 games with 10+ votes).

## Raw-materials captions whose claims change
- "Everything else has no real trend": no longer true for several mechanics. Solo, trick-taking, multi-use
  cards and end-game bonuses rise after 2021; co-op and dice rolling fall.
- "new mechanic introduction would go down ... Unfortunately I didn't get ... 2026 data": the data is now
  here. Introductions do fall after the 2014–2017 peak (11–13 a year) to 1–5 a year after 2021.
- "fantasy went up a lot. And world war 2 decreased": still holds; Animals has risen fastest since 2021.
- "majority would be over 130 games" (Knizia): still holds, now 455 games.
- "BGG users prefer more complex games. Kind of true": unchanged (correlation 0.56).
- "most popular games are disproportionately represented": stronger, Gini 0.828 → 0.838, top 1% hold 27.7%.
