# Build brief (shared by the section agents, 2026-11-30)

Read `CLAUDE.md` in this folder first. This file is the user's sketch and the rules for the build.

## The user's sketch, transcribed (the brief)
Key: [text] = copy · [data] = red · [anim] = blue (animation) · [yellow]/[green] = annotations.
Layout: the graphic sits in the left column and the text boxes in the right column.

### Section 1: Intro (field: paper)
Left (graphic):
- Title: "I don't want to play Catan again." (underlined; "Catan" in red).
- [anim] A cluster of blue circles ("bubbles") in many sizes, top left. [yellow] arrow pointing up at
  the bubbles: "how many bubbles?"
- Next to the cluster, a black rectangle with a few small circles around it; a small circled "6" by its
  corner. Two more black rectangles stacked below it. (Read as: game boxes on the user's shelf; the "6"
  looks like a die.)
- [yellow] a star with "visual for reddit scraping". [anim] "shift side". A black rectangle below that.
Right (text boxes), in order:
1. "There are thousands of board games out there, and yet my friends love to beg to play Catan."
2. (blue dashed bracket down this box's left edge) "My shelf holds x games" [anim: games highlighted]
   "but we've only ever played a fraction of them."
3. [anim: highlight a few more] "Ungrateful friends. I even buy games with mechanics they'll enjoy!"
4. "So why do people default to the same old games? Do they even statistically do that? It's 2026. So I
   guess let's ask reddit to find out."
5. "I scraped Reddit for .... to find out who the heck is still recommending Catan to beginners with
   gems like .... easily accessible now."

### Section 2: Reddit findings (field: blue, "Blue background")
Left (graphic): three small boxes numbered 1, 2, 3 stacked vertically; a red box "Reddit findings".
Right: "here's what I found". [anim] "1, 2, 3. 1 starts there. 2 and 3 slide up as scroll".
1. "I scraped r/boardgames for recommendation threads over the past 10 years, saving every comment. I
   then took a list of the top 2000 games (from BGG) and counted the mentions of each one."
   [data] Graph: y axis no. of games, x axis mentions. Sketch: the curve is flat, then rises in an
   S-curve to a plateau; a dotted line runs along the top.
2. "I found that the top 2.8% of games make up 50% of all mentions." (user chose 2.8%, the data)
   [data] "zoom into top of graph to resolve into the bar chart :D". Horizontal bar chart, rows game 1..5,
   bars getting shorter; "mentions" at the end of the top bar; "ranking" under the axis.
3. "However, when compared to the games overall ranking..."
   [anim] "ranking graph narrows (mostly just the bars) and another graph appears". Two charts side by
   side: left "Reddit mention" bars for game 1 to 4; right "BGG overall ranking", a vertical axis 1, 3,
   ⋮ with rows of star markers. [anim] down arrow "zoom out". "and then": the same pair again; [yellow]
   lines run from each bar down to a much lower position on the BGG ranking axis. [anim] "yellow lines
   drawn to show how low the top ranked games are overall".
4. "This is explained by an idea called 'gateway games'"

### Section 3: Gateway games (field: meadow)
Left: [anim] "bubbles fly in from above": two rows of blue circles (about 6 on top, 5 below). A black
rectangle with a [green] snake drawn on it, "snake" (snakes and ladders). Bottom left: a black arch (the
gateway) on rolling hills.
Right: [anim] "gateway graphic".
- "gateway games are those that make people realise there's more to this hobby than snakes and ladders
  and monopoly. They have an <u>appealing theme</u> and <u>approachable mechanics</u> and are hence very
  popular, but rarely the best in the genre."
- "Do you have a favorite?" [anim] "choose a game, the rest turn into gems."

### Section 4: Chosen game (field: dark)
Left: [anim] "chosen game": a single blue circle, black hills below it. Right: "yet to do".

## The user's requests for this build
"Using the taste skill, emil skill, vercel web design skill, and lenis, gsap, vanta, and react bits to
recreate this... Reuse the bubble map and the gateway graphic."
- The bubble map = the board-games site's 200-game bubble map (box art in every bubble). Latest version
  is the "lab" (`src/reuse/bubbles/`, user liked "magnetic" feel and "band" layout; no zoom). Use it for
  the intro's bubble cluster ("thousands of board games").
- The gateway graphic = the three.js stone arch in a meadow (`src/reuse/gateway/`, plain JS + GSAP).
  Bubbles of the gateway games fall in from above; the chosen game settles in the arch; the rest become
  gems in the arch's sockets.

## Rules
- The user's words come only from `src/copy.js`. Never change wording. `todo` gaps stay visible.
- Don't invent data. Numbers come from `public/data/*.json`. Say in your report anything you assumed.
- This repo is public: no personal details or local user names in files.
- Mobile first: check 360 × 740 and 390 × 844 as well as 1440 × 900. No sideways page scroll.
- `prefers-reduced-motion`: keep content, drop travel (fades or nothing).
- Taste house rules (no gradients, no shadows at rest, no eyebrow labels, no monospace, no thin hairline
  dividers, headings two lines max). The user's sketch overrides the taste skill where they differ (e.g.
  the underlined title with red "Catan" stays).
- Emil: strong ease-out (`--ease-out`), 150–300 ms for UI feedback, motion has a reason, interruptible,
  no uniform staggers. Vercel guidelines: real buttons, visible focus, aria labels, keyboard support,
  tabular numbers in charts, curly quotes.
- React Bits: copy what you use into `src/bits/<Name>.jsx` (+ css), adapted to the tokens. Credit line
  in the file header ("from React Bits by David Haz, MIT + Commons Clause").
- Work only in your own files (listed in your prompt). Shared files (`Chapter.jsx`, `tokens.css`,
  `global.css`, `copy.js`, `App.jsx`, `smooth.js`, `story.jsx`) belong to the main session: if you need a
  change there, say so in your report, or (for a small additive token) add it to your own CSS instead.
- One dev server is already running: http://localhost:5207/catan-again/ (do not start another, do not
  run `npm run build`, do not `npm install` without saying why in the report). Check your work in the
  browser with the Playwright MCP tools (screenshots at the widths above), reading the console.
- Do NOT commit. The main session reviews and commits.
- Report: what you built, files, what you checked (widths, reduced motion, console), what's Claude's
  choice vs the user's, open problems.
