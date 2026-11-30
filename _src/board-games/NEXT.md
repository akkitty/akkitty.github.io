# Build handoff: what's done, what's next

Last updated 2026-11-30. **Deadline: Monday 30 November 2026** (no time zone given, so submit early).
Read this, then `CLAUDE.md` in this folder, then `../../_vision/storyboard.md` (the plan and the user's wording).

## Where things stand
- Branch **`integration`** combines `storyboard`, `site-skeleton`, `opening` and `bubble-map`, with the real
  Opening (section 1) and Landscape (section 3, bubble map) mounted in `src/routes/+page.svelte`.
  `npm run build` compiles. Not yet checked in a browser as one page.
- The four source branches are pushed. PR #4 is the storyboard. Merge to `main` only when the user says so.
- Preview routes for single sections: `/dev/opening` (`?reduced=1`, `?auto=1`) and `/dev/landscape`.
- Sections 3b, 4 and 5 have the user's text in a scroll layout with TODO boxes for graphics. Sections 6–9
  and Methods are TODO boxes. Search for `<Todo` to find every gap.

## Rules (from the user and CLAUDE.md)
- Use the user's text as written. Don't write or improve wording. Wording Claude added must be marked as
  Claude's so the user can remove it (see "Not the user's" below).
- Don't invent data. Data: `%USERPROFILE%\Downloads\Pudding Cup\Data\threnjen_parquet\` (exclude
  `duplicate_edition`). Python: `%USERPROFILE%\Downloads\Pudding Cup\.venv\Scripts\python.exe -I`.
- Mobile first: check 360 px and desktop. Respect `prefers-reduced-motion`.
- Public repo: no personal details, keys or local user names. Ask before pushing.
- Never commit `board-games/` (built output) on a feature branch. After a build check, discard it:
  `git checkout -- board-games && git clean -fd board-games`. Rebuild it from `main` after merging, in one
  session only.

## Opening: shelf photos (done 2026-11-29)
- The shelf now shows the user's box photos (`static/images/shelf/`, data `static/data/shelf-boxes.json`):
  the **side (spine)** photo on the shelf, the **front (lid)** photo once picked up (on the arms and on the
  table). Cut-out edges are shown as they are (not masked to rectangles). No torn-paper edge on any game box
  (user): `GameBox` now defaults to `torn = false`, so the drawn stand-in and the Catan box lost it too;
  shelf, meeples and table keep theirs.
- **Scale:** every box from its real size in cm. Shelf 4.3 world px per cm (the tallest upright, Dune:
  Imperium 30.2 cm, is 130 px in a 140 px tier). Lids on the arms 2.4 px/cm (times meeple size / 230), on the
  table 2.4 px/cm times the table's perspective (0.8 to 1.25).
- **Layout** (`TIERS` in `opening/timeline.js`; `FLAT` in `script.js` matches): top tier Courtisans, Avalon,
  a stack of Sky Team / Parks / No Thanks! / Hanabi (bottom first), Citadels, Codenames. Middle tier Azul,
  Century, Race for the Galaxy, Carcassone, Sushi Go Party!, Terraforming Mars, Camel Up. Bottom tier a stack
  of San Francisco / Wingspan / Giza, then Dune: Imperium and Everdell. San Francisco (31.6 cm) is too tall to
  stand. Boxes left in a stack drop down when one under them is taken.
- **Spines:** portrait side photos stand as they are (titles read top to bottom; Terraforming Mars has its
  title across the foot). Carcassone, Citadels, Codenames and Sushi Go Party! have landscape side photos with
  the title upside down; they stand turned 90° so the title reads top to bottom. Flat ones marked upside down
  are turned 180°; Parks and Sky Team lie as photographed.
- **Estimate:** Giza has no published size. Used 30 × 24.4 × 5.9 cm (Claude's estimate: 30 cm wide lid,
  height from the lid photo's 1.23 aspect, depth from the side photo's 5.07 aspect). Measure the box to fix it
  (`ESTIMATES` in `src/lib/art/shelfBoxes.js`).
- **Fronts not rotated:** No Thanks! and Race for the Galaxy have vertical titles on their lid photos, but
  the rest of the art (card numbers, logos) is upright and the photo shapes match the listed w × h, so they
  are shown as photographed. Check against the real boxes.
- **Meeple beside the shelf (user):** the whole meeple now stands on the floor right of the shelf at the start
  (was only its head, in front). The shelf is drawn narrower (290 × 470, `Shelf` now draws at any width) so
  shelf and meeple fit a 360 px phone; in beat 2 the meeple stays there with its arms out.
- Tap targets: thin spines get an invisible tap area 30 world px wide; the top box of a stack one at least
  56 × 40. At 360 × 740 every game is at least 40 px in one direction (uprights 21 px wide, 60–92 px tall;
  Hanabi 40 × 28), and the tap areas don't overlap.
- Photos: `BoxPhoto.svelte` (falls back to the drawn `GameBox` if an image fails); the lids of picked games
  are fetched on pick, so they're ready for beat 2. Shelf data look-ups in `src/lib/art/shelfBoxes.js`.
- Checked at 360 × 740 (touch), 1280 × 800 and with reduced motion: picking, badges, glow, all beats, table
  with 4 lids, final line, Replay, image fallback; no sideways scroll; console clean.
- Not the user's: the layout (which games stand, lie, and where), the Giza size, the carry and table
  scales, the lids tilted on the arms, the sideways slide of a picked box that has others on top, the
  small hover lift on desktop, the meeple's exact spot and size beside the shelf, the narrower shelf.
- **Superseded in part by "Opening: shelf refinements" below** (Giza size, layout, shelf width, carried
  boxes, phone layout).

## Opening: shelf refinements (2026-11-29, later)
User's requests: "giza is half the size it is right now."; "on phone the meeple can overlap the shelf and
be slid to the side to view other games if necessary (by touch)."; "carried lids are showing the front, show
the side. show the front when the game is put on the table."; "have a mix of front facing and side facing
games on the shelf."
- **Giza halved:** estimate now 15 × 12.2 × 3.3 cm (w and h × 0.5, depth × 0.56; was 30 × 24.4 × 5.9).
  Still Claude's estimate; measure the box to fix it (`ESTIMATES` in `src/lib/art/shelfBoxes.js`).
- **Face-out mix (5 of 20, lid to the room, real size):** Hanabi propped up on top of the Sky Team / Parks /
  No Thanks! stack; Codenames leaning on the right wall at the end of the top row; Sushi Go Party! standing
  in the middle row; Giza propped up on the San Francisco / Wingspan stack; Courtisans leaning on the right
  wall at the end of the bottom row. The rest are spines as before. `TIERS` in `opening/timeline.js`
  (`{ face, lean }` entries). Shelf now 320 wide (was 290). `FLAT` in `script.js` is now only checked for
  the non-face-out games (Hanabi and Giza are still listed there; harmless).
