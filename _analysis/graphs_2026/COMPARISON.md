# Graphs: 2021 data vs 2026 data

The 2026 graphs come from fresh BGG data (late 2026) for the games in the 2021 Kaggle dataset.
**No game released after 2021 was added.** Old games simply have more ratings, newer votes, and
BGG's current mechanic and theme tags. The 2021 graphs are in `graphs/`, the 2026 ones here.

## Choices made to run on 2026 data
- **Year graphs stop at 2021.** 40 games now carry a year after 2021 (BGG re-dated them: 26 in 2022,
  8 in 2023, 4 in 2024, 1 each in 2025 and 2026). Drawn to 2026, every year chart would fall after 2021,
  with shares computed from 1 to 26 games. `snapshot.PLOT_LAST_YEAR` (= min(PC_LAST_YEAR, 2021);
  override with `PC_PLOT_LAST_YEAR`) caps every year-by-year chart. Those 40 games still count in the
  charts that are not by year (ratings, Lorenz, top lists).
- **Ratings per year still divide by 2026:** ratings / (2026 - year + 1).
- **Tableau building has no 2026 graph.** `TableauBuilding` is not a BGG mechanic any more (0 games), so
  `tableau_building_by_year.png` and `top_tableau_building.png` are skipped with a printed note.
- **Skull is no longer marked** on the betting and bluffing graph: BGG now tags it "Bids As Wagers",
  not "Betting and Bluffing".
- With the default settings (2021) every script gives the same CSVs as before.

## Headline counts
| | 2021 | 2026 |
|---|---|---|
| Games (after duplicates removed) | 21,866 | 21,826 |
| Total user ratings | 18.8 million | 26.8 million |
| Median ratings per game | 123 | 167 |
| Games with 10+ weight votes | 10,780 | 12,371 |
| Flagged games (all three flags) | 10,413 | 11,901 |
| Games with no mechanic | 1,082 | 1,364 |
| Games with no year | 193 | 142 |
| Mechanics / themes in the tables | 157 / 217 | 181 / 286 |

## Graph by graph
**Ratings concentration**
- `ratings_lorenz`: Gini 0.828 -> 0.833. Bottom 50% of games hold 3.6% -> 3.3% of ratings.
- `ratings_per_year_lorenz`: Gini 0.844 -> 0.853. Bottom 90% hold 22.3% -> 20.6%.
- `ratings_share_by_rank` (top X% by Bayesian rating): top 1% 25.4% -> 26.2%; top 10% 72.2% -> 73.0%; top 50% 92.8% -> 93.5%.
- `ratings_per_year_share_by_rank`: top 1% 27.2% -> 29.0%; top 10% 73.0% -> 76.4%; top 20% 85.3% -> 87.5%.
  The best-rated games gained ratings fastest.
- `ratings_per_game_log` / `_linear`: under 100 ratings 44.2% -> 35.2%; under 1,000 86.7% -> 82.9%.
  Games with 10,000+ ratings 352 -> 515. The log curve no longer peaks at the 30-rating floor: the first
  bin falls from 2,538 to 989 games and the peak moves to about 53-70 ratings.
- `ratings_vs_bayes`: same shape. Bayesian rating range 3.57-8.51 -> 3.70-8.39, median 5.55 -> 5.54.
- `rating_distribution`: mean 6.42 -> 6.37, median 6.45 -> 6.40, SD 0.93 -> 0.88, skew -0.31 -> -0.37.
  Most games' average rating drifted down a little (median change per game -0.03).

**Most rated**
- `most_rated_games` top 10, 2021: Pandemic, Carcassonne, Catan, 7 Wonders, Dominion, Ticket to Ride,
  Codenames, Terraforming Mars, 7 Wonders Duel, Agricola.
  2026: Catan (145,715), Carcassonne, Pandemic, **Wingspan**, Terraforming Mars, 7 Wonders, **Azul**,
  7 Wonders Duel, Codenames, Ticket to Ride. Dominion and Agricola drop out. 100th place needs 35,373
  ratings (was 24,849).
- `most_rated_per_year` top 10, 2026: Wingspan, Azul, **Ark Nova** (2021), Terraforming Mars,
  **Cascadia** (2021), 7 Wonders Duel, Codenames, Scythe, **Dune: Imperium**, **Lost Ruins of Arnak**.
  Gloomhaven, Splendor, The Crew and Pandemic leave the top 10. Games from 2020-21 had few ratings in
  the 2021 data; now they lead.

**Rating against other things** (`rating_graphs.py`)
- `weight_vs_rating`: correlation 0.558 -> 0.571 (Spearman 0.565 -> 0.577), on 10,780 -> 12,371 games.
  Heaviest step (4.5) median 7.68 -> 7.96, but only 48 games.
- `mechanic_rating_difference` (same year and weight step): solo +0.21 -> +0.20; worker placement
  -0.16 -> -0.17. Raw gaps shrink: solo +0.81 -> +0.68, worker placement +0.53 -> +0.44.
  Betting and Bluffing and Deduction drop off (under 500 games now); Variable Set-up (about +0.27),
  Push Your Luck, Take That, Deck Building and Roll / Spin and Move (about -0.29) join.
- `rating_by_year`: median rating of 2021 games 7.43 -> 7.09, of 2020 games 7.27 -> 6.96. New games'
  scores fell as more people rated them. Earlier years barely moved.
  Knizia: 138 of 336 -> 141 of 334 games above their year's median.

**Weight, playtime, mechanics per game**
- `weight_by_year`: lower throughout. 10+ votes, 2017-21 mean 2.40 -> 2.27; 2021 point 2.59 -> 2.29.
  The late rise is gentler: the 2021 spike came from a few early votes on new heavy games.
