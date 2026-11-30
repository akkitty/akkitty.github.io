# Storyboard: "I don't want to play Catan again... pt 1"

Status: interview in progress. Wording in quotes is the user's, as written. Gaps are marked TODO.

## Big picture

- **Title:** "I don't want to play Catan again... pt 1" ("pt 1" because the user has ideas for a part 2 later)
- **Question:** none. In the user's words: "It will not answer a question, rather explore the landscape of
  modern boardgames for the casual player who has only played catan or other common gateway games."
- **One-line finding:** TODO (user skipped for now, 2026-11-29)
- **Scope:** the user chose to keep the entire scope as described (2026-11-29), after Claude flagged it as
  large for the time left and offered simpler versions.
- **Audience:** "the casual player who has only played catan or other common gateway games"
- **Data:** BoardGameGeek via Kaggle (threnjen, version 4, up to 2021). Duplicate editions are always excluded.
  `_analysis/CLAUDE.md` has the details.

## Sections in scroll order

| # | Section | must / nice | Status |
|---|---|---|---|
| 1 | Opening: short animated story of a person trying to get their friends to play board games, transitions into the title | must | detailed; sketch in; shelf descriptions TODO |
| 2 | Title: "I don't want to play Catan again... pt 1" | must | text in; style, phone TODO |
| 3 | Current landscape: "If not catan, then what?" + bubble map of 200 games clustered by theme | must | detailed; descriptions, images TODO |
| 3b | Overchoice: stats on how many good games exist vs how few get recommended; overchoice research | must | text in, visuals TODO |
| 4 | Gateway: games fly from the map into a stone gateway; definition and stats; others become gems | must | text in, stats TODO |
| 5 | Catan: Catan enlarges; popularity and stats; reader picks what they like most | must | outline only |
| 6 | Exploration flowchart: reader's choices in order, with stats per category | must | outline only |
| 7 | Recommendation: a matching game and an opposite game; zoom out to the full flowchart | must | outline only |
| 8 | Conclusion | must | outline only |
| 9 | Return to choicemaking: pick a different gateway game and redo the choices | must | gem behaviour in; rest TODO |
| – | Methods section | must | not yet discussed |
| – | AI-use note | must | not yet discussed |

## Section outlines (user's description, to be detailed one section at a time)

### 1. Opening
A short animation-type story of a person trying to get their friends to play board games, which
transitions into the title.

**Style:** scrapbooking, where the elements have ripped paper edges. Most elements are board game themed:
people are somewhat 3D wooden tokens (meeples), moved around by a large hand grabbing and moving them.

**Sketch:** `_vision/01-opening-1.jpg` … `01-opening-6.jpg`, split from the user's one-page drawn storyboard
(6 frames, portrait, phone-shaped). Saved without metadata. Small bits of neighbouring frames show at some edges.
Descriptions below are Claude's reading of the drawing, checked by the user. Use these instead of
re-reading the images. Colour key in the drawing: green = board games, red = shelf and table,
blue = meeples, yellow = hand, black = spoken text.

- **Frame 1 (shelf).** A tall bookshelf fills the frame, with three tiers separated by double red lines.
  Green rectangles are game boxes of mixed sizes, some upright and some lying flat in stacks.
  - Top tier: one tall upright box on the left, a stack of three flat boxes in the middle, a small upright
    box on the right.
  - Middle tier: three upright boxes on the left, one shorter upright box, and a stack of four flat boxes on
    the right.
  - Bottom tier: the blue meeple, filled in and seen from behind as head and shoulders, sits in the bottom
    left corner, cut off by the frame edge. It is small next to the shelf. Two or three upright boxes stand
    to its right.
  - Labels: "board games", "shelf", "meeple person".
  - No thought bubble is drawn.
- **Frame 2 (hand gives games).** The blue meeple, filled in and full body, stands in the lower middle with
  arms out sideways. A stack of flat green boxes rests on each arm: about three on the left and four on the
  right. A large open yellow hand, drawn in outline, reaches down from the top right towards the meeple.
  Label: "hand". No shelf is drawn in this frame.
- **Frame 3 (walk to table).** In the upper left, the filled blue meeple carries its two stacks of boxes and
  is partly cut off by the left edge, as if walking in. In the lower half is a red table in perspective, a
  trapezoid that narrows away from the viewer. Two filled blue meeples, the friends, sit at the near left and
  near right sides, partly off frame. Labels: "table", "other friends". The friends are blue in the drawing,
  not green and red.
- **Frame 4 (games on table).** The view looks down the table from the near end. The main meeple, blue
  outline, stands at the far end (the head) with a stack of two green boxes beside its right arm. Two filled
  green boxes already lie on the table. The yellow hand, at top left, pinches or holds something as if
  placing a game. The two friends, blue outlines, sit at the left and right sides, arms raised. Label: "hand".
- **Frame 5 (catan?).** Same table view.
  - Handwritten black text at the top: "why dont we just play catan." A long curved black line runs from
    that text down the right side to the right-hand friend, so the right-hand friend says it.
  - Below it, red text "catan?..." with a small red tick or tail pointing down at the main meeple, who is in
    blue outline at the head of the table.
  - On the near end of the table is a box drawn in black, doubled with green and red outlines, labelled
    "catanglitch" (the Catan box appearing with the glitch).
