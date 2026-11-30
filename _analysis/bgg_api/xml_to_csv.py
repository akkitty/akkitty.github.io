"""Saved BGG XML API2 `thing?stats=1` responses -> CSVs shaped like the Kaggle threnjen v4 dataset.

The output folder can be passed to run_all.py --raw unchanged (build_parquet.py, build_flags.py and
build_eda_page.py read it like the 2021 folder).

Usage:
  python -I xml_to_csv.py RAW_DIR OUT_DIR [--reference DIR] [--requested-ids CSV] [--batch-size 20]

  RAW_DIR          folder with batch_*.xml (the fetcher's raw/ folder); files are only read
  OUT_DIR          gets games.csv, mechanics.csv, themes.csv, subcategories.csv,
                   designers_reduced.csv and conversion_report.txt
  --reference      the threnjen v4 folder. Used to reuse its tag column names (so names line up with
                   2021) and, when given, to write validation_report.txt comparing shared IDs.
  --requested-ids  CSV with a BGGId column, the ID list the fetcher used (2021 games.csv). Requested IDs
                   are rebuilt from it (sorted, chunks of --batch-size, file named after the first ID)
                   so IDs the API did not return (deleted / merged) can be counted, even mid-download.

XML is parsed with defusedxml when installed, otherwise xml.etree (which does not fetch external
entities). Text is html-unescaped once more because BGG double-escapes (&amp;uuml; -> u-umlaut).
Only items the API returned are written; every item of any type is kept and the types are counted.

games.csv column mapping (0 = unknown, as in threnjen; API sends 0 for unknown numbers too)
  BGGId               item@id
  Name                name[@type=primary]
  Description         description, html-unescaped, lowercased, punctuation removed, spaces collapsed.
                      DIFFERS: threnjen also removed stop words and lemmatized; not reproduced.
  YearPublished       yearpublished
  GameWeight          statistics averageweight
  AvgRating           average;  BayesAvgRating  bayesaverage;  StdDev  stddev
  MinPlayers/MaxPlayers  minplayers / maxplayers
  ComAgeRec           vote-weighted mean of the suggested_playerage poll ("21 and up" = 21); empty if no votes
  LanguageEase        vote-weighted mean level (1-5) of language_dependence; empty if no votes.
                      DIFFERS: threnjen's values are often not 1-5 (27, 256, ...); their formula is unknown.
  BestPlayers         suggested_numplayers poll: numeric player count with most "Best" votes (first on ties);
                      0 if the poll has fewer than 30 votes in total (threnjen's cut-off, inferred: every 2021
                      row with BestPlayers > 0 has >= 30 votes today, none below 30).
  GoodPlayers         Python list repr of strings, e.g. "['3', '4']": every poll player count (as labelled,
                      "6+" kept as "6+" like threnjen) where Best + Recommended > 2 x Not Recommended;
                      "[]" under the same 30-vote cut-off. Rule inferred: best fit of those tried (84% exact
                      list match on the first batches, remainder plausibly vote drift since 2021).
  NumOwned            owned;  NumWant  wanting;  NumWish  wishing;  NumWeightVotes  numweights
  MfgPlaytime         playingtime
  ComMinPlaytime      minplaytime   } despite the "Com" names these are the publisher's min/max fields,
  ComMaxPlaytime      maxplaytime   } not community votes (2021 values match them, e.g. Samurai 60/30/60)
  MfgAgeRec           minage
  NumUserRatings      usersrated
  NumComments         numcomments.  DIFFERS: threnjen has 0 for every game.
  NumAlternates       count of name[@type=alternate]
  NumExpansions       count of boardgameexpansion links
  NumImplementations  count of boardgameimplementation links without inbound="true" (later games based on this)
  IsReimplementation  1 if any boardgameimplementation link has inbound="true" (this game reimplements one)
  Family              first "Series: X" family, else first "Game: X" family, prefix removed; empty if none.
                      DIFFERS: threnjen's choice among several families is not fully reproducible, and its
                      names lost trailing letters ("El Grand", "Werewolf / Mafi"); ours are not truncated.
  Kickstarted         1 if family "Crowdfunding: Kickstarter" is linked
  ImagePath           image
  Rank:<name>         rank value per rank name (boardgame, strategygames, ...); "Not Ranked" or absent ->
                      number of games written + 1 (threnjen used 21926 = its game count + 1)
  Cat:<X>             1 if the item has a rank entry for that family (thematic, strategygames, wargames, ...)

mechanics.csv   BGGId + one 0/1 column per boardgamemechanic link value. When --reference is given, a
                mechanic whose name matches a 2021 column (ignoring case and spaces around "/") uses the
                2021 spelling; others get their BGG name as a new column.
themes.csv      threnjen's themes = boardgamecategory values that are themes (e.g. Fantasy, Medieval) plus
                "Theme: X" families. Categories use their 2021 column name if one matches; "Theme: X"
                families become "Theme_X" (merged into the category column when X is also a category,
                e.g. Pirates, Trains, so build_parquet sees no repeated name) (or the matching 2021 column, which may be truncated like
                "Theme_Mystery / Cri"). Categories threnjen put in subcategories.csv go there; the other
                genre categories threnjen dropped (Card Game is in subcategories; Dice, Wargame, Party Game,
                Abstract Strategy ... were in neither) are dropped. Without --reference: all categories
                -> themes.csv. New categories not seen in 2021 go to themes.csv and are listed in the report.
--roll-up-splits (default on; --no-roll-up-splits to disable, needs --reference): a mechanic name not in
                2021 is mapped onto a 2021 column when, over games present in both years, >= 80% (min 3
                games) had that 2021 mechanic in 2021 and for more than half of those it is no longer listed now
                Open/Closed Drafting -> Drafting and every "Auction: X" -> Auction/Bidding are mapped by name. The table goes to conversion_report.txt. Others stay new.
                Also mapped: a child still listed beside its parent that shares a word with it (subtypes such as
                "Auction: Dutch" -> Auction/Bidding). The no-longer-listed test keeps generic co-occurring mechanics from being chosen.
No rating floor is applied here: build_flags.py marks has_40plus_ratings and the analysis filters on it.
designers_reduced.csv  BGGId, "Low-Exp Designer", one 0/1 column per designer credited on >= 4 of the games
                written (threnjen: smallest kept designer has 4 games). Designers on <= 3 games are
                collapsed into "Low-Exp Designer" = 1. "(Uncredited)" is treated like a designer, as in 2021.
"""
import argparse
import csv
import html
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

