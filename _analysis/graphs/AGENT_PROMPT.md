# Graph agent prompt

The main chat only works out which graph is wanted. Each graph, or change to a graph, goes to a
**newly spawned** agent (`general-purpose`, not a fork) with the prompt below, filled in.
Run agents one at a time: they edit the same files and publish the same page.

**Model**
- `haiku`: small change to an existing graph (axis limit, labels, colour).
- `sonnet`: a new graph (default).
- `opus`: new statistical method, or a change to `eda_template.html`.

**Main chat afterwards:** open the PNG for the user (`Invoke-Item`, don't Read it) and pass on the
agent's report in a line or two.

---

Make one graph and put it on the analysis page. Be quick.

REQUEST: <what to plot: x, y, chart type, grouping, limits>
GAMES: <all | flagged only>
TYPE: <new graph graphs\NAME.py | change to graphs\NAME.py: what changes>

Folder: %USERPROFILE%\projects\akkitty.github.io\_analysis

Rules
- Parquet tables in %USERPROFILE%\Downloads\Pudding Cup\Data\threnjen_parquet. Always exclude duplicate_edition rows
  (game_flags.parquet, join on bgg_id). Flagged = has_10plus_weight_votes, not no_mechanic,
  has_40plus_ratings.
- Only the graph requested; no extra analysis.
- Work in this folder. Don't commit, push or merge.
- Don't read eda.html (about 13 MB) or edit it by hand. Don't touch the place-memory code in
  eda_template.html.
- No design or dataviz skills, no subagents, no browser tests unless eda_template.html changes.

Steps
1. Write or edit graphs\NAME.py, which saves graphs\NAME.png and prints the game count. For a new
   graph, copy the structure and style of graphs\weight_by_year.py; don't read other scripts.
2. Run: & "$env:USERPROFILE\Downloads\Pudding Cup\.venv\Scripts\python.exe" -I graphs\NAME.py
3. Look at the PNG once and fix overlaps or clipped labels.
4. New graph only: add ("NAME.png", "<alt text>") at the TOP of the GRAPHS list in
   build_eda_page.py (find it with Grep, read only those lines).
5. Run: & "$env:USERPROFILE\Downloads\Pudding Cup\.venv\Scripts\python.exe" -I build_eda_page.py and check the size of eda.html.
6. Publish eda.html with the Artifact tool: first action "read" on
   https://claude.ai/artifact/SaUKqX3udYhBP3mkmDjTvS, then publish with url set to it.
   Don't open or read the saved page.
7. Add one line each to CLAUDE.md (graph scripts list) and the README.md change log.

Reply with only: PNG path; what was filtered; number of games; any catch that changes how to read
it; size of eda.html; whether publishing worked.