- `average_mechanics_by_year`: higher everywhere (BGG added finer mechanics). 2000 2.51 -> 2.64;
  2020 4.18 -> 4.51; 2021 4.51 -> 5.02.
- `playtime_by_year`: almost unchanged (medians 45-90 minutes as before).

**Mechanic shares**
- `mechanic_share_by_year` (top 20): Solo / Solitaire (27.5% of 2021 games) and Team-Based enter;
  Betting and Bluffing and Deduction leave. 2021 values: drafting 18.8% -> 22.0%, solo 23.9% -> 27.5%,
  set collection 16.9% -> 19.6%. The `_flagged` and `_top10_flagged` versions change the same way.
- Single-mechanic graphs, 2021 point: drafting 18.8 -> 22.0%, take that 6.5 -> 9.1%, push your luck
  8.7 -> 10.2%, variable set-up 8.5 -> 11.6% (games tagged 305 -> 627), worker placement 8.7 -> 7.7%,
  betting and bluffing 3.6 -> 1.3% (1,435 -> 409 games), negotiation or trading 2.9 -> 2.4%.
  Marked games move at most 0.9 points (Dominion 0.2%, 7 Wonders 9.5%, Caylus 0.6%, Ra 12.3%).
- `top_*` lists: some games renamed on BGG (Quacks, Clank! Legacy); new entries such as Ark Nova,
  Final Girl and Sleeping Gods. Ranks are 2026 ranks. Oathsworn (re-dated 2022) is off the
  push-your-luck axis.
- `all_mechanics_sheet*`: now 5 sheets (181 mechanics); sheet 5 is mostly new BGG mechanics with
  1-19 games each. `all_themes_sheet*`: 8 sheets (286 themes).
- `mechanic_introductions`: 124 -> 144 mechanics reach 5 games in a year. Peak 2017 (13) -> 2017 (14),
  with a new 2014 peak (13). New BGG mechanics are tagged onto old games, so they appear "introduced"
  years before BGG created them (Tags 2011, Spelling 2004, Turn Order: Auction 2012).
  Dexterity moves 1965 -> 1999, Deduction 1972 -> 2012, Negotiation 1972 -> 2014: BGG now treats them
  as categories and few games keep them as mechanics.

**Pairs**
- `mechanic_pairs`: Deduction + Betting and Bluffing (4.2x) is gone. Strongest now: Simulation + Hex
  grid 4.3x -> 3.8x, Grid Movement + Hex grid 3.0x -> 3.1x, new Solo + Cooperative 3.1x.
- `mechanic_pairs_by_period`: co-op + hand management is still the biggest rise (change 2.61 -> 2.68).

**Themes and Knizia**
- `theme_share_by_year`: no-theme games 19.5% -> 16.7%. Fantasy's 2021 share 19% -> 20%; Animals and
  Economic rise to 9%. "Fantasy up, World War II down" still holds.
- `knizia_*`: 336 -> 334 games, busiest year still 2008 (22). Median ratings per game 318 -> 458.

## Why "no mechanic" rose (1,082 -> 1,364)
BGG moved Dexterity, Deduction, Betting and Bluffing, Negotiation and Real-Time from mechanics to
categories (genres), and the build drops genre categories as threnjen did. 471 games lost all their
mechanics; for 92% of them every 2021 mechanic was one of those genre tags (Dexterity alone 254).
189 games gained a mechanic. Net +282.

## Data differences
- **41 IDs gone**, not 31: BGG no longer returns them (deleted or merged); listed in
  `conversion_report.txt`/`validation_report.txt`. 21,925 -> 21,884 rows; 58 duplicate editions (was 59).
- **Roll-up of split mechanics** to 2021 names: Auction: * (9 kinds), Closed Economy Auction,
  Constrained Bidding -> Auction/Bidding; Open/Closed Drafting -> Drafting; Acting, Rock-Paper-Scissors,
  Singing -> Physical; Flicking, Stacking and Balancing -> Dexterity; Turn Order: Time Track -> Time
  Track; Worker Placement with Dice Workers -> Dice Rolling; Worker Placement, Different Worker Types ->
  Worker Placement.
- **Unmatched mechanics:** 25 BGG mechanics with no 2021 equivalent keep their own names (Bids As
  Wagers, Drawing, Hot Potato, seven Turn Order: kinds, and others). 2021 `TableauBuilding` has no 2026
  games. 91.9% of 2021 game-mechanic pairs survive.
- **Unmatched themes:** 286 vs 217; 85 new (e.g. Hiking, Cryptids, Boss Battle), 16 old ones unused
  (mostly renamed video-game themes and truncated columns like `Theme_Fruit`). 98.2% of pairs survive.
- **Fields that differ:** ratings, weight votes and owners grow (mean ratings 863 -> 1,227); average
  rating median change -0.03; names differ for 4% of games, year for 1.5%, best players 3.9%;
  LanguageEase is on a different scale. A few items also carry an expansion or video game type on BGG.

## Captions on the raw-materials page (not edited)
Only one `.said` caption states a number, and it still holds: "a majority would be over 130 games"
(Knizia 336 -> 334 games). "Fantasy went up a lot. And world war 2 decreased" also still holds.
Out of date as written: the list of "no real trend" graphs includes "Betting bluffing", which in 2026
covers 409 games instead of 1,435 and no longer marks Skull. The new mechanic introductions caption
("didn't get ... 2026 data") is still true in spirit: the 2026 data has no post-2021 games.
