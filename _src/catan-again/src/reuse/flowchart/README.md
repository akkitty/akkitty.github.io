# Recommendation flowchart (sections 6, 7 and 9): DRAFT

The draft page is `/dev/flowchart`. `?game=<key>` switches the gateway game (catan, carcassonne, ticket-to-ride,
pandemic, splendor, azul, codenames, sushi-go, love-letter); `?first=<category>` starts from a category the way
section 5 hands it over (`theme`, `mechanic`, `complexity`, `time`, or section 5's `themes`, `mechanics`,
`length`), e.g. `?game=pandemic&first=length`. Without `first`, step 1 asks.

## Files
| File | What |
|---|---|
| `build_flowchart_data.py` | Writes `_src/board-games/static/data/flowchart-top500.json`, including `box`, `box_w`, `box_h` for every game that has a box thumbnail (run with the project venv, `python -I`) |
| `enumerate_outcomes.mjs` | `node enumerate_outcomes.mjs <key>` or `all`: every path through the flowchart, using the site's own scoring code, written to `<key>_outcomes.csv`; `all` also writes `summary.csv` and `picks_needing_images.json` |
| `<key>_outcomes.csv` | One per gateway game (9): every path, its pick, runner-up and opposite |
| `summary.csv` | One row per gateway: paths, distinct picks, most common pick and share, opposites |
| `picks_share.csv` | Every pick and opposite per gateway with its paths and share |
| `picks_needing_images.json` | The 426 games that are a pick, a final option or an opposite on some path of some gateway (310 on 2026-11-29, which the box images below cover) |
| `process_flowchart_boxes.py` | Runs `scripts/process_box_images.py` (same size and quality) on those ids instead of the bubble map's; never overwrites an existing box |
| `_src/board-games/src/lib/flowchart/flow.js` | **Entry point:** `start(gameKey, firstCategory)` -> `{ gateway, steps, first, order }` |
| `.../gateways.js` | Per-gateway config, all 9 games |
| `.../options.js` | Options for each step, the step order (`stepOrder`), section 5's category ids (`normaliseCategory`) |
| `.../score.js` | Live "still matching" count, the score, the recommendation and the opposite game |
| `.../radar.js` | Radar chart geometry and scales (complexity, playtime, players) for any game row; plain JS for the React site |
| `.../RadarChart.svelte` | The draft's radar: `<RadarChart game={row} reference={gatewayRow} />` |
| `.../FlowchartDraft.svelte` | The draft UI: `<FlowchartDraft gatewayKey="catan" first={story.preferences[0]} games={rows} />` |

## Changes after the user's vetting (2026-11-29)
1. **Setting step cut.** Gone from the flow, the scoring, the opposite rule and the outcome tables.
2. **Gateway games and spin-offs excluded:** kept. Ticket to Ride: Europe (14996) is now a spin-off of plain
   Ticket to Ride.
3. **Ticket to Ride = plain Ticket to Ride (9209):** key `ticket-to-ride`; weight 1.84, 2-5 players (best 4,
   good 2-5), 30-60 min, from the data. The curated theme (Trains) and 4 mechanics are all tagged on 9209 too.
   The user's bubble-map themes for 9209 are the same as Europe's (history, economic).
4. **Pit and Istanbul:** accepted, no rule changed for them.
5. **BGG link and box image** on the result and on the opposite game: the box at the side (beside the name on
   phones, its own column on wider screens), a "<name> on BoardGameGeek" link to
   `https://boardgamegeek.com/boardgame/<id>` (new tab); the box links there too. A missing image shows a block in
   the game's first bubble-map theme colour with the name on it.