- **Carried = spines, table = lids:** on the arms (beats 2–3) and in the hand on the way to the table each
  game shows its side photo, lying flat (carry scale 3.2 px/cm × meeple size / 230). In beat 4 the hand
  brings it to its spot still as a spine, then lays it down: the lid photo turns in (rotateX, 340 ms,
  `turn` prop on `BoxPhoto`); under reduced motion it just swaps. Picked games preload both photos.
  `photoFor(g, where)` in `timeline.js` says which photo shows where.
- **Phone (stage < 560 px wide):** in beat 1 the meeple (size 150) stands in front of the shelf's bottom
  right, overlapping it, and the shelf is drawn bigger (camera `CAM.shelfNarrow`; at 360 × 740 the shelf
  is ~350 px wide, scale 1.04, was 0.78). The reader swipes the shelf sideways (`opening/pan.js`: touch or
  mouse drag, momentum, rubber-band ends, range 0..`PAN_MAX` world px); the meeple stays put on screen, so
  the games behind it (Dune, Everdell, Courtisans) come out to its left. A drag never counts as a tap.
  Tabbing to a game pans it into view (clear of the meeple). From beat 2 on the pan eases back to 0 and
  the layout is the desktop one. Desktop is unchanged (meeple beside the shelf).
- **For the pager (`src/lib/pager.js`):** in beat 1 on a phone the opening's stage has `data-pan-x`;
  horizontal swipes there belong to the shelf. The pager should ignore horizontal swipes that start inside
  `[data-pan-x]` (vertical ones are fine: the stage has `touch-action: pan-y`).
