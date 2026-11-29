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
- Add Scrollama, D3 or GSAP only when a section needs them. No scroll smoothing (Lenis).
- `appDir` is `app` because GitHub Pages skips folders starting with `_`. Keep it.
- The page is `noindex` and says "work in progress". Remove both before submitting.