try:
    from defusedxml import ElementTree as ET
except ImportError:  # xml.etree does not resolve external entities
    import xml.etree.ElementTree as ET

BEST_MIN_VOTES = 30
LOW_EXP_MAX_GAMES = 3
CAT_FROM_RANK = {"thematic": "Thematic", "strategygames": "Strategy", "wargames": "War", "familygames": "Family",
                 "cgs": "CGS", "abstracts": "Abstract", "partygames": "Party", "childrensgames": "Childrens"}
RANK_ORDER = ["boardgame", "strategygames", "abstracts", "familygames", "thematic", "cgs", "wargames",
              "partygames", "childrensgames"]
GAME_COLUMNS = ["BGGId", "Name", "Description", "YearPublished", "GameWeight", "AvgRating", "BayesAvgRating",
                "StdDev", "MinPlayers", "MaxPlayers", "ComAgeRec", "LanguageEase", "BestPlayers", "GoodPlayers",
                "NumOwned", "NumWant", "NumWish", "NumWeightVotes", "MfgPlaytime", "ComMinPlaytime",
                "ComMaxPlaytime", "MfgAgeRec", "NumUserRatings", "NumComments", "NumAlternates", "NumExpansions",
                "NumImplementations", "IsReimplementation", "Family", "Kickstarted", "ImagePath"]


def txt(s):
    return html.unescape(s or "").strip()


def val(el, path, cast=float, default=0):
    node = el.find(path)
    if node is None:
        return default
    try:
        return cast(node.get("value"))
    except (TypeError, ValueError):
        return default


def num_players_poll(it):
    poll = it.find("poll[@name='suggested_numplayers']")
    if poll is None:
        return 0, []
    total = int(poll.get("totalvotes") or 0)
    counts = []
    for r in poll.findall("results"):
        v = {x.get("value"): int(x.get("numvotes") or 0) for x in r.findall("result")}
        counts.append((r.get("numplayers"), v.get("Best", 0), v.get("Recommended", 0), v.get("Not Recommended", 0)))
    if total < BEST_MIN_VOTES or not counts:
        return 0, []
    numeric = [c for c in counts if c[0] and c[0].isdigit()]
    best = int(max(numeric, key=lambda c: c[1])[0]) if numeric and max(c[1] for c in numeric) > 0 else 0
    good = [c[0] for c in counts if c[1] + c[2] > 2 * c[3]]
    return best, good


