# Recommendation flowchart (sections 6, 7 and 9): DRAFT

The draft page is `/dev/flowchart` (`?game=<key>` switches the gateway game, e.g. `?game=azul`).

## Files
| File | What |
|---|---|
| `build_flowchart_data.py` | Writes `_src/board-games/static/data/flowchart-top500.json` (run with the project venv, `python -I`) |
| `enumerate_outcomes.mjs` | `node enumerate_outcomes.mjs [gateway]`: every path through the flowchart, using the site's own scoring code, written to `<gateway>_outcomes.csv` |
| `catan_outcomes.csv` | Catan's 14,400 paths for vetting (7,200 distinct answer sets x 2 orders, theme first or mechanic first) |
| `_src/board-games/src/lib/flowchart/gateways.js` | Per-gateway config, all 9 games |
| `.../options.js` | Options for each step, built from a gateway's config |
| `.../score.js` | Live "still matching" count, the score, the recommendation and the opposite game |
| `.../FlowchartDraft.svelte` | The draft UI |

## Data
- Top 500 = most `num_user_ratings` among non-duplicate games (cut-off 7,574 ratings). The top 500 by owners
  (`num_owned`) shares 442 of the 500 games, so the choice of measure changes the edges only. Ratings is what
  the bubble map and section 4 already use for "popular", so it was kept.
- Every name in the user's gateway table exists in the data with exactly that spelling, and every one is tagged
  on its own game. "TableauBuilding" is BGG's spelling (no space). "Economic" exists (98 of the top 500).
  Some games have extra theme tags the table leaves out: Splendor and Azul also Renaissance, Love Letter also
  "Love / Romanc" (BGG truncates some tag names: "Natur", "Mystery / Cri", "Hanseatic Leagu").
- `story_themes` = the bubble map's 9 themes. The 200 games on the user's hand-themed list keep the user's
  main and sub theme. The other 300 are mapped from BGG theme tags (`TAG_TO_STORY` in the script, Claude's
  mapping) plus BGG's War and Party categories from the raw `games.csv`. 39 games end up with none.
- Playtime: `com_max` always equals the publisher's time, so a game's time is the range community minimum to
  publisher's time (Catan 60-120).

## Rules (all Claude's, for the user to vet)
- **Never recommended:** all 9 gateway games, plain Ticket to Ride, and same-family spin-offs in the top 500
  (Catan Card Game, Pandemic Legacy S1/S2, Pandemic: The Cure/Iberia/Reign of Cthulhu, TtR Nordic/Märklin,
  Carcassonne: Hunters and Gatherers/The Castle, Azul spin-offs, Codenames Pictures/Duet, Sushi Go Party!).
  Also games rated below 6.0 on BGG (22 mass-market classics: Monopoly, Risk, UNO, Clue ...). 453 games remain.
- **Score** (out of 115): first category 25, second 15 (share of picked items the game has; a theme without
  the exact tag but with the same bubble-map theme counts half); players 10; complexity 20; time 15 (both can
  go negative when far off); story theme 15; popularity 10 (log of rank); BGG rating 5; minus 3 per weight
  point above 1. Ties go to the more popular game.
- **Live count:** games meeting every answer exactly. It reaches 0 on most full paths (12,158 of 14,400);
  the score still picks the closest game.
- **Opposite:** weight 0.3-0.9 on the other side of the gateway (lighter <-> heavier, "same" -> heavier),
  time band mirrored around the gateway's band but at most 2 bands from the reader's choice ("same" -> one
  band shorter), and a different theme (hard rule).

## Catan results (catan_outcomes.csv)
143 distinct games are recommended; 25 win at least 1% of paths; the top 10 cover 54%. Most frequent:
Istanbul 12.9%, Pit 12.5%, Above and Below 6.5%, Clans of Caledonia 4.5%, It's a Wonderful World 3.7%.
Median pick weight: lighter 1.48, same 2.50, heavier 3.46. The order of theme/mechanic changes the pick on 36%
of answer sets. Opposites: 80 distinct; Dead of Winter is the most frequent (14.6%).

## Wording that is Claude's (add to NEXT.md "Not the user's")
Every visible word on `/dev/flowchart`: step headings, option labels (player, complexity, time bands; "No
preference"), the notes on options ("Catan plays this", "Catan's length", "Catan's"), the counter sentences,
"Your game", "Why it matched" lines, "Something different", "Aimed at ...", "Continue", "Start over", the
draft banner and the open-question note.