- Checked at 360 × 740 (touch), 1280 × 800 and reduced motion: shelf mix; swipe to both ends (and a drag that
  starts on a box doesn't pick it, a tap does); keyboard focus pans; carried spines; lids on the table; all
  beats; Replay; tap targets all ≥ 40 px in one direction at 360; no sideways page scroll; console clean.
- Open: on a phone, beat 2's camera (the desktop one) shows the shelf and the carried spines small; the
  meeple's arm still overlaps Courtisans a little on desktop.
- Not the user's: which games face out and where, the leans, Giza's depth factor, the carry scale, the
  turn-over animation, the phone meeple size and spot, the 560 px phone cut-off, the momentum feel.

## Opening: auto-play and seamless join (2026-11-29, later)
- Auto-play: ticking it before 4 picks now auto-picks the rest (random, one at a time); the reading wait
  counts from when the step finished; Replay with auto-play on plays through. Under reduced motion it
  advances with cuts (no longer waits for Next).
- Seamless join: the opening has no panel of its own (page paper, title column), its art fades at the
  edges, controls are plain ink buttons, the last line is set exactly like the title h1 (catan in red) and
  sits where the title sits; Title has a `joined` layout and `handoff.js` dissolves the art under it.
  **Superseded by "Opening → title join, take 2" below.**
- Not the user's: the auto-pick when auto-play is ticked early; the art dissolving under the title; the
  last line restyled in the title's type (was blue serif); the map heading in the display font.

## Mobile/desktop check (done 2026-11-29)
Checked at 360×740 (touch, DPR 1 and 2), 1280×800, and with reduced motion. Fixed: the opening's game
boxes were 0 px wide (global `svg { max-width: 100% }` inside the width-less `.world`), so the shelf
looked empty everywhere. Everything else passed: six beats, picking, auto-advance (waits for Next under
reduced motion), Replay; title fits; map has no sideways scroll, `touch-action: pan-y`, tap pop-up and
desktop hover work; all scroll steps fire; step text sits on paper over the graphic on mobile and beside it
on desktop; focus rings show; no console errors.
Not tested: two-finger pinch (the DevTools tools can't send multi-touch; test on a real phone).
Open points for the user: all 200 bubbles are tab stops (keyboard users tab 200 times to get past the map);
on desktop the map is taller than an 800 px screen; an open pop-up covers the zoom buttons on mobile.

## Section 5 (Catan), built 2026-11-29
- **Stats (built 2026-11-29, user: "section 5. show all catan stats.")**: `src/lib/catan/CatanStats.svelte`
  sits between the paragraph and the question screen. Data: `static/data/catan-stats.json`, built by
  `../../_analysis/catan/build_catan_stats.py` (2021 BGG tables, duplicate editions excluded; Reddit counts
  from `_analysis/reddit/data/reddit_recommendations.csv`); no numbers are written in the component. Shown,
  in two groups named by source: Reddit r/boardgames 2015 to Nov 2026 (#1 most recommended, 7,398
  recommendation comments, 2.3% of all 321,409, with a share bar); BoardGameGeek 2021 (107,141 ratings, 3rd
  most rated; 165,651 owners, 2nd most owned; BGG rank #432 of 21,866 with a rank strip and "top 2%"; BGG
  rating 6.97 and average rating 7.14 as two 0–10 bars; weight 2.31 on a 1–5 dial; 3–4 players, best with 4,
  as meeples; 120 min on the box and 60–120 min community range on a 0–3 h scale; 1995; the 10 mechanics and
  the Economic theme as tags). Bars fill and the dial turns once when the panel scrolls into view (only if it
  starts off screen); still under reduced motion and without JS. Phone: 2-column tiles; 700 px+: 4 columns,
  panel up to 46rem wide.
- `Catan.svelte`: the user's paragraph (paper card), the stats panel (above), then the
  question screen: the user's question line, a floating 3D Catan box (Three.js 0.187.0, pinned) and the 4
  categories around it (desktop) or as full-width stacked buttons under it (phone).
- Picking one: the other 3 go away, the pick stays (on desktop it slides under the box) with a dashed
  "thread" below it. Clicking the pick again, or "Change", undoes it.
- **Hand-off to section 6:** `story.preferences` = `[pick]` (ids in `src/lib/catan/categories.js`:
  mechanics, themes, complexity, length); `[]` after undo. The Flowchart should start from `preferences[0]`.
- 3D: `src/lib/catan/CatanBox.svelte` + `box3d.js`. Three.js is dynamically imported one screen before the
  section (not in the opening's bundle); renders only while on screen and while the tab is visible; pixel
  ratio capped at 2; sideways drag spins it (`touch-action: pan-y`, so one finger still scrolls).
  Reduced motion: a still 3/4 view (front + right side). No WebGL: the flat front photo.
- Photos: the user's 6 photos → `scripts/process_catan_box.py <photos_dir>` → `static/images/catan/*.webp`
  (cropped to the box, resized, no metadata, 276 KB total). Box proportions from the photos: width 0.80,
  depth 0.26 of the height (matches the real box, about 29.6 × 23.4 × 7.4 cm). Originals are not in git.
- Checked at 360×740 (touch), 1280×800 and with reduced motion: renders, rotates, all 4 picks and undo work,
  live region announces, no sideways scroll, no console errors; `npm run build` compiles (Vite warns that the
  lazy Three.js chunk is over 500 kB; it only loads near section 5).
- Still TODO: final question wording (both the paragraph and the question line show for now);
  the "Catan enlarges" hand-off from section 4 (the box could be the target).

## Section 4 (Gateway), built 2026-11-29
- `Gateway.svelte`: a full-bleed, sticky 3D landscape behind the whole section; the user's two text steps
  scroll over it on paper cards (right-hand side on wide screens, centred on phones), then a third, card-less
  stats step shows the **chart area** with the two graphs (see "Section 4 graphs" below). StickyScrolly is no longer used here (it can't do a full-bleed background);
  Scrolly still reports the steps.
- **GSAP added** (`gsap` 3.15.1 with `gsap/ScrollTrigger`, client only, loaded in `onMount`): one ScrollTrigger
  with `scrub: true` (no smoothing) maps the section top → the stats step crossing 60% of the screen to
  progress 0 → 1. Killed on destroy; refreshed when the page height changes.
- 3D in `src/lib/gateway/` (see `BRIEF.md`): `scene.js` (renderer, camera, render loop, choreography as a paused
  GSAP timeline, power2.inOut), `archway.js` (the arch and 8 gem sockets), `environment.js` (sky, hills, grass,
  lights), `Archway.svelte` (canvas wrapper). Three.js loads one screen before the section; renders only while
  on screen and the tab is visible; pixel ratio capped (1.75 high / 1.25 low); 'low' quality (no shadows,
  less grass) under 700 px wide or with ≤ 4 cores / ≤ 4 GB. If either module is missing or throws, scene.js
  uses grey stand-ins.
- Choreography: starts centred and facing (arch ~60% of the height, slight low angle); ends turned 35°
  (camera orbits right), pulled back and up; the arch slides to the left third (wide) or top third (tall)
  by lens shift. Wide vs tall = aspect ≥ 1 (same rule in scene.js `isWide` and the CSS media query).
- Reduced motion: the end composition, one still frame, no sway/drift/sparkle. No WebGL: a CSS picture
  (sky, hills, arch silhouette); test with `?nowebgl=1`.
- `Archway` takes `gems` (8 × CSS colour | null), passed to the arch's sockets. Not wired to anything yet.
- **Floating gateway games (2026-11-29, after the user's "the bubbles are not floating around it"):**
  `src/lib/gateway/floaters.js`. The 9 gateway games (ids from `gateway-graphs.json` `gateway`) are
  bubble-map bubbles in 3D: camera-facing sprites with a canvas texture (theme disc from the `--theme-*`
  tokens, party = the `--theme-party` rainbow, paper rim, the box from `static/images/boxes/` as a tilted paper
  sticker, the same tilt rule as `BubbleBox.svelte`). Unlit, no fog or tone mapping, so the colours match the
  map; the arch hides the ones behind it. 9 draw calls, 256 px textures (160 px on 'low').
  - Arrival: once the scene is half on screen they fall from above, staggered, with a small overshoot
    (2.2 s, time-based). Scrolling back above the section sends them back up; leaving at the bottom doesn't.
  - Ring: a slowly orbiting tilted ellipse around the arch (one turn in about 2 minutes), front dipping and
    back rising, so the back ones show through the opening; gentle bobbing. World space, so the ring turns and
    shrinks with the arch's framing. On tall screens the start view is pulled back a little to fit the ring.
  - Gems (scrubbed, scroll progress 0.70 to 0.94, so it reverses on scroll back): Catan grows 45% and settles
    in the archway; the other 8 shrink and swirl into the 8 sockets and become gems (`setGems`) in their theme
    colour. The three party games take different rainbow stops (blue, purple, red) so all 8 gems differ.
    Pandemic (horror) is a near-black gem.
  - Reduced motion: still, already as gems, Catan in the archway. `?nowebgl=1`: the CSS picture, no games.
  - Still TODO: the storyboard's "fly down from the map" is only suggested (they fall from above the
    section; the map itself doesn't send them). Catan's hand-off to section 5's box.

## Section 4 graphs, built 2026-11-29 (reworked the same day after the user's feedback)
- `src/lib/charts/GatewayCharts.svelte` (one SVG bar chart, `stage` 0 | 1), mounted in Gateway's chart area on
  a torn paper panel. Data: `static/data/gateway-graphs.json` (from `_analysis/reddit/build_gateway_graphs.py`);
  no numbers in the code. JSON now also has `bayes_avg_rating` on every listed game, `bgg_top` (BGG top 10 by
  Bayesian average among 21,866 non-duplicate games, with `rec_rank` where the game is in the Reddit CSV) and
  `highlight` (Catan, Ticket to Ride, Pandemic, Carcassonne, Codenames, Azul, by `rec_rank`).
- Scroll: step 1 shows graph 1, step 2 switches to graph 2; scrolling back up reverses it.
- **Graph 1** (most recommended): ranked bars of `rec_comments`, only the top 6 blue and bold, the rest grey;
  values on the blue bars only; ticks along the top. All 25 rows on a desktop; the top 17 on a 360×740 phone.
  Hover or tap a row: comments, share of all recommendation comments, rank.
- **Graph 2** (overall ranking): the same chart re-sorted by BGG rank. Rows 1–10 = the BGG top 10, then the 6
  highlighted games at their real ranks (Azul 58, Codenames 103, Pandemic 107, Carcassonne 190, Ticket to Ride
  191, Catan 432) with "…" rows wherever ranks are skipped. Bar = BGG rating (Bayesian average), axis from 0
  (honest; the bars are near-equal, the rank numbers carry the drop). Values on the blue bars and on #1.
  Hover or tap: rating, BGG rank of 21,866, recommendation rank.
- **Neighbours in graph 2** (user's feedback 2026-11-29: "the bar chart rearranging into the bgg rating should
  have a game on either side of the highlighted ones because it's awkward right now"): each highlighted game
  sits between the game ranked just above and just below it, grey, with rank numbers. JSON `bgg_context`
  (from the generator: bgg_id, name, bgg_rank, bayes_avg_rating, rec_rank when in the Reddit CSV). Runs:
  57–59 (Azul); 102–108 (Codenames and Pandemic merged; 105 Inis filled in because one game costs the same
  row as a "…"); 189–192 (Carcassonne and Ticket to Ride); 430, 430, 432, 433 (two games tie at 430 above
  Catan, so there is no 431; both shown, and no "…" between 430 and 432). Neighbours rise from below with
  the top-10 flood ("in" rows; stagger capped so the flood still ends ~1.8 s); Dominion (#12 recommended)
  slides down from graph 1 to 106 instead. Fit rule in the code, in order: top 5 instead of 10 (phone only,
  subtitle adds ". Top 5 shown"), rows down to 10 px on a phone / 11 px on desktop, then drop the neighbours
  around the lowest highlights (Catan first). At 360×740 (plot 274 px) it lands on top 5 + 10 px rows, 11 px
  labels, "…" rows at half a row; nothing dropped. At 1280×800: top 10, all neighbours, ~15 px rows.
  Phone graph-1 labels went from 11.5 to 11 px (shared font size).
- **Transition** (one GSAP timeline, 1.6 s, played forward / reversed): grey rows not in graph 2 slide down out
  of the panel and fade (bottom first); the 6 blue rows sink (power3.inOut, staggered); Gloomhaven (#8 → #1) and
  Terraforming Mars (#13 → #4) slide up; the other 8 BGG top-10 games rise from below the panel, #1 first,
  past the sinking blue rows; widths morph from comments to rating; axis, rank numbers and values cross-fade;
  "…" rows fade in last. Rows are clipped to the plot. Reduced motion: instant swap. Titles cross-fade.
- A11y: the SVG is `role="img"` named by the visible title and described by a screen-reader table for the
  graph on show (graph 1: rank, game, comments; graph 2: BGG rank, game, rating, recommendation rank).
- Checked at 1280×800 and 360×740 (touch): graph 1, three mid-transition frames, graph 2, reverse on scroll
  up, reduced motion (instant both ways); no sideways scroll, no console errors. Long BGG names are cut with
  "…" (full name in the tooltip), e.g. "Through the Ages: A New Story of Civiliz…".

## Design pass (2026-11-29)
One look-and-fix pass over the whole page (taste skill + dataviz), styles only; no text, data or behaviour changed.
- Tokens (`src/app.css`): `--focus` (#1c4f9c, one focus colour for every control), `--section-gap`
  (clamp 4–8 rem, the gap between story sections), `--tear-edge` (a long irregular ripped edge).
- Section joins: the paper now tears open onto the meadow at the top and bottom of section 4
  (`Gateway.svelte` `::before`/`::after`), instead of straight cuts from paper to sky and grass to paper.
- Frame: section 3b's steps and graphic sit in a centred 76 rem frame with 16–48 px side margins (they were
  pressed to the left screen edge on desktop) (`StickyScrolly.svelte`).
- Rhythm: section 3b, section 5 and Methods start after half / one `--section-gap`; the TODO sections 6–9 no
  longer stand in 60%-of-the-screen bands (dead space between boxes); the map no longer reserves a full
  screen (empty band under the key on a phone).
- Type: the title's subtitle is wider and balanced (no orphan "like"); "Methods" is set in the display face
  like the other section headings; the map legend and key are 14 px in the UI face (were 13 px serif).
- TODO boxes: flat pink tint instead of diagonal stripes, slightly roomier, text width capped; still dashed
  magenta with the TODO badge.
- Controls: the map's zoom buttons are round ink-outline buttons like the opening's controls; every focus
  ring is 3 px `--focus`.
- Bubble pop-up: uses the page tokens (card, ink, muted ink, focus); no 1 px border; the theme label is in
  sentence case (was tiny letter-spaced capitals).
- Left alone on purpose: section 4 charts (they already pass the dataviz checks: one highlight colour,
  legend, recessive grid, selective labels, table for screen readers); the Catan options' style; fonts
  (system fonts, nothing to download).

## Bubble map: box images and decorations (2026-11-29)
User's request: "use the skills we've downloaded to come up with interesting bubble decorations. I also want to
see images of the actual game box in each bubble." Decided: BGG box thumbnails, in the repo (risk accepted).
- **Box images: 200 of 200**, `static/images/boxes/<bgg_id>.webp`, 160 px long side, WebP q78, no metadata,
  1,240 KB total. Source URLs: the `ImagePath` column of the threnjen BGG dataset (`games.csv`, raw Kaggle CSVs
  under `Data/boardgames_threnjen/...`), downloaded from cf.geekdo-images.com at 1 request per 2 s into a temp
  folder outside the repo, then `scripts/process_box_images.py <downloads_dir>`. (The BGG XML API now needs a
  token, 401; game pages show a Cloudflare human check, which was not bypassed.) Originals are not in git.
- `build_bubble_data.py` adds `box`, `box_w`, `box_h` to `bubble-games.json` and writes
  `static/data/box-credits.json` (bgg_id, name, bgg_url, publisher) for Methods. **publisher is filled for only
  7 games:** the dataset lists every licensed edition's publisher, unordered, so the box's own publisher can't
  be told. Methods should credit "BoardGameGeek and the games' publishers" in general, or someone fills the
  publishers by hand. Optional env `THRENJEN_RAW` (folder of the raw CSVs).
- `src/lib/charts/BubbleBox.svelte`: the bubble face. Look `sticker` (used): the whole box, uncropped, on a
  paper border, tilted -6 to +6 degrees by id, inside 0.86 of the radius so the theme colour shows round it.
  Look `coin` (kept as an option): the box cropped to a circle inside a theme-colour ring. A bubble shows its
  box once its on-screen radius is 7 px or more (`MIN_BOX_R` in Landscape): all 200 on desktop, 120 at 1x on a
  360 px phone, all 200 after zooming in; images load as they appear.
- `src/lib/charts/BubbleDecor.svelte`: one mark per theme, on each theme's anchor and its most-rated game
  (16 bubbles): nature leaf sprig, sci-fi planet ring and stars, art paint splat, party confetti, economic
  coin stack, history laurel, war pennant, horror ink drips, fantasy crown. Drawn over the bubbles with a paper
  halo, not in the collision layout, `aria-hidden`; idle motion (sway, twinkle, flutter, a falling drop, a coin
  flip) only without reduced motion, paused when the map is off screen. They also give a non-colour cue for
  the theme. `BubbleDefs.svelte`: the shared circle clip.
- Pop-up (`GamePopup.svelte`): games without a gameplay photo (108) now show their box instead.
- Preview: `/dev/bubble-decor` (all 9 themes, both looks, threshold and zoom sliders; `?look=sticker`).
- Checked at 1280x800 and 360x740 (touch): hover and tap pop-ups, zoom buttons (images fill in on zoom),
  reduced motion (nothing moves), no sideways scroll, clean console, about 45 fps at 1280 with everything moving
  on a busy machine. Pinch not tested (DevTools can't send multi-touch).

## Bubble map: full width, free bubbles (2026-11-29)
User's feedback: "the bubble map decor and box art looks fine but it is confined within an awkward invisible
rectangle. let the bubbles be free and fill up the width of the screen depending on the screen width. the zoom
in is also awkward because it only zooms into the invisible rectangle"
- **Full width:** `Landscape.svelte` no longer sits in the 1100 px column; the stage (SVG) runs edge to edge.
  Legend and key keep a centred column with the 16 px gutter. Stage height (`sizeFor`): phone (< 560 px)
  1.45x the width (taller than wide, at most 85% of the screen height); 560-999 px 0.78x; 1000 px and up
  0.5x the width, at most 80% of the screen height (1280x800: 1265x633; 1920x1080: 1905x864).
- **Layout** (`landscape-layout.js`): the theme ring spreads to 40% of the width on wide screens (30% on
  phones), with small fixed nudges per theme so the clusters don't sit on a perfect ellipse; bubble sizes
  scale with the stage area (fill 0.56, phones 0.7); a soft wall force keeps bubbles near the stage; after
  settling, the cloud and its anchors are centred on the stage. Rebuilt on width changes (debounced 200 ms).
- **No box edge:** the SVG is masked: it fades out over the top and bottom ~6% (deeper, ~12%, while zoomed,
  so bubbles melt away before the legend and heading) and over the outer ~3% at the sides. Bubbles may poke
  off the screen sides a few px; that is on purpose.
- **Zoom:** over the whole stage. Buttons (+, -, Reset) top right; the wheel zooms at the pointer with ctrl
  (or a trackpad pinch) at normal size, and plain wheel once zoomed in (zooming out to 1x hands the wheel back
  to the page); pinch on touch; drag pans once zoomed. Panning is bounded to the bubbles' extent plus 24 px.
  One finger still scrolls the page until zoomed (`touch-action: pan-y`).
- **For the wheel pager (`src/lib/pager.js`):** while the reader is zoomed in, the map's root
  `<section class="landscape">` has a `data-zoomed` attribute (and the class `zoomed`); it is absent at
  normal size. The pager should skip wheel events when `e.target.closest('[data-zoomed]')`, and should also
  ignore `ctrlKey` wheel events over the map (`.landscape svg`), since those zoom it at normal size.
- **Box look by width (the user's decision):** the "sticker" look (whole box, tilted, paper edge) at 700 px
  and wider; the "coin" look (box cropped to a circle inside a theme ring) below 700 px; switches on resize.
  The 7 px threshold stays. The 9 decoration designs are approved by the user.
- The hint under the map says "Tap a bubble for details. Pinch to zoom." on any device without hover
  (tablets too), not only below 560 px.
- Checked at 360x740 (touch), 768x1024 (touch), 1280x800 and 1920x1080: full width, no rectangle, zoom by
  buttons and wheel, tap and hover pop-ups, heading readable while zoomed, reduced motion (bubbles still),
  `scrollWidth` = viewport width, clean console, look switches on resize. Pinch not tested (no multi-touch in
  DevTools).

## Click to continue (Next button), built 2026-11-29
- The user asked: "I want to be able to have a click to go to the next page, instead of manually scrolling".
- `src/lib/components/NextButton.svelte` (mounted once in `+page.svelte`): a round ink-outline button with a
  down arrow, fixed bottom-centre on phones and bottom-right from 720 px. A click really scrolls (GSAP
  `ScrollToPlugin`, 0.7–1.2 s, power2.inOut) to the next stop, so the hand-offs, the section 4 scrub and
  the scroll steps all play on the way. Scrolling by hand stops the glide. Reduced motion: an instant jump.
  It moves up above the opening's controls when they are under it; next to the section 4 chart panel it
  goes to the bottom-left corner on wide screens and just above the panel on phones. It hides at the end of
  the page. No global keys (the opening owns Enter/Space/arrows); the button itself is a normal tab stop.
- Stops (`src/lib/stops.js`, recomputed on resize and before each click): title (where the line → title
  morph ends) → map-heading (where "catan" lands; merged with the next stop when they are closer than a
  fifth of a screen, which is the case at 360 px and 1280 px) → map (heading at the top) → the three 3b cards
  (centred) → section 4 top (arch facing) → its two cards (centred) → graph 1 and graph 2 (just past the
  step line) → section 5 paragraph → the Catan question screen → sections 6, 7, 8, 9 → Methods (end).
  New sections can add stops with a `data-stop` (top) or `data-stop="center"` attribute.
- Checked at 360×740 (touch) and 1280×800, with and without reduced motion: every click lands on the
  intended stop; the title morph and the "catan" fall play during the glide; graphs 1 and 2 show at their
  stops; no sideways scroll; no console errors.
- Possible later: a "continue" option next to Replay at the opening's last beat (needs a change in
  `Opening.svelte`, which other agents were editing). On a phone, the button sits just above the opening's
  own Back / Auto-play / Next bar, so readers may confuse the two "next"s; the user may want it hidden until
  the opening is finished. **Done 2026-11-30:** hidden while the unfinished opening is on screen.

## Opening → title join, take 2 (2026-11-30)
User: "The opening does not seamlessly join into the title." What still read as two things: once the
reader scrolled, the title h1 stayed pinned at the top while the meeple picture slid up under it and was
cut off by a hard horizontal mask (it looked like a title card pasted over a scrolling picture); the h1
re-wrapped ("play catan again" → "play Catan / again... pt 1", so "again" jumped down a line); the picture
then vanished and the title stop was the title with an empty lower half; the Next button sat over the
opening's own controls.
- Now one pinned scene (`handoff.js`): from the opening's top to the title's top, the whole title and the
  opening's picture are held still on screen. The last line cross-fades into the h1 in place (both near full
  ink throughout, so only "catan" → "Catan" and "... pt 1" visibly change); the words after "catan" slide by
  the width difference so they don't double; the h1 may break before "..." while joined (`<wbr>`, words
  unchanged) so it wraps like the line; the Back / Auto-play / Replay bar fades in the first quarter; the
  subtitle and byline rise into place under the h1; the picture eases down and slightly smaller to sit under
  the byline and **stays as the title's picture** (fills the old empty lower half). At the end of the range
  everything scrolls on together. The title header lets clicks through while it lies over the opening.
- `Opening.svelte`: `overflow-x: clip` (was `hidden`, so the picture can move below its box); the words of
  the final line are wrapped in `.part` spans. `Title.svelte`: "again" in a `.after` span, `<wbr>` when joined.
- Unchanged cases: reduced motion keeps the plain layout (the opening, then the title as its own centred
  screen; paging jumps between them); Replay / Back return to it; a reload starts the opening again, so the
  title is in the plain layout until the story is finished.
- Checked at 1280×800 and 360×740: start, mid-fade, end frames; paging and fast scroll; Replay; no sideways
  scroll; clean console. Not the user's: the whole choreography (pinned scene, timings, the picture kept
  under the title at a smaller size, the fades and rises).

## Paged scrolling (built 2026-11-30)
User: "I would like if even when scrolling with a scroll wheel, after a certain amount of scrolling we
basically click through to the next page instead of manually scrolling as we do right now."
- `src/lib/pager.svelte.js`, attached once in `+page.svelte`. Wheel / trackpad, one-finger vertical swipe,
  and ArrowDown/Up, PageDown/Up, Space / Shift+Space move to the next / previous stop of `stops.js` (now
  also a `top` stop at 0) with GSAP ScrollTo (0.7–1.1 s, power2.inOut), so hand-offs, the section 4 scrub
  and Scrollama steps play on the way. The Next button uses the same code.
- One gesture, one stop: a gesture must travel 45 px; then it, anything during the move, and the rest of
  the same gesture (input until 220 ms of quiet, e.g. trackpad inertia) are swallowed; plus 120 ms after
  the move's first rendered frame. A step longer than 1.25 screens is paged in 0.85-screen chunks (the tall
  map, the 3b and section 5 gaps), so no text is skipped.
- Left native: ctrl+wheel and two-finger touches (zoom / pinch); the zoomed map (`[data-zoomed]`); any
  element that can scroll that way, or `[data-native-scroll]`; sideways gestures (the phone shelf pan,
  `[data-pan-x]`); keys when a control, link or field has focus (the opening keeps Enter, Space, ←/→);
  Methods to the end of the page (free-scroll zone, `freeScrollStart()` in `stops.js`). Taps are never
  touched (only `touchmove` is cancelled).
- Reduced motion: still paged, with instant jumps (same as the Next button), so the "one gesture, one
  part" model holds and nothing animates.
- Checked: wheel (mouse notches and trackpad-like gestures with inertia tails) down and up the whole page
  at 1280×800, swipes down at 360×740 (touch), reduced motion; every move lands on a stop or chunk; zoomed
  map gets the wheel (no paging), plain wheel over the map pages; ctrl+wheel zooms; keys page; horizontal
  swipe on the phone shelf doesn't page; Replay works; console clean. Not tested on real hardware:
  trackpad inertia timing, iOS Safari swipes, real pinch.
- Not the user's: the thresholds and timings, the chunking of long steps, paging with keys, the free-scroll
  zone at Methods, instant jumps under reduced motion.

## Final design pass (2026-11-30)
Vercel Web Interface Guidelines (the audit's top 1–17 plus the safe rest), the user's three decisions on
the audit's conflicts, and a taste-skill look-and-fix pass. Data, numbers, the user's words, the approved
designs and the TODO boxes are unchanged.
- **Head and globals (`app.html`, `app.css`):** `color-scheme: light` (CSS and meta) and
  `<meta name="theme-color" content="#f5efe4">`; `scroll-padding-bottom` (5rem + safe area) so focused or
  scrolled-to content clears the Next button; `touch-action: manipulation` and a transparent tap highlight on
  buttons, links, labels; `text-wrap: balance` on h1–h3; the global focus ring no longer changes the
  element's border radius; reduced motion also cuts stray CSS animations (duration and iteration count);
  `.skip-link` and `.tnum` utilities.
- **Skip links and landmarks (`+page.svelte`):** "Skip to main content" (`<main id="main">`) and "Skip the
  opening" (to the title, `header#title`), shown only when focused.
- **Headings:** sr-only h2s for sections 3b, 4 and 5; the TODO sections 6–9 render their TODO title line as
  an h2 (`Todo` `heading` prop; looks the same). The outline is now h1, then an h2 per section, then h3s.
- **Opening:** tab order follows the shelf as it looks (top tier to bottom, left to right, a stack top to
  bottom; was alphabetical); the shelf focus ring is white inside the focus blue (shows on the dark shelf);
  the ‹ › glyphs are `aria-hidden`; the spooky "catan?" line has its text in an sr-only span instead of
  `aria-label` on a `<p>`; hover and press states on Back / Next / Replay.
- **Bubble map:** one tab stop (roving tabindex); arrow keys move to the nearest bubble in that direction,
  Home / End to the first / last; Enter / Space / Escape as before. The keyboard focus ring is drawn on top:
  a white halo under a 3 px focus-blue ring, at least 8 px across on screen (tiny and dark bubbles too).
  An error line if the data fails to load. Zoom buttons: hover only on hover devices, press scale, safe-area
  right inset. Pop-up: never taller than the map (scrolls inside, `overscroll-behavior: contain`, docked
  too), non-breaking spaces in "3–4 players" / "120 min", tabular figures, long names wrap, hover and press
  states on × and the link, `tabindex="-1"` on the dialog (the build warning is gone), `translate="no"` on
  the game name.
- **Next button:** also moves up out of the way of the map key, an open map pop-up and the Catan stats'
  source line (re-checks after clicks, keys and hovers, and repeats until clear); safe-area insets at
  720 px and up; hover only on hover devices; press scale.
- **Paging is interruptible (user's decision 2):** a new gesture during a glide (wheel input after a quiet
  gap or in the other direction, a new swipe, a key press, a Next click) redirects it: the same direction
  goes on to the stop after the one it was heading for; the other direction turns back to the previous stop
  from the current position. The rest of the gesture that started a move is still swallowed (one gesture,
  one stop). `pager.svelte.js`.
- **Bursts, not loops (user's decision 1):** the title's "Catan" shakes in 1.6 s bursts every 7 s while the
  title is at least 40% on screen, at most 4 bursts per visit, then rests (the glitch tear once per burst).
  The section 5 box spins only on screen, and after 14 s eases into the 3/4 view and rests; coming back on
  screen starts it again. Reduced motion: still, as before.
- **Punctuation (user's decision 3, glyphs only):** "…" for "...", curly ’ and “ ” in the user's displayed
  text: title, the opening's lines (`TEXT`) and shelf descriptions, Overchoice, Gateway, Catan. No word,
  casing or spelling changed. The joined h1 opts out of `text-wrap: balance`, so the opening-to-title
  hand-off still wraps word for word (checked: same line breaks and x positions at 1280).
- **Section 4:** the graph-2 phone subtitle is two lines; "Top 5 shown" is a small note under the chart
  (kept, hidden, on graph 1, so switching graphs doesn't resize the plot); an error line if the data fails;
  the chart panel is capped at 68 rem and centred (at 1920 the bars ran far from their labels); Pandemic's
  gem is a lighter smoky charcoal (`#4a4250`) instead of near-black; safe-area insets on the cards and the
  chart area.
- **Section 5:** the options move with `translate` in arena container units (was `left` / `top`), the
  thread unrolls with `scaleY` (was `height`), the stats pins move with `translateX` in track container
  units (was `left`); tabular figures over the stats panel; an error line if the stats fail to load; hover
  only on hover devices; focus ring in `--focus`.
- **Other:** inactive desktop step cards (3b) at 0.7 opacity (was 0.5); the footnote "*" has a bigger tap
  area, an `aria-label` and a hover underline; `width` / `height` on the shelf photos; the Catan box
  fallback photo loads lazily.
- **Taste critique (1280 x 800, 360 x 740, 1920 x 1080).** Before: (1) the Next button sat on the map key,
  an open pop-up's link and the stats on phones; (2) the section 4 chart stretched 1300 px wide at 1920;
  (3) the graph-2 phone subtitle took three lines; (4) Pandemic's gem read as an empty socket; (5) the title's
  "Catan" never stopped moving. After: all five fixed (the button still covers body text at the bottom
  centre on phones, see below). Left as is (deliberate, or not Claude's to change): the scrapbook paper,
  tilts and shadows; the TODO boxes; the section joins (paper tears into and out of the meadow; no dead bands
  at the stops once the opening has finished); the type mix (display face for the title and map heading,
  serif for chart and stats titles).
- Checked at 360 x 740 (touch), 1280 x 800 and 1920 x 1080, with and without reduced motion, and keyboard
  only: opening (Tab order, focus ring, auto-play to the end, the join), map (arrow keys, focus ring, tap
  pop-up, Next button clear of it), section 4 (graph 1, graph 2, the note, gems), section 5 (stats pins,
  pick, Change), paging (wheel down then reverse mid-glide returns to the previous stop; two gestures go two
  stops), failed data loads (error lines), no sideways scroll, clean console. `npm run build` compiles
  (built output discarded afterwards).
- **Still open (remaining audit findings):** the opening's pick count ("n/4") is not announced to screen
  readers; section 4 row tooltips are pointer-only (the screen-reader table covers the data); the bubble
  decorations and the section 4 floating ring still loop while on screen (paused off screen and under
  reduced motion); the phone shelf pan and the zoomed-map pan are gesture-only (Tab still reaches every
  shelf game); `role="switch"` on the Auto-play checkbox; the map pop-up is `role="dialog"` without focus
  management on pointer open; no `translate="no"` on chart names and bubble labels; the Catan pick is not in
  the URL; NextButton reads layout on scroll frames (batched in rAF); the map pop-up descriptions (data,
  `bubble-games.json`) still use straight quotes; on a phone the Next button still covers whatever body
  text is at the bottom centre (it only moves for the listed parts). Vercel's Title Case rule is not
  applied (the user writes in lower case).

## Next steps, in order
1. ~~Check the combined page at 360 px and desktop~~ (done, see above; original checklist kept for re-checks).
   Run `npm run dev`, open the page in Chrome (DevTools device mode 360×740, touch on, and 1280×800), scroll
   through every section and check:
   - Opening: all six beats, picking 4 games, auto-play and click-through, Replay.
   - Title shake, then the bubble map: no horizontal scroll at 360 px; one finger scrolls the page past the
     map; pinch zooms; tap opens the pop-up; hover on desktop.
   - Scroll steps in 3b, 4 and 5 fire; nothing overlaps the sticky graphic; keyboard focus is visible.
   - Repeat with reduced motion on (DevTools Rendering → emulate `prefers-reduced-motion: reduce`).
   - Console has no errors. Fix what you find, commit on `integration`.
2. **Retry the 3 images** blocked by rate limits: Hero Realms, Thurn and Taxis, Mysterium (user approved).
   Same rules as the first pass: free licences only (PD, CC0, CC BY, CC BY-SA; Wikimedia Commons first; never
   BoardGameGeek or shop images). Download into a new empty temp folder, then run
   `scripts/process_game_images.py` (320 px JPEG, metadata stripped, credits written), rerun
   `scripts/build_bubble_data.py`, check the pop-ups.
3. ~~Wire the hand-offs between sections~~ (done 2026-11-29: `src/lib/handoff.js`, wired in `+page.svelte`;
   scroll-linked, nothing moves under reduced motion; checked at 360 px and desktop). Original notes:
   - Opening → Title: `Opening` fires `onfinish({chosen, text, rect, element})` with the final line
     " I don't want to play catan again" and its position. The storyboard says those words transition into the
     title.
   - Title → bubble map: only "catan" falls down from the title to make up "If not catan, then what?".
     `Landscape` takes `showHeading={false}` so the page can draw and animate that heading itself.
   - Chosen games from the opening are in `onchoose`; `#lib/story.svelte.js` holds shared reader choices.
4. **Built-site check (do later, before submitting).** The bubble map loads `static/data/*.json` and
   `static/images/games/*.jpg` with relative paths that were never tested under `/board-games/`.
   - `npm run build`, then serve the **repo root** (not `board-games/`) with any static server, e.g.
     `npx serve .` or `python -m http.server` from the repo root, and open `http://localhost:<port>/board-games/`.
   - Check: the page loads with no 404s in DevTools → Network (JSON, images, `app/` chunks); the bubble map
     shows data and images; the opening runs; nothing points at `/` instead of `/board-games/`.
   - Check at 360 px and desktop. Then discard `board-games/` changes unless this is the final build from `main`.
   - Before submitting: remove `noindex` and "work in progress" (`+page.svelte` head), and remove or hide the
     `/dev/*` preview routes.
5. ~~**Decoration on the bubbles**~~ (done 2026-11-29, see "Bubble map: box images and decorations").
   Original notes: **(do later, optional; the user said "we may even add").** Small theme marks
   around the bubbles: leaves around nature, stars around scifi, paint around art (others: ask the user).
   - Add them in `src/lib/charts/` (e.g. a `BubbleDecoration.svelte` or SVG `<symbol>`s), drawn by
     `Landscape.svelte`. Keep them outside the circle so the colour fill stays readable; decorate only bubbles
     above a size threshold or the anchors, so 200 bubbles don't turn into noise at 360 px.
   - They must not affect collision (or add their size to the collision radius), must stay still under reduced
     motion, and must be `aria-hidden`.
   - Mark them as Claude-made until the user approves the look.

## Decisions the user made (2026-11-29)
- Sherlock Holmes row 134 = **The Thames Murders, id 2511**. The repo CSV copy still says 204305;
  `build_bubble_data.py` uses 2511 and prints a warning. Fix the CSV row when convenient.
- History anchor = **Through the Ages: A New Story of Civilization**. Other anchors = first choices.
- Theme colour shades approved (listed in the storyboard, section 3, and in `src/app.css` / the Landscape code).
- Images: 92 of 200 (credits in `static/data/image-credits.json`; most need attribution in Methods).
- Bubble map: the 9 decoration designs are approved. Box look: "sticker" on desktop and wide screens,
  "coin" on mobile (switch by viewport width; Claude picked 700 px).
- Box images: BGG box thumbnails for all 200, in the repo (copyright and BGG-terms risk accepted). Methods must
  credit BoardGameGeek and the publishers (`static/data/box-credits.json`).

## Not the user's (added by Claude; the user may remove)
- Bubble map decorations: which bubbles get them (anchor and most-rated per theme), their shading colours and
  idle motions. (The 9 designs and the sticker/coin looks are now the user's decisions.) The 7 px threshold,
  the box shown in the pop-up when there is no photo.
- Bubble map full width: the stage heights per screen width, the ring spread and per-theme nudges, the fill
  amounts, the soft fade at the stage edges, the 700 px look switch point, plain-wheel zoom once zoomed.
- Bubble map: the colour legend and the key/hint line under the map.
- Opening: the hint "Choose 4 games · n/4", the button labels (Back, Next, Auto-play, Replay) and the
  screen-reader descriptions of each beat (`UI` and `SR` in `src/lib/components/opening/script.js`).
- Opening: the right-hand friend (who says the catan line) is green, the left one red.
- Title: the shake style (per-letter jitter plus a red/teal glitch, now in bursts while in view; see
  "Final design pass"); system fonts; provisional tokens.
- Overchoice: each text block is its own scroll step.
- Catan (section 5): the category icons (cog, hills under a sun, dial, hourglass; placeholders in
  `src/lib/catan/CategoryIcon.svelte`); the "Change" button label; the live-region sentences ("You picked
  …", "Pick cleared. Choose a category.") and the screen-reader description of the box (`UI` in
  `Catan.svelte`); the dashed thread under the pick; the pick turning Catan red; the options' slight tilts.
- Catan stats panel (`CatanStats.svelte`): which stats sit together and their order; all its wording (the
  title "Catan in numbers", the group headings "On Reddit r/boardgames, 2015 to Nov 2026" and "On
  BoardGameGeek, 2021 data", every tile label such as "most recommended game: … recommendation comments name
  it, …% of all …", "user ratings, the 3rd most rated game", "owners, the 2nd most owned game", "BGG rank of
  … games, in the top 2%", "BGG rating (Bayesian average) out of 10", "average user rating", "complexity
  (weight), from 1 light to 5 heavy", "players, best with 4", "on the box; players report 60–120 min",
  "year published", "10 mechanics", "Theme", the source line); adding owners' rank (2nd most owned) and the
  "top 2%" figure (both computed, not in the storyboard list); the encodings (share bar, rank strip, rating
  bars, weight dial, meeples, 0–3 h playtime scale, tags) and the Catan red marks; the fill-in animation.
- Catan box animation: slow spin (about 20 s a turn), gentle bob and wobble, drag to spin with a short
  coast; the still 3/4 angle under reduced motion; the lighting; the flat photo tilted −3° while loading.
- Catan box photos: crops trim the lid rim and the strip of the bottom tray beside the "top" and "right"
  photos; the top and bottom faces are turned so their lettering reads upright from the front.

- Hand-offs (`src/lib/handoff.js`): after the opening ends, scrolling fades the opening picture out while the
  title grows from the last line's spot; the line and title cross-fade. "Catan" then cross-fades into a red
  lowercase "catan" (heading typeface) and drops into "If not catan, then what?", landing a little below
  where it sat; the rest of that heading fades in. The page now draws that heading (`showHeading={false}`).

- Gateway (section 4): the whole landscape design (golden-hour sky, hills, meadow, the arch's look, the 3/4
  turn and pull-back, arch left/top at the end); the screen-reader line "A stone archway with eight empty gem
  slots stands in a grassy field under a golden sky."; the chart-area layout (right two-thirds on wide screens,
  lower 60% on phones, appears on the stats step) and the text cards on the right on wide screens; the CSS
  fallback picture.
- Gateway floating games: the whole floating design (falling in from above when the section is half on screen,
  the orbiting tilted ring, bobbing, sizes, the swirl into the sockets between progress 0.70 and 0.94, Catan
  growing 45% and settling in the archway, which game goes to which socket); the gem colours (theme colours,
  the party games' blue/purple/red rainbow stops); the sr-only line "Nine gateway games float around it as
  bubbles; Catan settles in the archway and the other eight become gems in its slots."
- Gateway graphs (`src/lib/charts/GatewayCharts.svelte`): every visible word is Claude's. Titles "Most
  recommended games on r/boardgames" and "Overall ranking on BoardGameGeek"; subtitles "Recommendation
  comments naming each game" and "Bar: BGG rating (Bayesian average, out of 10). Number: rank among 21,866
  games"; legend "Top 6 most recommended", "Other game"; source line "Sources: Reddit r/boardgames, 2015 to
  Nov 2026; BoardGameGeek ratings, 2021."; tooltip lines ("… comments", "…% of all …", "#… most recommended",
  "BGG rating …", "BGG rank … of …"); the screen-reader table captions and headers. Also Claude's choices:
  blue for the top 6, bar = Bayesian average with the axis from 0, the "…" rows, values on the blue bars and
  BGG #1 only, the transition's timing and order. Neighbour rows (2026-11-29): the phone note ". Top 5
  shown" after the graph-2 subtitle; the caption ending "with the games ranked just above and below them";
  showing both games tied at 430 above Catan; filling rank 105 (Inis) so Codenames–Pandemic is one run;
  on a phone, top 5 + 10 px rows instead of dropping Catan's neighbours.

- Design pass (2026-11-29): the torn paper edges above and below the meadow; the section spacing
  (`--section-gap`); the flat TODO tint; "Methods" in the display face; round zoom buttons; the pop-up's
  theme label in sentence case; the UI face for the map legend and key.

- Next button (`NextButton.svelte`): the button itself (the user asked for "a click to go to the next
  page"), its look and placement, the label "Next part" (aria-label and tooltip), the choice of stops,
  the glide speed and easing, and the moves out of the way of the opening's controls and the chart panel.

- Final design pass (2026-11-30): the skip-link texts "Skip to main content" and "Skip the opening"; the
  sr-only section headings "Overchoice" (3b), "Gateway games" (4) and "Catan" (5); the map's arrow-key hint
  in its screen-reader label ("Use the arrow keys to move between bubbles."); the footnote label "Footnote:
  highly reputable"; the error lines "The bubble map could not load. Reload the page to try again.", "The
  chart data could not load. Reload the page to try again." and "The Catan stats could not load. Reload the
  page to try again."; the note "Top 5 shown" moved under the chart; the arrow-key nearest-bubble rule; the
  white-halo focus rings; the shake burst timing (1.6 s every 7 s, 4 bursts) and the 14 s box spin before it
  settles; the redirect rule for interrupted glides; Pandemic's gem colour `#4a4250`; the 68 rem chart cap;
  the Next button's extra obstacles; hover and press states (paper-deep fill, small scale on press).

## Waiting on the user
- Opening: the shelf games' descriptions (`DESCRIPTIONS` in `opening/script.js`); auto-play default (now
  off); "Carcassone" spelling (shown as written); "catan" vs "Catan" casing; Giza's real box size (estimated);
  whether the No Thanks! and Race for the Galaxy lid photos are the right way up.
- Storyboard interview from section 5 on (questions saved at the end of `_vision/storyboard.md`), the Reddit
  data for X and Y, which stats in 3b and 4, the recommendation mapping, conclusion, Methods and AI-use note.
- Real art (photos and drawings) to replace the placeholder art: every art component in `src/lib/art/` takes
  a `src` image URL; transparent PNG or WebP works best.

## Flowchart (dev draft, all 9 gateway games, 2026-11-30)
Draft at `/dev/flowchart` (`?game=<key>&first=<category>`), code in `src/lib/flowchart/`, data and outcome
tables in `../../_analysis/flowchart/` (README has the scoring, per-gateway summaries and open questions).
User's decisions applied: setting step cut, gateway games and spin-offs excluded, plain Ticket to Ride (9209),
Pit and Istanbul acceptable, result shows the box image and a BGG link. Entry point for wiring into the story:
`start(gameKey, firstCategory)` in `flow.js`. Not wired into section 6 yet.
- Not the user's: all flowchart UI wording (category labels, "Starting from", "<name> on BoardGameGeek",
  "not tagged X, but close: Y"), listed in `_analysis/flowchart/README.md`.
