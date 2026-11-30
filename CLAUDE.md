# Pudding Cup 2026 entry: project map

A visual data story about board games for The Pudding's 2026 Pudding Cup.
**Deadline: Monday, Nov 30, 2026** (no time zone given, so submit early).

## Where things are
| Folder | What | Read |
|---|---|---|
| `_src/board-games/` | Website source (SvelteKit) | its `CLAUDE.md` |
| `board-games/` | Built site, served at https://akkitty.github.io/board-games/ | never edit by hand |
| `_vision/` | The user's sketches, text and data map | its `README.md` |
| `raw-materials/` | "Pudding Cup raw materials": sketches, data, cleaning, every chart, Reddit and flowchart methods. Plain HTML, no build; served at https://akkitty.github.io/raw-materials/ | the comment at the top of its `index.html` |
| `_analysis/` | Data processing, analysis page and graphs | its `CLAUDE.md` |
| `research/` | Pudding Cup research and the agreed build stack | |

Outside git, on the user's laptop, under `%USERPROFILE%\Downloads\Pudding Cup\`: `Data\` and `.venv\`.

## Rules
- **This repo is public.** No personal details, keys or local user names in any file.
- The question, wording and editorial choices are the user's. Use their text as written. Don't invent data.
- Mobile first: check 360 px width as well as desktop.
- Pages serves `main`. Work on a branch, open a PR, merge when the user says so.
- Parallel sessions: one component file per story section. Don't commit `board-games/` on a feature
  branch; rebuild it from `main` after merging, in one session only.
- Keep an honest AI-use note in the story's methods section.

The other files at the root (`index.html`, colour pages, `drag-drop.js`, `password.js` and so on) are an
older, unrelated site. Leave them alone.