6. **Any first category (section 5 link).** The reader can start from theme, mechanics, complexity or length.
   Order after it (Claude's): its partner (theme <-> mechanics, complexity <-> length), then the other pair,
   then players. E.g. length first: length, complexity, theme, mechanics, players.
7. **Rolled out to all 9 gateways** (tables below).

## Changes on 2026-11-30
1. **Pit (140) never recommended** (the user's rule): neither as a pick nor as an opposite, on every gateway.
   `NEVER_RECOMMEND` in `gateways.js` feeds `EXCLUDED_IDS`, so the page and the enumerator both drop it.
   Before -> after (most common pick): Catan Pit 9.3% -> 7 Wonders 4.4%; Splendor Pit 11.3% -> Port Royal
   12.2%; Love Letter Pit 7.7% -> Citadels 7.0%; Sushi Go! Point Salad 19.7% -> 22.7%; Ticket to Ride Railroad
   Ink 14.9% -> 15.9%; Carcassonne top is now Castle Panic 5.4%; Codenames top is now Sherlock Holmes CD 11.8%.
   Pandemic unchanged. 282 distinct picks across all gateways; 312 games as a pick or an opposite.
2. **`picks_share.csv`** (new, from `enumerate_outcomes.mjs all`): every pick (`pick`), every game among the
   final options (`final`) and every opposite (`opposite`) per gateway, with its number of paths and share.
3. **No theme step for single-theme gateways** (the user's rule): on the 7 gateways with one curated theme, the
   theme is applied without asking (`flow.preset`, `presetChoices` in `options.js`) and `stepOrder(first, gw)`
   leaves the theme step out. Step 1's button shows the theme: "Theme: Economic" (Claude's wording). A reader
   who starts from theme still gets the +10 on theme and goes on to mechanics. Carcassonne (2 themes) keeps the
   step. The path count and every pick are unchanged: the one theme was the only answer anyway.
4. **The final branch shows a few games** (the user's rule; **3 is Claude's number**, `FINAL_OPTIONS` in
   `score.js`, read by `finalOptions()`): the 3 best scores, best first, then the opposite. The opposite is never
   one of the 3 (its "different theme" rule still keys on the best pick), which moved a few opposites
   (e.g. Codenames 21 -> 23 distinct). The draft page shows the 3 as cards ("Your games", "1 of 3"), each with
   "Why it matched" and its own score breakdown; runners-up 4-5 in a closed "Runners-up" list.
   Games in the final 3, across the gateways: 87 (Codenames) to 196 (Pandemic). 394 games now appear as a pick,
   a final option or an opposite (390 after change 6); 61 of them had no box image (fetched later the same day, see Box images).
5. **Initial choice:** kept as it is (the user, 2026-11-30): step 1 asks for a category.
6. **Four more games never recommended** (the user's rule), added to `NEVER_RECOMMEND` with Pit: Sherlock Holmes
   Consulting Detective: The Thames Murders & Other Cases (2511; the only Sherlock Holmes game in the top 500),
   Chronicles of Crime (239188), Las Vegas (117959), The Game (173090; not The Game of Life, which the 6.0 rating
   floor already drops). Biggest moves: Codenames' top pick Sherlock Holmes 11.8% -> The Resistance 12.5%;
   Love Letter's second Sherlock Holmes 5.5% -> Jaipur 5.6%, Citadels 7.0% -> 8.0%. 448 games remain eligible.
7. **Dotted options built** (the user's sketch: "dotted squares are mechanics or themes NOT in the chosen
   game"). Lists are Claude's suggestions, accepted by the user unchanged: `DOTTED` in `gateways.js`, the
   commonest tags each gateway lacks among eligible games within 0.8 weight of it. 3 dotted mechanics on every
   gateway; dotted themes only on Carcassonne (Fantasy, Animals). **Single-theme gateways get no dotted themes**
   (the user's rule), so their theme step stays skipped. `getGateway()` adds `dottedMechanics` /
   `dottedThemes`; `buildSteps()` lists the gateway's own tags first, then the dotted ones, each option with
   `dotted: true|false`. The reader still picks one or two, from the whole list.
   Scoring (Claude's): a dotted tag scores like any picked tag (exact tag only; no related-tag or bubble-map
   half credit). The focus penalty still counts only the gateway's own tags the reader left out, so picking
   only dotted mechanics marks down games that have the gateway's own mechanics.
   Paths grow 15,296 -> 75,008 (Carcassonne 3,456 -> 40,320 with its dotted themes). Picks spread out:
   distinct picks Catan 89 -> 132, Codenames 44 -> 88, Sushi Go! 63 -> 118. Top picks now: Catan **Agricola
   9.6%** (see open questions), Codenames Sheriff of Nottingham 10.9%, Sushi Go! Point Salad 12.3% (was
   22.7%), Love Letter Escape: The Curse of the Temple 8.9%. The enumerator now scores each path once.
8. **Radar charts** (the user asked): complexity, playtime and player count for the gateway game (Start card)
   and for each of the final 3 and the opposite, so they can be compared at a glance. Every chart except the
   gateway's own draws the gateway behind the game as a dashed grey outline; the game is a blue filled
   triangle (emphasis form; blue and grey pass contrast and colour-blind checks on the card colour).
   Geometry in `radar.js` (plain JS, no Svelte: `radarShape`, `radarGrid`, `radarSummary`, `RADAR_AXES`);
   `RadarChart.svelte` draws it. Each vertex has a hover tooltip; the SVG's accessible name lists all three
   values against the gateway's. Checked at 1280 and 360 px wide. **Scales are Claude's:** complexity = BGG
   weight 1-5; playtime = publisher's (box) time, log scale 10 min to 4 h+; players = most players supported,
   1 to 8+. Scoring and outcomes unchanged.

## Scoring now (out of 95; all Claude's, for the user to vet)
| Part | Points | Rule |
|---|---|---|
| Theme | 10 | share of the picked themes the game has; 0.5 for a related tag or the same bubble-map theme |
| Mechanics | 15 | share of the picked mechanics the game has |
| Complexity | 20 | inside the band = full; 0 at 0.3 weight outside; down to -20 |
| Length | 15 | inside the band = full; 0 at 1.35x the band edge; down to -15 |
| First category | +10 | added to whichever of the four the reader picked first |
| Players | 10 | plays that count (70%), a good count by BGG votes (30%); -5 if it can't be played |
| Popularity | 10 | log of rank in the top 500 |
| BGG rating | 5 | 0 at 6.0, full at 8.0 |
| Weight lean | -3 per point above 1 | the user's lean towards lighter games |

**What changed to stop one game taking a gateway (principled, no game named in the code):**
- **Focus** (diversity across answers): when the reader picks some of the gateway's mechanics (or themes) and
  leaves others out, a game that also has the left-out ones loses 0.75 x (share of the left-out ones it has).
  Picking "Deduction" alone and "Communication Limits" alone now lead to different games, instead of both
  going to the game that has all of Codenames' mechanics (Decrypto).
- **Theme 15 -> 10.** On 7 of the 9 gateways the theme step has one option, so it is a confirmation rather
  than a choice, and the few games with that exact tag won most paths (Point Salad 32% of Sushi Go!).
  A reader who starts from theme still gets 20.
- **Tighter closeness:** weight fit reaches 0 at 0.3 outside the band (was 0.5), time at 1.35x (was 1.5x).
- **"Lighter" and "heavier" reach 1.2 weight beyond the "about the same" band** (were open to 1 and 5), so
  "heavier than Sushi Go!" means up to 2.8, not Agricola (3.6). Catan: lighter 1.0-2.0, heavier 2.6-3.8.
- **Related theme tags (half credit)** where the curated theme has few or no other games (Claude's lists):
  Medical -> Biology, Environmental (no eligible game is tagged Medical: all 5 are Pandemic family);
  Spies/Secret Agents -> Murder/Mystery, Mystery / Cri, Polic, Mafia; Food / Cooking -> Farming, Gardening,
  "Pub, Bars, Bistros..."; Trains -> Transportation. Related tags also count for the live "still matching"
  count, so Pandemic's count doesn't drop to 0 at the theme step, and the opposite game avoids them.
  "Why it matched" names the tag, e.g. "not tagged Medical, but close: Biology".

Before tuning (setting cut, plain scoring): Sushi Go! Point Salad 31.9%, Codenames Decrypto 20.8%, Azul
Sagrada 20.0%, Ticket to Ride Railroad Ink 19.1%. After: highest 19.7% (Point Salad, the closest game to Sushi
Go! by every measure).

## Outcomes per gateway (`summary.csv`)
A path = first category (4) x theme picks x mechanic picks x players (4) x complexity (2-3) x length (4).
Theme and mechanic picks = one or two of the gateway's own tags plus its dotted ones.
"Pick" = option 1 of the final 3. "In final 3" = the game most often among the 3, with its share of paths.
| Gateway | Paths | Distinct picks | Most common pick | Share | Second | Top 10 share | Games in final 3 | Most often in final 3 | Distinct opposites | Most common opposite |
|---|---|---|---|---|---|---|---|---|---|---|
| Catan | 6,912 | 132 | Agricola | 9.6% | 7 Wonders 7.1% | 45.9% | 220 | Agricola 22.8% | 72 | Dead of Winter 10.6% |
| Carcassonne | 40,320 | 213 | Castle Panic | 9.1% | Tales of the Arabian Nights 4.2% | 32.8% | 312 | Castle Panic 14.8% | 131 | Wingspan 8.5% |
| Ticket to Ride | 5,376 | 150 | Railroad Ink: Deep Blue Edition | 14.2% | Port Royal 6.1% | 41.5% | 250 | Railroad Ink: Deep Blue Edition 21.3% | 74 | Wingspan 25.4% |
| Pandemic | 5,376 | 162 | Wingspan | 8.6% | Terraforming Mars 6.0% | 38.1% | 263 | Wingspan 12.9% | 107 | Race for the Galaxy 7.0% |
| Splendor | 4,032 | 114 | Jaipur | 8.3% | Port Royal 6.3% | 47.4% | 222 | Jaipur 14.8% | 53 | Wingspan 28.2% |
| Azul | 4,032 | 117 | Sagrada | 6.5% | King of Tokyo 5.6% | 43.7% | 200 | Sagrada 13.2% | 86 | Clank!: A Deck-Building Adventure 5.6% |
| Codenames | 2,688 | 88 | Sheriff of Nottingham | 10.9% | The Resistance 7.9% | 50.9% | 156 | Sheriff of Nottingham 18.9% | 36 | Onirim (Second Edition) 9.8% |
| Sushi Go! | 2,688 | 118 | Point Salad | 12.3% | Skull 6.1% | 44.9% | 215 | Point Salad 19.9% | 48 | Citadels 10.9% |
| Love Letter | 3,584 | 111 | Escape: Curse of the Temple | 8.9% | Citadels 8.6% | 47.9% | 195 | Port Royal 18.0% | 35 | King of Tokyo 13.1% |

All 9 gateways together: 426 distinct games appear as a pick, a final option or an opposite (355 as a pick,
426 in some final 3; 75,008 paths). The user's five excluded games (2026-11-30) appear nowhere.

## Box images
146 of the 310 already had a bubble-map thumbnail. The other 164 were downloaded from the `ImagePath` column of
the raw threnjen `games.csv` (BGG's own box image, cf.geekdo-images.com), one request every 2 seconds, into a
new empty temp folder outside the repo, processed by `process_flowchart_boxes.py` (160 px long side, WebP q78,
metadata dropped) into `static/images/boxes/`, and the temp folder deleted. 164 of 164 downloaded with no
failures (74 MB of originals, deleted); the 164 new thumbnails total 1,041 KB (about 6 KB each). The folder now
holds 364 boxes; all 310 picks and opposites have one, and `flowchart-top500.json` has `box`, `box_w`, `box_h`
for those 364. No existing file was overwritten. The user accepted BGG box art to represent each game.

**2026-11-30 (the user asked):** the final 3 and the dotted options brought in 89 more games without a box. Same
method: `ImagePath` from the raw `games.csv`, one request every 2 seconds into a new empty temp folder outside
the repo, 89 of 89 downloaded (45.8 MB of originals, deleted afterwards), processed by
`process_flowchart_boxes.py` (89 new thumbnails, 535 KB), then `build_flowchart_data.py` rerun: only the
`box`, `box_w`, `box_h` fields were added (no other field changed). The folder holds 453 boxes; all 426 games
that appear as a pick, a final option or an opposite have one.

## Data
- Top 500 = most `num_user_ratings` among non-duplicate games (cut-off 7,574 ratings). The top 500 by owners
  (`num_owned`) shares 442 of the 500 games.
- Every name in the user's gateway table exists in the data with exactly that spelling, and every one is tagged
  on its own game. "TableauBuilding" is BGG's spelling. BGG truncates some tag names ("Natur", "Polic",
  "Mystery / Cri", "Hanseatic Leagu").
- `story_themes` = the bubble map's 9 themes (the user's for the 200 hand-themed games, else mapped from BGG
  tags by `TAG_TO_STORY`). Now used only for half theme credit, the opposite's "different theme" rule and the
  placeholder colour.
- Playtime: a game's time is the range community minimum to publisher's time (Catan 60-120).

## Other rules (unchanged, Claude's)
- **Never recommended:** all 9 gateway games and their spin-offs in the top 500, and games rated below 6.0 on
  BGG (22 mass-market classics): Claude's. Pit, Sherlock Holmes Consulting Detective (Thames Murders), Chronicles of
  Crime, Las Vegas and The Game: the user's (2026-11-30). 448 games remain for every gateway.
- **Live count:** games meeting every answer exactly. It reaches 0 on most full paths; the score still picks
  the closest game. On Love Letter it is 0 on every full path (no other Renaissance game is near its weight).
- **Opposite:** weight 0.3-0.9 on the other side of the gateway, time band mirrored around the gateway's band
  but at most 2 bands from the reader's, and a different theme (not the picked theme tags or their related tags,
  not their bubble-map themes, no bubble-map theme shared with the pick).

## Open questions
- Radar scales (Claude's): player count uses only the maximum, so a 1-4 player game and a 3-4 player game look
  the same; playtime uses the box time, so Agricola (30-150) shows 150. Alternatives: the best player count,
  or the middle of the time range.
- The step order after the first category (partner, other pair, players last) is Claude's.
- Opposites are less spread than picks: Wingspan is the opposite on 26.2% of Splendor paths and 21.8% of Ticket
  to Ride's, Citadels on 23.3% of Sushi Go!'s. The opposite rules are strict (different theme, near weight), so
  few games qualify. Not tuned further.
- Theme points are lower than mechanics (10 vs 15) because most gateways had one theme option, now applied
  without a step. Whether to raise theme back to 15 is open.
- Related-tag lists for Medical, Spies, Food and Trains are Claude's.
- Point Salad now takes 22.7% of Sushi Go! paths (19.7% with Pit), the highest share of any gateway, and is in
  the final 3 on 29.9%.
- Number of final options (3) is Claude's. The 3 are the plain top 3 scores, so they can be close cousins
  (e.g. Century: Spice Road and Century: Golem Edition; Formula D and Formula Dé). No rule spreads them yet.
- **Agricola takes Catan:** top pick on 9.6% of Catan paths and in the final 3 on 22.8%; it wins 28.8% of the
  "Heavier than Catan" paths (the band reaches 3.8; Agricola is 3.64). 268 of its 664 wins are on "30 minutes
  or less": its community minimum is 30 min, and a game whose range starts exactly at a band's top edge gets
  the smallest time distance (0.05), so almost full time points. Possible fixes (not made): measure time from
  the publisher's time or the middle of the range, or narrow "heavier" for Catan.
- Paths with dotted picks raise the 0-exact-match count (e.g. Love Letter 3,528 of 3,584): few games carry both
  a dotted tag and the rest of the reader's answers. The score still picks the closest game.

## Wording that is Claude's (add to NEXT.md "Not the user's")
Every visible word on `/dev/flowchart`: step headings, option labels (category names "Theme", "Mechanics",
"Complexity", "Length"; player, complexity, time bands), the notes on options ("Catan plays this", "Catan's
length"), "Starting from", the counter sentences, "Your games", "1 of 3", "Why it matched" lines (including
"not tagged X, but close: Y"), "Score breakdown", "Runners-up", "<name> on BoardGameGeek", "(opens in a new
tab)", "Something different", "Aimed at ...", "Continue", "Start over", the draft banner, the dev page's
"Start from (as section 5)" / "ask" switch, "Theme: <theme>" on step 1 for single-theme gateways, "Pick one or
two themes" / "Pick one or two mechanics", the key "Solid: <game>'s mechanics. Dotted: not in <game>." and the
screen-reader text "(not in <game>)" on dotted options, and on the radar charts the axis names "Complexity",
"Playtime", "Players", the tooltips ("weight 2.3 / 5", "120 min on the box", "up to 4 players") and the
legend (the two game names with a solid and a dashed line).
