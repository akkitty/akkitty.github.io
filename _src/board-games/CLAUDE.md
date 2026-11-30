# Website

SvelteKit with adapter-static. Layout and library choices: `../../research/pudding-build-stack.md`.
Sketches and text: `../../_vision/`.

```
npm install
npm run dev        # local preview while editing
npm run build      # writes ../../board-games
```

- Components: `src/lib/components/`, one per story section. Charts: `src/lib/charts/`.
  Small JSON data files: `static/data/`.
- Add Scrollama, D3 or GSAP only when a section needs them. No Lenis.
- **Paged scrolling (the user's decision, 2026-11-30; replaces the old "no scroll hijacking" rule):** a wheel,
  trackpad or swipe gesture, or ArrowUp/Down, PageUp/Down, Space, moves one stop (`src/lib/stops.js`) with
  GSAP ScrollTo (`src/lib/pager.svelte.js`). New sections add stops with `data-stop`; a part that needs
  native scrolling gets `data-native-scroll` (scrollable boxes and the zoomed map already do).
- `appDir` is `app` because GitHub Pages skips folders starting with `_`. Keep it.
- The page is `noindex` and says "work in progress". Remove both before submitting.
- **Start with `NEXT.md`**: current state, next steps, the user's decisions and what Claude added.

## Shared pieces
- Tokens in `src/app.css`: `--paper`, `--ink`, `--ink-muted`, `--rule`; meeples `--meeple-blue|green|red`;
  themes `--theme-<name>` (party: `--theme-party` gradient, `--theme-party-solid` for SVG); `--todo`;
  fonts `--font-body|ui|display`; sizes `--step--1` … `--step-4`; `--gutter` (16px); `--viewport-height`.
- Classes: `.wrap`, `.full-height`, `.paper`, `.torn` / `.torn-top` / `.torn-bottom`, `.paper-shadow`,
  `.tilt-l` / `.tilt-r`, `.todo-inline`, `.sr-only`.
- Scroll: `StickyScrolly.svelte` (`steps` snippets, `bind:active`, `graphic(active, progress)` snippet) and
  `Scrolly.svelte`. Placeholders: `Todo.svelte`, `TodoSection.svelte`.
- `#lib/viewport.svelte.js` (width/height from `window.innerHeight`), `#lib/story.svelte.js` (reader choices).
- Reduced motion in JS: `prefersReducedMotion` from `svelte/motion`.
- Art (`src/lib/art/`): code-drawn placeholders; each takes `src` to show the user's image instead.
