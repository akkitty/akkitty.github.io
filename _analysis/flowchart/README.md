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
| `picks_needing_images.json` | The 310 games that are a pick or an opposite on some path of some gateway |
| `process_flowchart_boxes.py` | Runs `scripts/process_box_images.py` (same size and quality) on those ids instead of the bubble map's; never overwrites an existing box |
| `_src/board-games/src/lib/flowchart/flow.js` | **Entry point:** `start(gameKey, firstCategory)` -> `{ gateway, steps, first, order }` |
| `.../gateways.js` | Per-gateway config, all 9 games |
| `.../options.js` | Options for each step, the step order (`stepOrder`), section 5's category ids (`normaliseCategory`) |
| `.../score.js` | Live "still matching" count, the score, the recommendation and the opposite game |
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
| Gateway | Paths | Distinct picks | Most common pick | Share | Second | Top 10 share | Distinct opposites | Most common opposite |
|---|---|---|---|---|---|---|---|---|
| Catan | 2,880 | 89 | Pit | 9.3% | 7 Wonders 4.4% | 40.5% | 52 | Dead of Winter 14.5% |
| Carcassonne | 3,456 | 96 | Tales of the Arabian Nights | 5.3% | Castle Panic 5.1% | 37.4% | 58 | Neuroshima Hex! 3.0 13.6% |
| Ticket to Ride | 1,920 | 91 | Railroad Ink: Deep Blue Edition | 14.9% | Pit 6.0% | 49.5% | 52 | Wingspan 21.9% |
| Pandemic | 1,920 | 109 | Terraforming Mars | 6.6% | Wingspan 5.1% | 39.6% | 61 | Race for the Galaxy 10.7% |
| Splendor | 1,152 | 62 | Pit | 11.3% | Port Royal 9.5% | 56.4% | 30 | Wingspan 26.6% |
| Azul | 1,152 | 69 | Sagrada | 10.7% | Pit 7.8% | 48.4% | 51 | The Isle of Cats 9.8% |
| Codenames | 768 | 43 | The Resistance | 11.3% | Sherlock Holmes CD: Thames Murders 11.1% | 64.7% | 21 | Hanabi 11.2% |
| Sushi Go! | 768 | 61 | Point Salad | 19.7% | Pit 8.7% | 62.5% | 26 | Citadels 22.3% |
| Love Letter | 1,280 | 70 | Pit | 7.7% | Citadels 7.0% | 46.6% | 22 | King of Tokyo 14.2% |

All 9 gateways together: 310 distinct games appear as a pick or an opposite.

## Box images
146 of the 310 already had a bubble-map thumbnail. The other 164 were downloaded from the `ImagePath` column of
the raw threnjen `games.csv` (BGG's own box image, cf.geekdo-images.com), one request every 2 seconds, into a
new empty temp folder outside the repo, processed by `process_flowchart_boxes.py` (160 px long side, WebP q78,
metadata dropped) into `static/images/boxes/`, and the temp folder deleted. 164 of 164 downloaded with no
failures (74 MB of originals, deleted); the 164 new thumbnails total 1,041 KB (about 6 KB each). The folder now
holds 364 boxes; all 310 picks and opposites have one, and `flowchart-top500.json` has `box`, `box_w`, `box_h`
for those 364. No existing file was overwritten. The user accepted BGG box art to represent each game.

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
  BGG (22 mass-market classics). 453 games remain for every gateway.
- **Live count:** games meeting every answer exactly. It reaches 0 on most full paths; the score still picks
  the closest game. On Love Letter it is 0 on every full path (no other Renaissance game is near its weight).
- **Opposite:** weight 0.3-0.9 on the other side of the gateway, time band mirrored around the gateway's band
  but at most 2 bands from the reader's, and a different theme (not the picked theme tags or their related tags,
  not their bubble-map themes, no bubble-map theme shared with the pick).

## Open questions
- The step order after the first category (partner, other pair, players last) is Claude's.
- Opposites are less spread than picks: Wingspan is the opposite on 26.6% of Splendor paths and 21.9% of Ticket
  to Ride's, Citadels on 22.3% of Sushi Go!'s. The opposite rules are strict (different theme, near weight), so
  few games qualify. Not tuned further.
- Theme points are lower than mechanics (10 vs 15) because most gateways have one theme option. Alternative: let
  single-theme gateways skip the theme step.
- Related-tag lists for Medical, Spies, Food and Trains are Claude's.
- Pit is in the top 3 for five gateways (light, short, 3-8 players, very popular). Accepted by the user for
  Catan; worth a look elsewhere.

## Wording that is Claude's (add to NEXT.md "Not the user's")
Every visible word on `/dev/flowchart`: step headings, option labels (category names "Theme", "Mechanics",
"Complexity", "Length"; player, complexity, time bands), the notes on options ("Catan plays this", "Catan's
length"), "Starting from", the counter sentences, "Your game", "Why it matched" lines (including "not tagged X,
but close: Y"), "<name> on BoardGameGeek", "(opens in a new tab)", "Something different", "Aimed at ...",
"Continue", "Start over", the draft banner, and the dev page's "Start from (as section 5)" / "ask" switch.
