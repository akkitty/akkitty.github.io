# Reddit board game recommendations

Counts of how often each "highly reputable" board game is **recommended** in r/boardgames recommendation-request threads, 2015 to Nov 2026. Input for the section 3b claim ("the same X games get recommended Y% of the time").

## Files
| File | What |
|---|---|
| `reddit_recs.py` | Collector and counter (find threads, download comments, match names). See change log for edits. `requirements.txt`: `requests`, `pandas`, `wordfreq`. |
| `data/reddit_recommendations.csv` | **Main result.** One row per name in `names_reputable.csv` (2,787 rows; Medium dropped, see below), sorted by `rec_threads`. |
| `data/names_reputable.csv` | The name list searched: `bgg_id,name,year_published`. |
| `data/aliases.csv` | 30 short forms: `alias,name,bgg_id`. |
| `data/guarded_names.csv` | 711 names matched under the stricter capitalisation rule (see below). |
| `data/reddit_recommendations_230.csv` | First run, on the user's own list of 228 names. Has `bgg_id` added. For reference. |
| `data/names_230.txt` | That list, with the two garbled names fixed and two duplicates removed. |

**Not in the repo:** the raw data (`posts.jsonl` 16 MB, `comments.jsonl` 281 MB, 671,974 comments). It is too large and its comments carry Reddit usernames. It stays on the user's laptop. Rebuild: run `reddit_recs.py` (about 12 to 20 hours, mostly paced downloads). To rerun only the matching against existing raw data:
```
python reddit_recs.py match --names data/names_reputable.csv --name-col name --aliases data/aliases.csv --data <folder with posts.jsonl and comments.jsonl> --out <result.csv>
```
Needs `wordfreq` installed (without it every one-word name is guarded). Takes about one minute.

## How it was collected
- Source: Arctic Shift archive of Reddit, subreddit `boardgames` only, from 2015-01-01.
- Threads: every post whose title contains one of: recommend, recommendation, suggest, suggestion, what should i buy, what to buy, which game, looking for a game, looking for games, games like, first game, gateway, games for, need a game, help me choose, help me pick (case-insensitive), with at least one comment. Keyword list is `TITLE_KEYWORDS` in the script.
- Comments: the full tree of each kept thread.
- Snapshot (counted 2026-11-29): **21,894 threads**, created 2015-01-01 to 2026-11-27 (2015 1,393; 2016 1,677; 2017 1,670; 2018 1,844; 2019 1,952; 2020 2,075; 2021 1,879; 2022 1,725; 2023 1,489; 2024 2,092; 2025 2,256; 2026 to Nov 27 1,842). **671,974 comments** (242,878 top-level; 26,977 `[deleted]`/`[removed]`; 7 empty placeholders). All threads have comments, so the snapshot is complete.

## The name list
- "Reputable" = in `games.parquet` (Kaggle 2021 BGG data), not a `duplicate_edition`, more than 1,000 user ratings and `bayes_avg_rating` at or above the median of the 21,866 non-duplicate games (5.5463). That gives **2,789 games**.
- All of the user's 228 names are in that set, so none were lost.
- Two BGG rows are named "Clue" (1294, 1949; and 130592, 2012). Matching works on names, so only 1294 (most rated) is searched. **130592 is in the 2,789 but not in the CSV; treat it as 0.**
- The six names that match several BGG rows resolved to the most rated one, which is also the one the user's list points to (it sits beside "Dune: Imperium", "War of the Ring: Second Edition", "Eclipse: Second Dawn for the Galaxy" and so on): Dune 121 (1979), Eclipse 72125 (2011), Samurai 3 (1998), Shogun 20551 (2006), Trajan 102680 (2011), War of the Ring 9609 (2004).
- Names are BGG's primary names as stored in the 2021 table, so games newer than 2021 are not in the list.

## Matching rules (what the script does)
1. A game counts once per thread in `rec_threads`, if named in a **top-level** comment (a direct answer). Replies are counted only in the `mention_*` columns.
2. A game named in the thread's own title or body is not counted as a recommendation in that thread (`times_asked_about` counts those).
3. **Longest match wins across all names**: "Pandemic" inside "Pandemic Legacy: Season 1" counts only for the longer title; "Nottingham" inside "Sheriff of Nottingham" counts only for the longer title. (The original script could double count when one name was guarded and the other not; fixed, see change log.)
4. A mention is text, not an endorsement ("don't buy Monopoly" counts).
5. **Guarded names (711, listed in `guarded_names.csv`):** a name of one or two plain words that are all common English words (examples: Pandemic, Root, Hive, Medium, Skull, Imperial, Dune, Eclipse, Patchwork, Splendor, Love Letter, Lost Cities, The Resistance, Just One, Castle, Planet). It only counts when capitalised exactly as in the list and not at the start of a sentence. So "I like root" is not a mention, and neither is a lowercase "hive". Names of 3+ words or containing a rare word are matched case-insensitively. Names shorter than 3 letters (Go, Ra) are never matched.
6. Aliases map a short form to a list name (e.g. TTR to Ticket to Ride, Pandemic Legacy to Pandemic Legacy: Season 1, Jaws of the Lion, Brass Birmingham, Castles of Burgundy). Only well-known, unambiguous forms were added. Left out as ambiguous: Clank, Crew, Mansions of Madness, Through the Ages, Settlers (alone), Betrayal. "7 Wonders Duel" stays a separate game from "7 Wonders".

