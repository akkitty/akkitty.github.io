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
  stats step shows the **chart area** with the stats `<Todo>` (graph 1: most recommended games, Reddit
  `rec_comments`, 9 gateway games highlighted; graph 2: the 9 gateway games spin down to their BGG rank,
  Azul 58 … Sushi Go! 484). StickyScrolly is no longer used here (it can't do a full-bleed background);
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
- Still TODO: the two graphs; games flying in from the map; Catan enlarging; the other 8 turning into gems.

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
5. **Decoration on the bubbles (do later, optional; the user said "we may even add").** Small theme marks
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

## Not the user's (added by Claude; the user may remove)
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

## Waiting on the user
- Opening: the shelf games' descriptions (`DESCRIPTIONS` in `opening/script.js`); auto-play default (now
  off); "Carcassone" spelling (shown as written); "catan" vs "Catan" casing; shelf tap size (flat boxes are
  35 px at 360 px).
- Storyboard interview from section 5 on (questions saved at the end of `_vision/storyboard.md`), the Reddit
  data for X and Y, which stats in 3b and 4, the recommendation mapping, conclusion, Methods and AI-use note.
- Real art (photos and drawings) to replace the placeholder art: every art component in `src/lib/art/` takes
  a `src` image URL; transparent PNG or WebP works best.
