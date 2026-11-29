# Build handoff: what's done, what's next

Last updated 2026-11-29. **Deadline: Monday 30 November 2026** (no time zone given, so submit early).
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

## Opening: auto-play and seamless join (2026-11-29, later)
- Auto-play: ticking it before 4 picks now auto-picks the rest (random, one at a time); the reading wait
  counts from when the step finished; Replay with auto-play on plays through. Under reduced motion it
  advances with cuts (no longer waits for Next).
- Seamless join: the opening has no panel of its own (page paper, title column), its art fades at the
  edges, controls are plain ink buttons, the last line is set exactly like the title h1 (catan in red) and
  sits where the title sits; Title has a `joined` layout and `handoff.js` dissolves the art under it.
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
- `Catan.svelte`: the user's paragraph (paper card), a `<Todo>` for the stats (user decides), then the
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
- Still TODO: Catan stats; final question wording (both the paragraph and the question line show for now);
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
- Still TODO: games flying in from the map; Catan enlarging; the other 8 turning into gems.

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
  the opening is finished.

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
- Box images: BGG box thumbnails for all 200, in the repo (copyright and BGG-terms risk accepted). Methods must
  credit BoardGameGeek and the publishers (`static/data/box-credits.json`).

## Not the user's (added by Claude; the user may remove)
- Bubble map decorations: every mark's design (leaf sprig, planet ring and stars, paint splat, confetti, coin
  stack, laurel, pennant, ink drips, crown), which bubbles get them (anchor and most-rated per theme), their
  shading colours and idle motions. Box images: the sticker look (paper border, tilt), the 7 px threshold, the
  box shown in the pop-up when there is no photo.
- Bubble map: the colour legend and the key/hint line under the map.
- Opening: the hint "Choose 4 games · n/4", the button labels (Back, Next, Auto-play, Replay) and the
  screen-reader descriptions of each beat (`UI` and `SR` in `src/lib/components/opening/script.js`).
- Opening: the right-hand friend (who says the catan line) is green, the left one red.
- Title: the shake style (per-letter jitter plus a red/teal glitch every 3 s); system fonts; provisional tokens.
- Overchoice: each text block is its own scroll step.
- Catan (section 5): the category icons (cog, hills under a sun, dial, hourglass; placeholders in
  `src/lib/catan/CategoryIcon.svelte`); the "Change" button label; the live-region sentences ("You picked
  …", "Pick cleared. Choose a category.") and the screen-reader description of the box (`UI` in
  `Catan.svelte`); the dashed thread under the pick; the pick turning Catan red; the options' slight tilts.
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
- Gateway graphs (`src/lib/charts/GatewayCharts.svelte`): every visible word is Claude's. Titles "Most
  recommended games on r/boardgames" and "Overall ranking on BoardGameGeek"; subtitles "Recommendation
  comments naming each game" and "Bar: BGG rating (Bayesian average, out of 10). Number: rank among 21,866
  games"; legend "Top 6 most recommended", "Other game"; source line "Sources: Reddit r/boardgames, 2015 to
  Nov 2026; BoardGameGeek ratings, 2021."; tooltip lines ("… comments", "…% of all …", "#… most recommended",
  "BGG rating …", "BGG rank … of …"); the screen-reader table captions and headers. Also Claude's choices:
  blue for the top 6, bar = Bayesian average with the axis from 0, the "…" rows, values on the blue bars and
  BGG #1 only, the transition's timing and order.

- Design pass (2026-11-29): the torn paper edges above and below the meadow; the section spacing
  (`--section-gap`); the flat TODO tint; "Methods" in the display face; round zoom buttons; the pop-up's
  theme label in sentence case; the UI face for the map legend and key.

- Next button (`NextButton.svelte`): the button itself (the user asked for "a click to go to the next
  page"), its look and placement, the label "Next part" (aria-label and tooltip), the choice of stops,
  the glide speed and easing, and the moves out of the way of the opening's controls and the chart panel.

## Waiting on the user
- Opening: the shelf games' descriptions (`DESCRIPTIONS` in `opening/script.js`); auto-play default (now
  off); "Carcassone" spelling (shown as written); "catan" vs "Catan" casing; Giza's real box size (estimated);
  whether the No Thanks! and Race for the Galaxy lid photos are the right way up.
- Storyboard interview from section 5 on (questions saved at the end of `_vision/storyboard.md`), the Reddit
  data for X and Y, which stats in 3b and 4, the recommendation mapping, conclusion, Methods and AI-use note.
- Real art (photos and drawings) to replace the placeholder art: every art component in `src/lib/art/` takes
  a `src` image URL; transparent PNG or WebP works best.