## Fields in `reddit_recommendations.csv`
`bgg_id`, `name`, `year_published`, then: `rec_threads` (main measure), `rec_comments` (top-level comments naming it), `rec_upvotes` (sum of those scores, negatives as 0), `mention_threads_incl_replies`, `mention_comments_incl_replies`, `times_asked_about`.

## Results (2,789 reputable games, Medium dropped; counted from the CSV)
- Total `rec_threads` over the 2,787 games in the CSV: **245,891** game-thread pairs (`rec_comments` 321,409; threads incl. replies 436,663).
- Share of that total held by the top N games by `rec_threads`: top 10 **11.78%**, top 20 **19.48%**, top 30 **25.38%**, top 50 **34.26%**, top 100 **49.10%**.
- Smallest X for a share: 50% needs **105** games, 75% needs **310**, 90% needs **689**.
- Games with 0 `rec_threads`: **361 of 2,789** (360 in the CSV, plus Clue 130592 not searched; Medium is excluded, not counted as 0). 235 searched games have no mention at all even counting replies. 914 have fewer than 5 threads (including the zeros).
- Top 10: Ticket to Ride 3,662; Catan 3,571; Pandemic 3,251; Carcassonne 3,173; Codenames 2,925; Azul 2,661; 7 Wonders 2,652; Splendor 2,426; Gloomhaven 2,409; Wingspan 2,225.
- "Share" here is of game-thread pairs among the reputable games, not of threads. A thread naming five games adds five.

## Known gaps and quirks
- **Dropped: "Medium"** (BGG id 242529, a 2019 game). It had 809 `rec_threads`, almost all false hits from request templates saying "Complexity: Medium". The user chose to drop it (2026-11-29); it is removed from `names_reputable.csv`, `guarded_names.csv` and the results CSV, so a rerun leaves it out too. Other generic-word titles may inflate similarly. Spot checks of Hive and Skull looked right. Unlisted titles starting with a listed name count towards it (for example "Imperial Assault" counts towards "Imperial" if it is not itself in the list).
- Unlisted expansions, editions or spin-offs of a listed game count towards the base game. A text mention of "Arkham Horror" cannot say which of the several BGG games with that name is meant.
- Lowercase mentions of guarded names are missed (undercount of common-word titles). Nicknames and typos not in `aliases.csv` are missed.
- Thread selection is by title keyword only: recommendation threads with other wording are missed, and broad keywords ("games for") catch some non-requests.
- Games newer than 2021 are absent from the list because the BGG table is from 2021, while Reddit threads run to Nov 2026.
- One community (hobbyist-leaning r/boardgames).
- Reddit content belongs to its authors; only aggregated counts are published here.

## Transforms and removals
- Raw posts and comments: not in the repo (size, usernames). No username or author field appears in any file here.
- `reddit_recommendations_230.csv` / `names_230.txt`: from the user's first CSV. Two double-encoded names repaired (Orléans; Clank!: Legacy – Acquisitions Incorporated); the duplicate rows Puerto Rico and The Castles of Burgundy (identical counts) kept once; a `bgg_id` column added. Counts unchanged, so they come from the first script version (before the changes below) and differ a little from the new CSV (for example Pandemic 3,558 against 3,251).
- `reddit_recs.py` and `requirements.txt`: no keys or personal paths (the archive needs no login; the User-Agent is generic).

## Change log
- 2026-11-29: Added the first run (228 names) and the script as received.
- 2026-11-29: Script changes: (a) one or two-word names made only of common words are guarded, not just single words; (b) matches from the safe and guarded regexes are merged and the longest non-overlapping one kept, so a guarded name inside a longer name is not counted twice; (c) the name regex is a prefix tree, so thousands of names run in about a minute; (d) `--data` option for the raw data folder. Extra columns of the name CSV (`bgg_id`, `year_published`) pass through to the output.
- 2026-11-29: Dropped "Medium" (false positives from "Complexity: Medium" in request templates), user's decision.
- 2026-11-29: Widened the name list to all 2,789 reputable games, added `aliases.csv`, reran matching on the full raw data.