def weighted_mean(pairs):
    n = sum(w for _, w in pairs)
    return round(sum(x * w for x, w in pairs) / n, 6) if n else ""


def age_poll(it):
    pairs = []
    for x in it.findall("poll[@name='suggested_playerage']/results/result"):
        m = re.match(r"\d+", x.get("value") or "")
        if m:
            pairs.append((int(m.group()), int(x.get("numvotes") or 0)))
    return weighted_mean(pairs)


def language_poll(it):
    return weighted_mean([(int(x.get("level")), int(x.get("numvotes") or 0))
                          for x in it.findall("poll[@name='language_dependence']/results/result") if x.get("level")])


def clean_description(s):
    s = txt(s).lower()
    s = re.sub(r"[^\w\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def parse_item(it):
    links = defaultdict(list)
    inbound_impl = 0
    for l in it.findall("link"):
        links[l.get("type")].append(txt(l.get("value")))
        if l.get("type") == "boardgameimplementation" and l.get("inbound") == "true":
            inbound_impl += 1
    fams = links["boardgamefamily"]
    series = [f[len("Series: "):] for f in fams if f.startswith("Series: ")]
    gamefam = [f[len("Game: "):] for f in fams if f.startswith("Game: ")]
    ratings = it.find("statistics/ratings")
    r = (lambda p, c=float: val(ratings, p, c)) if ratings is not None else (lambda p, c=float: 0)
    ranks = {}
    if ratings is not None:
        for rk in ratings.findall("ranks/rank"):
            v = rk.get("value")
            ranks[rk.get("name")] = int(v) if (v or "").isdigit() else None
    best, good = num_players_poll(it)
    primary = it.find("name[@type='primary']")
    image = it.find("image")
    row = {
        "BGGId": int(it.get("id")),
        "Name": txt(primary.get("value")) if primary is not None else "",
        "Description": clean_description(it.findtext("description")),
        "YearPublished": val(it, "yearpublished", int),
        "GameWeight": r("averageweight"), "AvgRating": r("average"), "BayesAvgRating": r("bayesaverage"),
        "StdDev": r("stddev"),
        "MinPlayers": val(it, "minplayers", int), "MaxPlayers": val(it, "maxplayers", int),
        "ComAgeRec": age_poll(it), "LanguageEase": language_poll(it),
        "BestPlayers": best, "GoodPlayers": repr(good),
        "NumOwned": r("owned", int), "NumWant": r("wanting", int), "NumWish": r("wishing", int),
        "NumWeightVotes": r("numweights", int),
        "MfgPlaytime": val(it, "playingtime", int), "ComMinPlaytime": val(it, "minplaytime", int),
        "ComMaxPlaytime": val(it, "maxplaytime", int), "MfgAgeRec": val(it, "minage", int),
        "NumUserRatings": r("usersrated", int), "NumComments": r("numcomments", int),
        "NumAlternates": len(it.findall("name[@type='alternate']")),
        "NumExpansions": len(links["boardgameexpansion"]),
        "NumImplementations": len(links["boardgameimplementation"]) - inbound_impl,
        "IsReimplementation": int(inbound_impl > 0),
        "Family": (series or gamefam or [""])[0],
        "Kickstarted": int("Crowdfunding: Kickstarter" in fams),
        "ImagePath": (image.text or "").strip() if image is not None else "",
    }
    return row, ranks, links, it.get("type")


def norm(name):
    return re.sub(r"\s*/\s*", "/", name).strip().casefold()


def ref_header(ref, file):
    p = ref / file if ref else None
    if not p or not p.is_file():
        return []
    with open(p, newline="", encoding="utf-8-sig", errors="replace") as f:
        return [c for c in next(csv.reader(f)) if c != "BGGId"]


ROLLUP_MIN_GAMES = 3
BY_NAME = {"Open Drafting": "Drafting", "Closed Drafting": "Drafting"}  # plus every "Auction: X" -> Auction/Bidding
ROLLUP_MIN_SHARE = 0.8


def find_rollups(mech, ref_cols, ref):
    """New mechanic names that are splits/renames of a 2021 mechanic.

    For each name not in 2021, take the games that have it now and were in 2021. The candidate parent is
    the 2021 mechanic most of them had in 2021. Accept if >= 80% had it, at least 3 games, and for >= 50%
    of them the parent name is no longer on the game now (so a generic mechanic that just co-occurs, like
    Hand Management, is not picked). Returns [(child, parent, n, share_had, share_gone)].
    """
    import pandas as pd
    old = pd.read_csv(ref / "mechanics.csv", encoding="utf-8-sig", encoding_errors="replace").set_index("BGGId")
    old_sets = {i: set(old.columns[r == 1]) for i, r in zip(old.index, old.to_numpy())}
    out = []
    for child in sorted({m for v in mech.values() for m in v} - ref_cols):
        named = BY_NAME.get(child) or ("Auction/Bidding" if child.startswith("Auction: ") else None)
        if named in ref_cols:  # known BGG splits: always mapped
            out.append((child, named, "by name", None, None))
            continue
        games = [i for i, v in mech.items() if child in v and i in old_sets]
        if len(games) < ROLLUP_MIN_GAMES:
            continue
        cnt = Counter(m for i in games for m in old_sets[i])
        if not cnt:
            continue
        parent, k = cnt.most_common(1)[0]
        had = [i for i in games if parent in old_sets[i]]
        gone = sum(parent not in mech[i] for i in had) / max(1, len(had))
        words = lambda x: set(re.findall(r"[a-z]{4,}", x.lower()))
        subtype = gone <= 0.5 and bool(words(child) & words(parent))  # e.g. "Auction: Dutch" kept beside Auction/Bidding
        if k / len(games) >= ROLLUP_MIN_SHARE and (gone > 0.5 or subtype):
            out.append((child, parent, len(games), k / len(games), gone))
    return out


def write_wide(path, ids, tags, columns, first=()):
    cols = list(first) + sorted(set(columns) - set(first), key=str.casefold)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["BGGId"] + cols)
        for i in ids:
            have = tags.get(i, set())
            w.writerow([i] + [int(c in have) for c in cols])


