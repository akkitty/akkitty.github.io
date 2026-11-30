# "I don't want to play Catan again" (new site, 2026-11-30)

React 19 + Vite. Served at https://akkitty.github.io/catan-again/ once built (`npm run build` writes
`../../catan-again`; build only from `main`, never commit the build on a feature branch).
Dev: `npm run dev` (port 5207, base `/catan-again/`, so open http://localhost:5207/catan-again/).

The user's sketch (transcribed) is the brief: four chapters, graphic in the left column, text boxes
in the right column. The user's words live in `src/copy.js` only. Use them as written.

## Libraries (the user asked for all of them)
- GSAP 3.15 + ScrollTrigger (`src/lib/smooth.js` registers it), Lenis (smooth scroll on GSAP's ticker;
  off under reduced motion), Three 0.187 (gateway scene), Vanta (needs old three: import it as
  `three-vanta`, an npm alias of three@0.134, and pass `THREE` to the effect), React Bits (copy the
  component source from ~/tools/vendor-ref/react-bits/src/content/... into `src/bits/`, keep its
  licence header note).
- Design rules: taste skill (direction "colour chapters": one flat full-bleed field per chapter, tokens
  in `src/styles/tokens.css`), Emil Kowalski's animation skills (~/tools/vendor-ref/emil-skills), Vercel
  Web Interface Guidelines (~/tools/vendor-ref/web-interface-guidelines).

## Files
- `src/components/Chapter.jsx`: the shared two-column chapter (sticky graphic, step boxes, active step
  and progress). `Rich.jsx` renders copy runs (`todo` gaps show pink).
- `src/sections/<Name>.jsx` (+ its own folder `src/sections/<name>/`): one per chapter, one owner each.
- `src/reuse/`: copied from the board-games site: `gateway/` (three.js arch scene, plain JS),
  `bubbles/` (bubble map layouts, the latest "lab" version), `landscape-layout.js`, and the Svelte
  originals for reference (not compiled).
- `public/data/`: data. `reddit-mentions.json` is built by `scripts/build_data.py` (run with the
  Pudding Cup .venv python): mentions per game (2,787 games, most first), the top 30 with BGG rank.
- Reddit counts: top-level comments naming a game, once per comment, 2015 to Nov 2026. 78 of 2,787
  games (2.8%) hold 50% of mentions.
- `public/data/collection.json`: the user's BGG collection (39 standalone games, ids and names only; the
  export's private fields are never copied). Built by `scripts/build_collection.py <collection.csv>`
  (the CSV stays in the user's Downloads, outside git). `played` is the user's requested approximation:
  random 50%, Catan always in (seed 2026), not real play data.
- The old board-games site stays live alongside this one (user, 2026-11-30).
- User decisions 2026-11-30: keep "top 2000 games" in the Reddit copy (the count actually covers 2,787
  reputable BGG games); keep "8 of those we've played" in the intro key (played = the requested random 50%).