- **Frame 6 (distraught).** A close-up of the main meeple, filled blue and much larger, filling the lower
  half, with both arms raised to the head (head in hands). Large handwritten black text above:
  "I dont want to play catan again..". Label: "distraught".

The user confirmed the descriptions "mostly match" (2026-11-29).

**Drawing vs beats text (decided by the user, 2026-11-29)**
- The friends are different colours (green and red, as in the text), not blue as drawn.
- The red "catan?..." is the spooky styling.
- Beat 5's text is the real wording; the frame's shorter line is shorthand.
- Beat 1's thought bubble and the frame 2 shelf background are not drawn but are in the beats text.

**Beats** (user's wording; quoted text is on-screen text, as written)
1. A meeple in front of a board game shelf. Thought bubble: "what board games does akki want to bring to
   board game night?" The reader can click on some.
2. Once 4 games are chosen, zoom out. The games are plucked from the shelf by a giant scrapbooked hand and
   placed on the meeple's arms. We stay in front of the shelf.
3. The meeple walks over in a side-to-side jerky motion, as if moved by a child playing with a doll, and
   ends up at a table where 2 other meeples are sitting. The original meeple is at the head.
   Text bubble above: "I've been looking forward to game night the whole month guys, I thought this finals
   week would be my final week. so what do we feel like playing?"
4. The scrapbook hand places the games from the meeple's hands on the table one by one. The meeple
   briefly describes each game. Descriptions: TODO
5. One of the friend meeples says: "dude my brain is kind of fried today to learn any new rules. why don't
   we just play catan?" After a beat, the main meeple says "catan?" with a spooky shake effect on the word.
   The Catan game appears on the table with a horror glitch.
6. Zoom in on the main meeple, who changes to have his head in his arms. He says: " I don't want to play
   catan again". Those words transition into the title.

**Art:** the user takes photos and draws. Game images: found online or photographed by the user if
necessary (source and permission per image: TODO).

**Pacing / interaction:** the reader can choose to auto continue through the speech or click through
themselves. In beat 1 the reader clicks games on the shelf; 4 picks move the story on.

**Text layout:** text sits above the picture. Each meeple's words are in a different colour so it is
obvious who speaks. Main meeple (akki): blue. The other two meeples: green and red.

**On phone (360 px):** text above the picture, as above. Shelf of 20 at 360 px: TODO

**Title change:** the title now says "again" to match beat 6 (user, 2026-11-29). Beat 6 is written
"catan" in lower case and the title "Catan": TODO which casing.

**Shelf games** (user's list, "if this is too many we can easily cut down"), checked against the 2021 data:
| Game | In the data as |
|---|---|
| Avalon | The Resistance: Avalon (2012) |
| Azul | Azul (2017) |
| Camel Up 2nd Edition | Camel Up (Second Edition) (2018) |
| Carcassone | Carcassonne (2000) |
| Century: Golem Edition | Century: Golem Edition (2017) |
| Citadels | Citadels (2000) |
| Courtisans | **not found** (only an unrelated 1988 game, Courtisans of Versailles) |
| Dune: Imperium | Dune: Imperium (2020) |
| Everdell | Everdell (2018) |
| Hanabi | Hanabi (2010) |
| Giza | unclear: Giza (2005) or Giza: The Great Pyramid (2012); does not matter (user) |
| No Thanks! | No Thanks! (2004) |
| Parks | PARKS (2019) |
| Roll for the Galaxy | Roll for the Galaxy (2014) |
| San Francisco | unclear: San Francisco (2000) or 1906 San Francisco (2018); does not matter (user) |
| Sky Team | **not found** (the data ends in 2021) |
| Sushi Go Party! | Sushi Go Party! (2016) |
| Terraforming Mars | Terraforming Mars (2016) |
| Wingspan | Wingspan (2019) |
| WordARound | WordARound (2012) |

The user: the shelf games only need a short description in the opening, which the user will write, so the
exact editions do not matter. They are not tied to the data.

**Shelf photos (user, 2026-11-29):** front and side photos of each box, cut out with no background, in
`%USERPROFILE%\Downloads\board games labelled no background\`. The digital boxes may be a little imperfect,
not perfect rectangles. Box sizes come from the real boxes' dimensions (looked up online).
**Decision (user, 2026-11-29): the shelf uses the photographed games.** Race for the Galaxy replaces Roll for
the Galaxy and Codenames replaces WordARound. Sushi Go Party! stays: the "sushi go" photo is the Party tin.

**Open points**
- The meeple's short description of each shelf game: TODO (the user will write them)
- Data: none needed in the opening.

### 2. Title
- **Text (as written):** big letters saying "I don't want to play Catan again... pt 1"
- **Subtitle:** "An exploration of modern board games you may like"
- **Byline:** "By Akash Chindam" (the user chose to put their name on the public page)
- **Motion:** "Catan" is jittering and shaking in a horror way.
- **Scroll:** no scroll cue; the reader just scrolls.
- **Arrives from:** beat 6's " I don't want to play catan again" transitions into the title.
- **Visual / style:** TODO (whether it keeps the scrapbook look)
- **On phone (360 px):** TODO
- **Reduced motion:** TODO (what the shake becomes for readers who turn motion off)
- **Data:** none.

### 3. Current landscape
A bubble-type map of the many board games we have now, to illustrate the vast breadth of modern board games.
(First outline said "what should we play then?"; the on-screen text is now the line below.)

**Text:** "If not catan, then what?" Let the mass of bubbles indicate the many available games.

**On scroll:** transitions from the "I don't want to play catan again" title. It scrolls to the bubble map,
and the text above morphs to sit above the bubble map. Only "catan" falls down from the title to make up
the new line. Further scroll steps inside the map: TODO.

**Which games:** 200 games for which free-use images can easily be found online. Themes are assigned by
the user, by hand (game list and themes: see "Game list file" below). Image sources: TODO.

**Chart: bubble map, clustered by theme (user's spec)**
- **Size:** popularity, which here is simply the number of user ratings (`num_user_ratings`).
- **Clusters:** 9 themes, each a different colour (abstract dropped, 2026-11-29):
  | Theme | Colour |
  |---|---|
  | nature | green |
  | scifi | navy blue |
  | war | red |
  | art | pink |
  | fantasy | dark red |
  | history | yellow |
  | economic | orange |
  | party | rainbow |
  | horror | black |
- **Optional decoration** ("we may even add"): a little theme on the bubbles, such as leaves around nature,
  stars around scifi, paint around art. Others: TODO.
- **Anchors:** one game per theme, chosen by the user (see "Anchors" below).
- **Layout:** one invisible anchor point per theme, spread around a circle. Use a D3 force simulation to pull
  bubbles towards the theme or themes they most match. Collision so bubbles don't overlap, and a mild charge
  so it breathes.
- Place themes that often overlap next to each other on the circle (e.g. fantasy beside horror, history
  beside war), so mixed games don't have to cross the whole map. Circle order: see below.
- Organic and a bit messy is fine. No hard cluster boundaries.

**Interaction**
- Computer: hovering a game enlarges its bubble and pops up a small box with a description and image, and
  an option to go to the BoardGameGeek site.
- Mobile: the same happens when the game is tapped. The reader can enlarge the bubbles (zoom) and scroll
  around a little.
- **Pop-up contents:** description, image, name, year, player count, playtime, link to BoardGameGeek.
  Descriptions: in the user's updated CSV. Link: the CSV's `bgg_url`, else `https://boardgamegeek.com/boardgame/<bgg_id>`.

**Libraries / motion:** D3 force (`d3-force`), plus zoom and pan on mobile (`d3-zoom` or similar).
Reduced motion (stop the "breathing"): TODO.

**Data check (Claude, 2026-11-29)**
- Name, year, player counts, playtime, number of ratings and `bgg_id` are all in `games.parquet`.
- **The 10 themes first proposed (abstract since dropped) do not map one-to-one onto the data's 217 theme tags:**
  | User's theme | In the data |
  |---|---|
  | fantasy | `Fantasy` (2,695 games) |
  | scifi | `Science Fiction` (1,667); also `Space Exploration` (291) |
  | economic | `Economic` (1,508) |
  | horror | `Horror` (693) |
  | art | `Art`, only 61 games |
  | war | no single tag: `World War II`, `Modern Warfare`, `American Civil War`, `World War I`, `Napoleonic`, … |
  | history | no single tag: `Ancient`, `Medieval`, `Prehistoric`, `Civilization`, … (overlaps war) |
  | nature | no tag: closest is `Animals` (1,364) |
  | abstract | no theme tag: BGG's `Cat:Abstract` column in the raw `games.csv` (not kept in the tables) |
  | party | no theme tag: BGG's `Cat:Party` column in the raw `games.csv` (not kept in the tables) |
  Decided: the user assigns themes by hand for the 200 games, so the data's theme tags are not used here.
- The data has no descriptions or images.

**Notes for the build (Claude)**
- War (red) and fantasy (dark red) may be hard to tell apart, and horror (black) needs a page background
  it shows against. Shades chosen in the build and **approved by the user (2026-11-29)**: nature #3b9a4c,
  scifi #1f3c88, war #e3342f, art #ec6fa9, fantasy #7b1838, history #f2c12e, economic #f28a1e,
  horror #151515, party diagonal rainbow gradient (#e8453c → #8e44ad). Bubbles have a white edge.
- Descriptions: all 200 in the user's CSV. Images: 92 of 200 found (Wikimedia Commons, free licences, credits
  in `static/data/image-credits.json`; most need attribution in the methods section). Retry the 3 that
  rate limits blocked (Hero Realms, Thurn and Taxis, Mysterium): user approved, 2026-11-29.
- **Not the user's (added by Claude in the build):** a small colour legend and a key/hint line under the
  map. The user keeps them for now but may remove them (2026-11-29).

**Game list file:** `Downloads\board_game_themes.csv` (outside git, user's file): 200 rows, columns
`rank, game, main_theme, sub_theme`.

**Update (user, 2026-11-29):** new version with columns `rank, game, main_theme, sub_theme, description,
bgg_id, bgg_url, link_checked`. The bubble map branch copies it to `_src/board-games/scripts/data/`. Checked:
- Every row has a description (40–144 characters, the user's text, used as written) and a `bgg_id`.
  Join on `bgg_id`.
- `link_checked`: 100 yes, 100 no.
- **Row 134, "Sherlock Holmes Consulting Detective: The Thames Murders & Other Cases", has `bgg_id` 204305,
  which the data names "…Jack the Ripper & West End Adventures" (2016). The Thames Murders is 2511.**
  **Decided (user, 2026-11-29): The Thames Murders, id 2511.** The CSV still says 204305; the data script
  uses 2511. Fix the CSV row when convenient.

Checks of the first version, 2026-11-29:
- All 200 names match a game in the data, and all themes are among the 9.
- Main themes: fantasy 34, history 27, scifi 26, nature 24, economic 24, party 22, war 18, horror 13, art 12.
- No description column (fixed in the update above).
- Four names matched more than one game: Eclipse, Trajan, Samurai, Port Royal. Settled by the update's
  `bgg_id` (72125, 102680, 3, 156009).
- Bubble colour = `main_theme`. The pull towards `sub_theme` is weaker. Weights: TODO in build.

**Anchors** (user's list, 2026-11-29; per theme, the first game is the first choice and the second the backup)
| Theme | First choice, backup | Check against the 200-game file |
|---|---|---|
| horror | Arkham Horror, Mansions of Madness | both in file (Mansions = Second Edition) |
| nature | Wingspan, Cascadia | **Cascadia not in the file** (in the data: 3,686 ratings) |
| economic | Brass: Birmingham, Power Grid | both in file |
| art | Azul, Dixit | both in file |
| history | 7 Wonders, Through the Ages | **7 Wonders is `art` in the file**; Through the Ages: which edition (file has both) |
| party | Codenames, Wavelength | **Wavelength not in the file** (in the data: 5,975 ratings) |
| scifi | Terraforming Mars, Twilight Imperium 4 | both in file (Fourth Edition) |
| fantasy | Gloomhaven, Spirit Island | both in file |
| war | Twilight Struggle, War of the Ring | **War of the Ring (Second Edition) is `fantasy` in the file** |
Anchors are not the biggest bubble in most themes; that is fine, they just sit at the anchor points.
**Decided (user, 2026-11-29):** history uses **Through the Ages: A New Story of Civilization**. All other
themes use the first choice (Cascadia, Wavelength and War of the Ring are backups only, so their problems
don't matter).

**Circle order:** party in the centre (user). The other 8 around it were chosen by Claude (user: "up to
you") from how often two themes share a game in the file:
art → economic → history → war → scifi → horror → fantasy → nature → (back to art).
This keeps fantasy beside horror and history beside war, and puts the most shared pair, economic–history
(38 games), together.

**Bubble map update (user, 2026-11-29):** each bubble shows an image of the actual game box, and the bubbles
get interesting decorations (designed with the downloaded skills). **Decision (user, 2026-11-29): box images
are BGG box thumbnails, downloaded into the repo.** This replaces the earlier "free licences only, never BGG"
rule for the bubbles; the user was told box art is publishers' copyright and against BGG's image terms.
Methods must credit BoardGameGeek and the publishers for box images.

### 3b. Overchoice
New section after the bubble map, labelled "overchoice" (added by the user, 2026-11-29). **must**.
Includes some statistics and some findings.

**Text (as written):**
1. "There are over 2700 highly reputable* board games out there, but the same X games get recommended Y%
   of the time."
   - Footnote *: "highly reputable" means >1000 ratings on BGG and in the top 50% of games by bayesian rating.
2. "Choice paralysis, or Overchoice, leads to people playing the same games over and over again. With too
   many options, we tend to scurry back to familiar holes even more than if there were only a couple things
   to choose from."
   - Cites Le Lec, F., Lumeau, M., & Tarroux, B. (2022). How choice proliferation affects revealed
     preferences. Theory and Decision, 93(2), 331–358. https://doi.org/10.1007/s11238-021-09848-7
3. "How many people are missing out on a game they would love because they have too many options scaring
   them away from trying something new? Too many. Too many I tell you. Let's fix that today. Let's find you a
   game you'd like. But to get there, we gotta start someplace. And what better place to start than the
   gateway (beginning)."

**Transition to section 4:** a few games from the bubble map fly down the screen to form a circle in the
centre of a stone medieval gateway with slots in the corners for gems. Gateway games are covered in the next section.

**Data checks (Claude, 2026-11-29)**
- **"over 2700": supported.** 2,789 games have more than 1,000 ratings and are in the top 50% by Bayesian
  average (of 21,866 games, duplicates excluded, 2021 data). Note: every game in the data already has 30+ ratings.
- **X and Y (Reddit recommendation threads): not in the repo.** No Reddit scraping exists in `_analysis/`.
  The user will give the scraping details later. Scraper, thread list, date range and how a
  "recommendation" is counted: TODO.
- **Source vs text:** the study had people rank content websites in sets of 4 or 8. Familiar sites ranked
  first 72.8% of the time with 4 and 80.4% with 8. That supports "bigger sets push people toward familiar
  options". It is not about board games, and "leads to people playing the same games over and over again"
  goes further than the study. The user's own source note says to check the published tables before quoting
  numbers. The text as written quotes none.

**Visual:** a meeple with a bunch of games circling around its head, visibly distressed. It shrinks and
goes to the side as graphs and charts come up to prove the overchoice claim.
**Charts:** which graphs and charts, and what each shows: TODO. Candidates from what exists: the 2,789
reputable games count, and X/Y from Reddit once scraped.
**On scroll:** which text block goes with which step: TODO.
**On phone:** TODO
**Sketch:** none yet. TODO

### 4. Gateway
**Opening line:** "to get someplace we need to start somewhere, why not start at the entrance"
(Section 3b's text now leads in with "And what better place to start than the gateway (beginning).")

**Arrives from 3b:** a few games from the bubble map fly down the screen to form a circle in the centre of a
stone medieval gateway with slots in the corners for gems.

**Gateway games (user's list, as written):** Catan, Carcassone, Ticket to ride europe, pandemic, splendor,
azul, codenames, Sushi go, love lette
("Sushi go" = the original Sushi Go! (user, 2026-11-29); "love lette" read as Love Letter.)

**Text (as written):** "gateway games are the games most recommended frequently for beginners. appealing
theme, approachable mechanics (not too complex for beginners). it is a game that works to make people who
don't enjoy board games realize that there's more to this hobby than just monopoly (we don't speak of
monopoly). Gateway games are frequently very popular, but not always the best in the genre."
(Final on-page wording and casing: the user's, TODO if it changes.)

**Stats (user, 2026-11-29):** two graphs to make the point that gateway games are the popular, recommended
ones, but not the best games. No stat cards per game.
1. The most recommended games (Reddit counts, `rec_comments`).
2. Transition to overall ranking: the top 10 most recommended games spin down significantly and show their
   overall (BGG) ranking, to show how low they are overall.

Claude data check (2026-11-29; Reddit `rec_comments` 2015 to Nov 2026, BGG rank by bayesian rating among
non-duplicate games, 2021): the top 10 most recommended and their BGG rank are Catan 432, Ticket to Ride 191,
Pandemic 107, Carcassonne 190, Codenames 103, Azul 58, 7 Wonders 74, **Gloomhaven 1**, **Wingspan 22**,
Splendor 183. So 8 of 10 drop, but Gloomhaven (BGG #1) and Wingspan (#22) don't. Also, rank 58 to 432 out of
about 21,900 games is still the top 2%: "low" is relative to the very top, not to all games.
**Decision (user, 2026-11-29): Ticket to Ride in both graphs is plain Ticket to Ride (bgg 9209)**, not
Ticket to Ride: Europe: Reddit posts almost always say just "Ticket to Ride" (#2, 7,043 comments, BGG rank
191; Europe is #144, 485 comments, BGG rank 130).
**Decision (user, 2026-11-29): use the 9 gateway games** for the spin-down, not the top 10 most recommended.
All 9 drop (BGG rank 58 Azul to 484 Sushi Go!). Graph 1 still shows the most recommended games, with the
gateway games highlighted. Methods must note the period mismatch (Reddit 2015 to Nov 2026, BGG ranks 2021).

**Earlier note:** "Stats will be displayed". Which stats and which chart: TODO (the user will decide later). Data (Claude, 2021, duplicates excluded):
| Game | User ratings | Most-rated rank | BGG rank (Bayesian) | Weight |
|---|---|---|---|---|
| Pandemic | 108,101 | 1 | 107 | 2.41 |
| Carcassonne | 107,937 | 2 | 190 | 1.91 |
| Catan | 107,141 | 3 | 432 | 2.31 |
| Codenames | 73,522 | 7 | 103 | 1.28 |
| Splendor | 63,986 | 13 | 183 | 1.80 |
| Ticket to Ride: Europe | 62,650 | 15 | 130 | 1.93 |
| Azul | 61,527 | 16 | 58 | 1.76 |
| Love Letter | 59,080 | 18 | 295 | 1.19 |
| Sushi Go! | 37,606 | 43 | 484 | 1.16 |
| Sushi Go Party! | 25,396 | 96 | 205 | 1.31 |
- "Frequently very popular, but not always the best": supported. All are in the 100 most rated, and none
  is in the BGG top 50. Azul (58) is the closest.
- "the best in the genre": the data has no genre ranking, so the stats can only show "best overall". The
  user's 9 themes could stand in for genre: TODO if wanted.
- "most recommended frequently for beginners": not in the data. It could come from the Reddit scrape (TODO).

**On scroll:** Catan enlarges and becomes the focus for the rest of the article. The other gateway games
shrink, swirl and turn into gems on the stone archway.
- 8 games become gems. The archway can have more gem slots if it is arched (user).
- Each game turns into a different coloured gem with a different sparkle effect. Colours and effects: TODO.
- The gems come back in section 9.

**Visual / sketch:** stone medieval gateway. Sketch: TODO. **On phone:** TODO.
**Motion:** fly-in from the map, swirl into gems, Catan enlarging. Reduced-motion version: TODO.

### 5. Catan
Catan enlarges and the story explores this one game: briefly its popularity and some stats, then asks the
reader "what do you like most about catan? the mechanics, themes, complexity, or length?"

**Details (user, 2026-11-29):**
- **Text (as written):** "Catan has taken the world by storm, the quintessential modern board game even my
  parents have heard about. But if you've actually played catan, and been victim to one-too-many games when
  you could have played something else... what kept you coming back? Choose a category and pull on the thread
  to find what else might match your tastes. If you've never played Catan, feel free to choose randomly."
- **Categories shown:** mechanics, themes, complexity, length.
- **Stats:** the user will decide later. TODO.
- **Box photos:** `%USERPROFILE%\Downloads\catan all sides\` (back, bottom, left, right, top; PNG, 19 MB).
- **Question screen:** a 3D version of the Catan board floats, with the options around it, each with an
  appropriate icon. The reader picks **one at a time** (not a ranking of all 4).
- **After a pick (leads into section 6):** the other categories disappear and the chosen one splits into its
  options (its mechanics, or its themes, and so on). Under each option is a graph with a little exposition.
  When the reader picks an option, the others disappear and flowchart lines branch to the next category
  (to mechanics if theme was chosen first, to theme if mechanics was first, and so on) until the reader has
  chosen all their preferences and a game is allocated to them.
- **Question line (user, 2026-11-29):** both appear for now (the paragraph and "what do you like most about
  catan? ..."); the user will decide before finalising.
- **3D (user, 2026-11-29):** a rotating Catan **box**, not a board. The user will photograph the box from all
  angles; a 3D library animates it. TODO: the photos; library choice (add only when the section needs it).
- **Flowchart scope (user, 2026-11-29):** the reader goes through only the mechanics and themes **Catan
  has**, not every one that exists. Data (2021): 10 mechanics (Dice Rolling, Hexagon Grid, Modular Board,
  Network and Route Building, Negotiation, Trading, Income, Race, Random Production, Variable Set-up); only
  **1 theme tag, Economic** (bubble map: main theme economic, sub-theme nature).
- **Open (TODO):** icons per category; phone layout; the theme branch has one option in the data (see the
  interview questions).

### 6. Exploration flowchart
A simplified flowchart, not yet fully shown, follows the reader as they choose what they like about Catan,
in their order of preference. Example: theme first, then which mechanics, then whether the length could be
longer or shorter. Each choice shows statistics about that category, for example how board games have
increased in complexity over the years, or how the popularity of dice rolling has gone down although it is
a quintessential board game trait.

**Details (user, 2026-11-29):**
- **Themes:** if the reader picks theme first, show a couple of themes, not just Economic. Which themes is the
  user's editorial choice. **Superseded (user, 2026-11-29): use the gateway table in section 9: Catan's theme
  is Economic.** (Earlier answer: economic, negotiation.)
- **Complexity:** options relative to Catan (e.g. lighter / about the same / heavier; Catan's weight is 2.31
  of 5). TODO: exact labels and cut-offs.
- **Length:** Catan's length highlighted, with a couple of other options nearby, such as "30 minutes or less"
  and "more than an hour". TODO: the full option list (Catan's publisher playtime is 120 min).
- **Mechanics:** the reader sees only a few of Catan's mechanics. **Superseded (user, 2026-11-29): use the
  gateway table in section 9: Dice Rolling, Negotiation, Network and Route Building, Trading, Variable
  Set-up.** (Earlier answer: dice rolling, hand management, trading, route/network building, variable setup.) (Data check: Hand Management is not one of
  Catan's 10 mechanics in the 2021 BGG data; the other four are. Kept as the user's editorial choice.)
- **Graphs under each option:** the user will add them later. TODO.
- **Layout and scroll:** the flowchart grows down the page; each choice adds the next step below.
- **Later effects (user will add):** faint lines in the background showing the other branches of the
  flowchart; an effect showing games being culled as options are chosen.
- **End view:** zoom out to show every path if possible. The user expects that to be a tangled mess, so it
  needs streamlining. TODO: how.
- **Phone (360 px):** options stack as full-width buttons for now.

**Flowchart draft vetted (user, 2026-11-29):** draft at /dev/flowchart (src/lib/flowchart, _analysis/flowchart).
Cut the final setting step. Exclude the gateway games (and their spin-offs). Ticket to Ride = plain Ticket to
Ride (bgg 9209), not Europe. Pit and Istanbul are acceptable picks. The result shows a link to the game's BGG
page and an image of the game at the side. Then roll the flow out to all 9 gateway games.

### 7. Recommendation
Based on the choices, a game recommendation "from the games I know are popular", plus one totally opposite
recommendation to broaden their horizons. Then zoom out to show the whole flowchart they followed and let
them explore the other potential games.

**Details (user, 2026-11-29):**
- **How a game is picked:** the data picks a game for each end point of the flowchart; the user vets all of
  them. TODO: the matching rule (e.g. reputable games that fit every choice, most popular first; what to do
  when nothing fits) and the list of picks for the user to vet.
- **Opposite game:** inverts complexity and length, but not too drastically, and has a different theme.
  TODO: what "not too drastically" means in numbers; which theme counts as different.
- **How it is shown:** the meeple from the opening picks the game out and brings it over to the reader.
  TODO: what is on screen with it (name, image, details, link), and the opposite game's presentation.

### 8. Conclusion
**Details (user, 2026-11-29):**
- **Text (as written):** "I deeply hope this has inspired someone out there to try a boardgame that ISN'T
  catan. And if Catan was never your jam you can pick a different gateway game to explore. Just say the word."
- **Button:** labelled "The Word", in fancy fantasy lettering. It "teleports the reader back to another tab
  that only has the gateway leading into the options" (leads into section 9).
- **"Another tab" (user, 2026-11-29):** a real new browser tab, a separate page.
- **TODO:** the teleport effect; the font; the visual around the text.

### 9. Return to choicemaking
The reader picks a different gateway game and redoes their choicemaking to get more suggestions.

**Replay page (user, 2026-11-29):** opens in a new browser tab from the conclusion's "The Word" button. The
replay is just a version of the flowchart with variable gateway games: no data, graphs or exposition ("I
don't want them to be searching for data in this replay"). The gateway games offered are the section 4 list
(Catan, Carcassonne, Ticket to Ride: Europe, Pandemic, Splendor, Azul, Codenames, Sushi Go!, Love Letter).
**Curated themes and mechanics (user, 2026-11-29, as given):**

| Game | Main themes | Main mechanics |
|---|---|---|
| Catan | Economic | Dice Rolling, Negotiation, Network and Route Building, Trading, Variable Set-up |
| Carcassonne | City Building, Medieval | Area Majority / Influence, Map Addition, Tile Placement |
| Ticket to Ride: Europe | Trains | End Game Bonuses, Hand Management, Network and Route Building, Push Your Luck |
| Pandemic | Medical | Action Points, Cooperative Game, Hand Management, Variable Player Powers |
| Splendor | Economic | Race, Set Collection, TableauBuilding |
| Azul | Art | Pattern Building, Set Collection, Tile Placement |
| Codenames | Spies/Secret Agents | Communication Limits, Deduction, Team-Based Game |
| Sushi Go! | Food / Cooking | Drafting, Set Collection, Simultaneous Action Selection |
| Love Letter | Renaissance | Deduction, Hand Management, Player Elimination, Score-and-Reset Game |

Decision (user, 2026-11-29): **this table is the source for section 6 too**, including Catan (replaces the
earlier section 6 answer). TODO: each game's complexity and length options.

**Gems (user, 2026-11-29):** bring the reader to the archway again and open up all the gems into the gateway
games, and let them choose another. The rest turn back into gems.

## Data checks (Claude, against the 2021 tables, duplicates excluded)

- **Gateway games are the most rated but not the best rated: supported.** BGG rank below is by Bayesian
  average among all non-duplicate games.
  | Game | User ratings | Bayesian avg | BGG rank |
  |---|---|---|---|
  | Pandemic | 108,101 | 7.49 | 107 |
  | Carcassonne | 107,937 | 7.31 | 190 |
  | Catan | 107,141 | 6.97 | 432 |
  | Ticket to Ride | 75,531 | 7.31 | 191 |
  | Codenames | 73,522 | 7.51 | 103 |
  Catan is the 3rd most rated game in the data but ranked 432nd. (The user's gateway list and full table: section 4.)
- **"Complexity has increased over the years": only partly.** Median weight by release period is
  2.25 (1980–84), 2.00 (1985–99), 1.76 (2000–04), then back up to 2.00 (2015–21). Complexity dipped and
  then recovered, so it is not a steady rise. Recent figures depend on the filter: 2020–21 is 2.36 for
  flagged games. Graph: `weight_by_year.py`.
- **"Dice rolling has gone down": only partly.** Its share of each period's games fell from 47.5%
  (1980–84) to 24.1% (1995–99), then rose again to about 30% (2020–21). Mechanic data: `mechanics_wide`.
- **Catan's mechanics in the data:** Dice Rolling, Hexagon Grid, Modular Board, Network and Route Building,
  Negotiation, Trading, Income, Race, Random Production, Variable Set-up. Weight 2.31; publisher playtime
  120 min.
- **Not in `_analysis/`:** short game descriptions for the hover boxes (the raw `Description` column was not
  kept), image sources, the Reddit recommendation counts, and the choice → recommendation mapping. These
  need to come from the user.

## Interview handoff (for the next session)

Last updated 2026-11-29. Sections 1–4 (with 3b), section 5 (stats deferred) and the gem behaviour of
section 9 are done. **The interview is finished (2026-11-29)**; see "Interview finished" below for what's
left and the build order.

### How to run the interview (the user's rules)
- Ask at most 3 questions per message, one section at a time. For each section cover: visual (sketch or
  Figma, and what's in it), text (the user's exact wording, headings, chart titles, labels), chart (type,
  axes, colours, highlights), data (which table or graph script, which games, filters), on scroll, interaction,
  on phone (360 px), motion and library needs.
- Use the user's words as written. Don't write or improve text unless asked. Mark gaps as TODO.
- Don't invent data or findings. Check claims against `_analysis/` and the Parquet tables
  (`%USERPROFILE%\Downloads\Pudding Cup\Data\threnjen_parquet\`, always exclude `duplicate_edition`),
  and say when data doesn't exist or a claim doesn't match.
- Ask follow-ups when an answer is vague. Say when something looks too big for the time left, suggest a
  simpler version, and let the user decide. (The user chose to keep the full scope.)
- "skip" means mark TODO and move on.
- Save this file after each section and show a short summary to confirm.
- Still to cover: sections 5–9, the conclusion, the methods section and the AI-use note.
- At the end: list all TODOs and a build order (all sections are must). **Ask before committing and
  pushing; the repo is public.**
- Python: `%USERPROFILE%\Downloads\Pudding Cup\.venv\Scripts\python.exe -I`. Keep scripts in the
  scratchpad, not the repo.

### Reddit data (section 3b X and Y)
Counts are in `_analysis/reddit/` (pushed 2026-11-29). **The user has not analysed them yet: don't put X or Y
numbers into the story or storyboard until they do.**
Counting unit (user, 2026-11-29): repeat mentions count repeatedly, **once per comment**: use the
`rec_comments` column (each top-level answer naming a game counts once), not `rec_threads`.
**User's finding (2026-11-29, as written):** "the top 2.8% of "reputable" games holds 50% of all
recommendations (from 2015 to 2021)." Claude check: by `rec_comments` over all 2,789 reputable games, 78
games (2.8%) hold 50%, which matches. That check used every thread (2015 to Nov 2026); the user's "2015 to
2021" period was not rechecked. TODO: confirm the period. Wording for the story is the user's.

### Section 5 questions (answered 2026-11-29; kept for reference)
1. **Text:** the user's exact wording for the part on Catan's popularity.
2. **Stats:** which ones appear, or decide later as in section 4? Available (2021 data): 107,141 ratings (3rd
   most rated), BGG rank 432, weight 2.31, publisher playtime 120 min, 10 mechanics (Dice Rolling, Hexagon
   Grid, Modular Board, Network and Route Building, Negotiation, Trading, Income, Race, Random Production,
   Variable Set-up).
3. **The question screen** for "what do you like most about catan? the mechanics, themes, complexity, or
   length?": what it looks like (e.g. 4 buttons around the enlarged Catan box), and whether the reader ranks
   all 4 in order or picks one at a time (section 6 says they choose "in the order they prefer").

### Then, still to ask
- **Section 6 (flowchart):** answered 2026-11-29 (see section 6, "Details"); open items are TODOs there.
  Original note:
  the branches and choices per category (which themes, which mechanics, length
  options, complexity options); the stats shown per choice; how the flowchart is drawn and revealed. The two
  example stats need care: complexity and dice rolling both dipped and then recovered (see "Data checks").
- **Section 7 (recommendation):** answered 2026-11-29 (see section 7, "Details"); open items are TODOs
  there. Original note: the mapping from choices to a recommended game and an "opposite" game.
  It comes from the user ("from the games I know are popular") and does not exist yet. Also what "opposite"
  means, and the zoomed-out flowchart's interaction.
- **Section 8 (conclusion):** answered 2026-11-29 (effect and font TODO).
- **Section 9:** answered 2026-11-29: new tab, flowchart only, variable gateway games.
- **Methods section** and **AI-use note** (must; CLAUDE.md asks for an honest AI-use note). The user will
  write both later (2026-11-29).
- **One-line finding** (skipped so far).

### Interview finished (2026-11-29): what's left, and a build order
All sections are covered. Methods and the AI-use note the user will write later; the one-line finding is
still skipped.

**Waiting on the user** (Claude can't do these):
- 3b: analysis of the Reddit counts for X and Y (unit: `rec_comments`).
- 4: which stats and chart.
- 5: Catan box photos from all angles; which stats.
- 6: Catan's themes (editorial) and the few mechanics; complexity and length option labels; graphs per option.
- 7: vet the data's picks (Claude prepares the list).
- 9: themes and mechanics for each of the 9 gateway games.
- Effects and fonts marked TODO (title style, teleport, "The Word" lettering); Methods; AI-use note.

**Build order** (Claude can start each part before the user's content arrives, with placeholders):
1. 5: question screen with the paragraph and question line, 4 category buttons picked one at a time; a
   placeholder box until the photos and 3D library come in.
2. 6: the flowchart that grows down the page, with stacked full-width buttons on phones; it reads its options
   from one data file the user fills in.
3. 7: the matching rule and a table of picks (and opposite picks) for the user to vet; then the meeple
   bringing the game over.
4. 8: the user's text and "The Word" button opening the replay page in a new tab.
5. 9: the replay page: gateway, gems, then the flowchart with the chosen game's lists.
6. 3b and 4: charts once the user decides the stats and X/Y.
7. Methods, AI-use note, image credits; then the built-site check and submission clean-up (NEXT.md step 4).

### Open TODOs collected so far
- **1 Opening:** the meeple's short description of each of the 20 shelf games; "catan" vs "Catan" casing in
  beat 6; image sources and permission; shelf of 20 at 360 px.
- **2 Title:** style (scrapbook or not), phone layout, reduced-motion version of the shake.
- **3 Bubble map:** images for 108 games (retry 3 rate-limited ones first); further scroll steps in the map;
  optional decoration (leaves, stars, paint); whether to keep Claude's legend and hint line.
- **3b Overchoice:** Reddit scrape for X and Y (user will give details); which charts; scroll steps; phone;
  sketch. Source note: the study is about websites, not board games (see section 3b).
- **4 Gateway:** which stats and chart (user will decide later); gem colours and sparkle effects; sketch;
  phone; reduced motion.

### Files and state
- This file, the README note and `_vision/01-opening-1.jpg` … `01-opening-6.jpg` were pushed on the branch
  `storyboard` with a PR on 2026-11-29 (user approved). Merge is the user's call.
- The original one-page storyboard is on `main` as `_vision/photo_6079962714064232298_y.jpg` (uploaded by
  the user); the 6 frames are split from it.
- `board_game_themes.csv` is copied into the repo at `_src/board-games/scripts/data/` (bubble-map branch).
- **The build has started.** Its state, decisions and next steps are in `_src/board-games/NEXT.md` on the
  `integration` branch. Read that for anything about the website code; this file stays the plan.