def main():
    sys.stdout.reconfigure(errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("raw", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--reference", type=Path)
    ap.add_argument("--requested-ids", type=Path)
    ap.add_argument("--batch-size", type=int, default=20)
    ap.add_argument("--roll-up-splits", action=argparse.BooleanOptionalAction, default=True,
                    help="map mechanics BGG split/renamed since 2021 onto the 2021 column (needs --reference)")
    ap.add_argument("--min-ratings", type=int, default=30,
                    help="leave out games with fewer user ratings (threnjen's dataset had a 30-rating floor)")
    a = ap.parse_args()
    files = sorted(a.raw.glob("batch_*.xml"), key=lambda p: int(re.sub(r"\D", "", p.stem) or 0))
    if not files:
        sys.exit(f"No batch_*.xml in {a.raw}")
    a.out.mkdir(parents=True, exist_ok=True)

    rows, ranks, links, types, bad_files = {}, {}, {}, Counter(), []
    for f in files:
        try:
            root = ET.parse(f).getroot()
        except Exception as e:  # noqa: BLE001 - report and skip a broken file
            bad_files.append(f"{f.name}: {e}")
            continue
        for it in root.findall("item"):
            if not (it.get("id") or "").isdigit():
                continue
            row, rk, lk, typ = parse_item(it)
            rows[row["BGGId"]] = row
            ranks[row["BGGId"]], links[row["BGGId"]] = rk, lk
            types[typ] += 1
    below_floor = [i for i, r in rows.items() if (r["NumUserRatings"] or 0) < a.min_ratings]
    for i in below_floor:
        del rows[i], ranks[i], links[i]
    print(f"left out {len(below_floor)} games under {a.min_ratings} ratings")
    ids = sorted(rows)
    n = len(ids)

    # games.csv
    rank_names = RANK_ORDER + sorted({k for v in ranks.values() for k in v} - set(RANK_ORDER))
    with open(a.out / "games.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(GAME_COLUMNS + [f"Rank:{k}" for k in rank_names] + [f"Cat:{v}" for v in CAT_FROM_RANK.values()])
        for i in ids:
            rk = ranks[i]
            w.writerow([rows[i][c] for c in GAME_COLUMNS]
                       + [rk.get(k) or n + 1 for k in rank_names]
                       + [int(k in rk) for k in CAT_FROM_RANK])

    # mechanics
    ref_mech = {norm(c): c for c in ref_header(a.reference, "mechanics.csv")}
    mech = {i: {ref_mech.get(norm(m), m) for m in links[i]["boardgamemechanic"]} for i in ids}
    rollup = find_rollups(mech, set(ref_mech.values()), a.reference) if a.roll_up_splits and a.reference else []
    to_parent = {r[0]: r[1] for r in rollup}
    mech = {i: {to_parent.get(m, m) for m in v} for i, v in mech.items()}
    all_mech = set().union(*mech.values()) if mech else set()
    write_wide(a.out / "mechanics.csv", ids, mech, all_mech)

    # themes and subcategories
    theme_cols = ref_header(a.reference, "themes.csv")
    sub_cols = ref_header(a.reference, "subcategories.csv")
    ref_cat = {norm(c): c for c in theme_cols if not c.startswith("Theme_")}
    ref_sub = {norm(c): c for c in sub_cols}
    ref_theme_fam = {norm(c): c for c in theme_cols if c.startswith("Theme_")}
    seen_cats = set().union(*(set(links[i]["boardgamecategory"]) for i in ids)) if ids else set()
    known_genre = {"abstract strategy", "action/dexterity", "bluffing", "book", "children's game", "deduction",
                   "dice", "expansion for base-game", "fan expansion", "game system", "memory", "negotiation",
                   "party game", "real-time", "wargame"}
    dropped_cats, new_cats = set(), set()
    themes, subs = defaultdict(set), defaultdict(set)
    for i in ids:
        for c in links[i]["boardgamecategory"]:
            k = norm(c)
            if k in ref_cat or not a.reference:
                themes[i].add(ref_cat.get(k, c))
            elif k in ref_sub:
                subs[i].add(ref_sub[k])
            elif k in known_genre:
                dropped_cats.add(c)
            else:
                new_cats.add(c)
                themes[i].add(c)
        for fam in links[i]["boardgamefamily"]:
            if fam.startswith("Theme: "):
                x = fam[len("Theme: "):]
                bugged = "Theme_" + fam.strip("Theme: ")  # 2021 names lost trailing letters this way
                themes[i].add(ref_theme_fam.get(norm("Theme_" + x)) or ref_theme_fam.get(norm(bugged)) or "Theme_" + x)
    # a "Theme: X" family whose name equals a category column would repeat that tag once build_parquet
    # strips "Theme_" (e.g. Pirates, Trains): merge it into the category column
    cat_cols = {norm(c): c for v in themes.values() for c in v if not c.startswith("Theme_")} | ref_cat
    for i in ids:
        themes[i] = {cat_cols.get(norm(c[6:]), c) if c.startswith("Theme_") else c for c in themes[i]}
    write_wide(a.out / "themes.csv", ids, themes, set().union(*themes.values()) if themes else set())
    write_wide(a.out / "subcategories.csv", ids, subs, set().union(*subs.values()) if subs else set())

    # designers_reduced
    credits = Counter(d for i in ids for d in set(links[i]["boardgamedesigner"]))
    kept = {d for d, c in credits.items() if c > LOW_EXP_MAX_GAMES}
    des = {}
    for i in ids:
        ds = set(links[i]["boardgamedesigner"])
        des[i] = (ds & kept) | ({"Low-Exp Designer"} if ds - kept else set())
    write_wide(a.out / "designers_reduced.csv", ids, des, kept | {"Low-Exp Designer"}, first=["Low-Exp Designer"])

    # report
    roll_rep = (["mechanic roll-up (new BGG name -> 2021 column; games with it in both years, share that had the"
                 " 2021 column in 2021, share that no longer carry the 2021 name now):"]
                + [f"  {c} -> {p}   " + ("matched by name" if s1 is None else f"n={k}  had parent {s1:.0%}  parent gone now {s2:.0%}") for c, p, k, s1, s2 in rollup]
                if a.roll_up_splits and a.reference else ["mechanic roll-up: off"])
    rep = [*roll_rep, f"batch files read: {len(files)} ({len(bad_files)} unreadable)", *bad_files,
           f"items written: {n}", f"item types: {dict(types)}",
           f"mechanics: {len(all_mech)} columns"
           + (f", {len(all_mech - set(ref_mech.values()))} not in 2021: {sorted(all_mech - set(ref_mech.values()))}"
              if a.reference else ""),
           f"themes: {len(set().union(*themes.values()) if themes else ())} columns; new categories put in themes: "
           f"{sorted(new_cats)}; genre categories dropped like threnjen: {sorted(dropped_cats)}",
           f"designers kept: {len(kept)} (others -> Low-Exp Designer on {sum('Low-Exp Designer' in v for v in des.values())} games)",
           f"BestPlayers > 0: {sum(rows[i]['BestPlayers'] > 0 for i in ids)}"]
    if a.requested_ids:
        with open(a.requested_ids, newline="", encoding="utf-8-sig", errors="replace") as f:
            req = sorted({int(r["BGGId"]) for r in csv.DictReader(f) if (r.get("BGGId") or "").isdigit()})
        chunks = {c[0]: c for c in (req[k:k + a.batch_size] for k in range(0, len(req), a.batch_size))}
        asked = [i for f in files for i in chunks.get(int(re.sub(r"\D", "", f.stem) or -1), [])]
        missing = sorted(set(asked) - set(rows))
        rep.append(f"requested in the saved batches: {len(asked)}; not returned (deleted/merged): {len(missing)}"
                   + (f" {missing[:50]}" if missing else ""))
        rep.append(f"returned but not requested: {len(set(rows) - set(asked))}")
    (a.out / "conversion_report.txt").write_text("\n".join(rep) + "\n", encoding="utf-8")
    print("\n".join(rep))

    if a.reference:
        validate(a.out, a.reference)


def validate(out, ref):
    import pandas as pd
    new = pd.read_csv(out / "games.csv", encoding="utf-8").set_index("BGGId")
    old = pd.read_csv(ref / "games.csv", encoding="utf-8-sig", encoding_errors="replace").set_index("BGGId")
    common = new.index.intersection(old.index)
    new, old = new.loc[common], old.loc[common]
    rep = [f"shared IDs: {len(common)}", "", "Exact match rate, static fields:"]
    for c in ["Name", "YearPublished", "MinPlayers", "MaxPlayers", "MfgPlaytime", "ComMinPlaytime", "ComMaxPlaytime",
              "MfgAgeRec", "IsReimplementation", "Kickstarted", "Family", "BestPlayers", "GoodPlayers", "ImagePath",
              "Cat:Strategy", "Cat:Thematic", "Cat:War", "Cat:Family", "Cat:Abstract"]:
        a, b = new[c], old[c]
        same = (a == b) | (a.isna() & b.isna())
        if c == "Name":
            same |= b.astype(str).str.contains("�", regex=False)  # 2021 file lost non-ASCII letters
        rep.append(f"  {c:20s} {same.mean():7.1%}")
    rep += ["", "Changed fields (2021 -> now), median and mean of the difference:"]
    for c in ["AvgRating", "BayesAvgRating", "GameWeight", "NumUserRatings", "NumWeightVotes", "NumOwned",
              "NumImplementations", "NumExpansions", "NumAlternates", "ComAgeRec", "LanguageEase"]:
        d = new[c].astype(float) - old[c].astype(float)
        rep.append(f"  {c:20s} 2021 mean {old[c].astype(float).mean():10.3f}  now {new[c].astype(float).mean():10.3f}"
                   f"  diff median {d.median():9.3f}  share unchanged {(d == 0).mean():6.1%}")
    for file, prefix in [("mechanics.csv", ""), ("themes.csv", "")]:
        a = pd.read_csv(out / file, encoding="utf-8").set_index("BGGId").loc[common]
        b = pd.read_csv(ref / file, encoding="utf-8-sig", encoding_errors="replace").set_index("BGGId").loc[common]
        cols = a.columns.intersection(b.columns)
        pa = {(i, c) for c in a.columns for i in a.index[a[c] == 1]}
        pb = {(i, c) for c in b.columns for i in b.index[b[c] == 1]}
        rep.append(f"{file}: columns now {a.shape[1]}, 2021 {b.shape[1]}, shared {len(cols)}; tag pairs now {len(pa)}, "
                   f"2021 {len(pb)}, in both {len(pa & pb)} ({len(pa & pb) / max(1, len(pb)):.1%} of 2021 kept)")
        rep.append(f"  2021 columns unused now: {sorted(set(b.columns) - set(a.columns))[:40]}")
        rep.append(f"  new columns: {sorted(set(a.columns) - set(b.columns))[:40]}")
    (out / "validation_report.txt").write_text("\n".join(rep) + "\n", encoding="utf-8")
    print("\n".join(rep))


if __name__ == "__main__":
    main()
