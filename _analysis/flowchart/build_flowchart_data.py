"""Build _src/board-games/static/data/flowchart-top500.json for the section 6/7 flowchart draft.

Top 500 most popular games (by number of BGG user ratings, duplicate editions excluded), with what the
flowchart scores on: weight, players, playtime, themes and mechanics. Run with the project venv:
    python -I build_flowchart_data.py
Optional environment overrides (defaults = the 2021 build): PC_TABLES (parquet folder), PC_RAW (folder
with the raw games.csv), PC_OUT (output folder), PC_BOXES (box image folder), PC_SOURCE_LABEL (meta source).
Also adds every game in the author's collection (_src/catan-again/public/data/collection.json, by its own
bgg_id, so newer editions flagged as duplicates are kept) that is outside the top 500, marked
"shelf_extra": true: the frontend uses those for the "From Akash's shelf" card only.
"""
import json
import os
import sys
from pathlib import Path

import pandas as pd
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")

HERE = Path(__file__).resolve().parent
DATA = Path(os.environ.get("PC_TABLES", Path.home() / "Downloads/Pudding Cup/Data/threnjen_parquet"))
OUT = Path(os.environ.get("PC_OUT", HERE.parents[1] / "_src/board-games/static/data")) / "flowchart-top500.json"
RAW = Path(os.environ.get("PC_RAW", Path.home() / ("Downloads/Pudding Cup/Data/boardgames_threnjen/datasets/threnjen/"
                      "board-games-database-from-boardgamegeek/versions/4"))) / "games.csv"
# The user's hand-themed bubble-map list (storyboard section 3): main and sub theme for 200 games.
USER_THEMES = HERE.parents[1] / "_src/board-games/scripts/data/board_game_themes.csv"
# Box thumbnails (bubble map's 200 plus the flowchart's picks, see process_flowchart_boxes.py).
BOXES = Path(os.environ.get("PC_BOXES", HERE.parents[1] / "_src/board-games/static/images/boxes"))
TOP_N = 500
COLLECTION = HERE.parents[1] / "_src/catan-again/public/data/collection.json"

# Step 8 ("finally ask for a theme", draft reading): the 9 story themes of the bubble map. Games on the
# user's list keep the user's main and sub theme. Other games get story themes from their BGG theme tags
# by this mapping (Claude's, for the user to vet), plus BGG's War and Party categories.
TAG_TO_STORY = {
    "fantasy": ["Fantasy", "Mythology", "King Arthur / The Knights of the Round Table / Camelot", "Witches",
                "Druids", "Dreams / Nightmares", "Alchemy"],
    "scifi": ["Science Fiction", "Space Exploration", "Robots", "UFOs", "Cyberpunk", "Post-Apocalyptic",
              "Time Travel", "Kaiju", "Dieselpunk", "Steampunk", "Superheroes"],
    "war": ["Fighting", "World War I", "World War II", "Modern Warfare", "Napoleonic", "Civil War",
            "American Civil War", "American Indian Wars", "Pike and Shot", "Vietnam War", "Korean War",
            "Nuclear option", "Submarines"],
    "art": ["Art", "Music", "Sewing / Knitting / Cloth-Making", "Books / Libraries", "Comic Book / Strip"],
    "history": ["Ancient", "Medieval", "Renaissance", "Civilization", "Colonial", "Post-Napoleonic",
                "Age of Reason", "Vikings", "Samurai", "Prehistoric", "Arabian", "American West", "Mayans",
                "Silk Road", "Hanseatic Leagu", "Archaeology / Paleontology",
                "Native Americans / First Peoples", "Pirates", "Religious",
                "Chivalry / Jousting / Tournaments (Medieval Europe)"],
    "economic": ["Economic", "Industry / Manufacturing", "Trains", "Transportation", "City Building",
                 "Construction", "Mining", "Canals", "Trucks", "Mail / Stamps / The Post Offic"],
    "horror": ["Horror", "Zombies", "Cthulhu Mythos", "Spooky Old Houses", "Murder/Mystery", "Mystery / Cri"],
    "nature": ["Animals", "Farming", "Environmental", "Natur", "Gardening", "Biology", "Tropical",
               "Tropical Islands", "Anthropomorphic Animals", "Under the Sea", "US National Parks",
               "Animal Battles", "Camping", "Volcanoes", "Deserts"],
    "party": ["Humor", "Trivia", "Mature / Adult"],
}
STORY_OF_TAG = {t: s for s, tags in TAG_TO_STORY.items() for t in tags}

g = pd.read_parquet(DATA / "games.parquet")
fl = pd.read_parquet(DATA / "game_flags.parquet")
themes = pd.read_parquet(DATA / "themes_long.parquet")
mechs = pd.read_parquet(DATA / "mechanics_long.parquet")

g_all = g
g = g[g.bgg_id.isin(fl.bgg_id[~fl.duplicate_edition])].copy()
n_all = len(g)
g["pop_rank"] = g.num_user_ratings.rank(ascending=False, method="min").astype(int)
g["bgg_rank"] = g.bayes_avg_rating.rank(ascending=False, method="min").astype(int)
top = g.sort_values(["num_user_ratings", "bgg_id"], ascending=[False, True]).head(TOP_N)
ids = set(top.bgg_id)

# The author's shelf games outside the top 500 (any edition: the collection's own ids). Their ranks are
# where they would sit among the non-duplicate games.
shelf_ids = {int(x["bgg_id"]) for x in json.loads(COLLECTION.read_text(encoding="utf-8"))["games"]}
extra = g_all[g_all.bgg_id.isin(shelf_ids - ids)].copy()
extra["pop_rank"] = [int((g.num_user_ratings > v).sum()) + 1 for v in extra.num_user_ratings]
extra["bgg_rank"] = [int((g.bayes_avg_rating > v).sum()) + 1 for v in extra.bayes_avg_rating]
missing_shelf = shelf_ids - ids - set(extra.bgg_id)
top = pd.concat([top, extra.sort_values(["num_user_ratings", "bgg_id"], ascending=[False, True])])
ids = set(top.bgg_id)

raw = pd.read_csv(RAW, usecols=["BGGId", "Cat:War", "Cat:Party"]).set_index("BGGId")
ut = pd.read_csv(USER_THEMES)
ut.loc[ut.game.str.contains("Thames Murders", na=False), "bgg_id"] = 2511  # same fix as build_bubble_data.py
user_story = {int(r.bgg_id): [x for x in (str(r.main_theme).lower(), str(r.sub_theme).lower()) if x != "nan"]
              for r in ut.itertuples() if pd.notna(r.bgg_id)}


def story_themes(bid, tags):
    if bid in user_story:
        return user_story[bid], "user"
    out = []
    for t in tags:
        s_ = STORY_OF_TAG.get(t)
        if s_ and s_ not in out:
            out.append(s_)
    if bid in raw.index:
        if raw.at[bid, "Cat:War"] == 1 and "war" not in out:
            out.append("war")
        if raw.at[bid, "Cat:Party"] == 1 and "party" not in out:
            out.append("party")
    return out, "tags"


t_by = themes[themes.bgg_id.isin(ids)].groupby("bgg_id").theme.apply(list).to_dict()
m_by = mechs[mechs.bgg_id.isin(ids)].groupby("bgg_id").mechanic.apply(list).to_dict()


def num(v, nd=None):
    if pd.isna(v):
        return None
    return round(float(v), nd) if nd is not None else int(v)


rows = []
for r in top.itertuples():
    rows.append({
        **({"shelf_extra": True} if int(r.bgg_id) not in set(top.bgg_id.iloc[:TOP_N]) else {}),
        "bgg_id": int(r.bgg_id),
        "name": r.name,
        "year": num(r.year_published),
        "weight": num(r.game_weight, 2),
        "min_players": num(r.min_players),
        "max_players": num(r.max_players),
        "best_players": num(r.best_players),
        "good_players": [int(x) for x in r.good_players] if r.good_players is not None else [],
        "playtime": {"pub": num(r.mfg_playtime), "com_min": num(r.com_min_playtime),
                     "com_max": num(r.com_max_playtime)},
        "num_user_ratings": int(r.num_user_ratings),
        "pop_rank": int(r.pop_rank),
        "bayes": num(r.bayes_avg_rating, 3),
        "bgg_rank": int(r.bgg_rank),
        "themes": sorted(t_by.get(r.bgg_id, [])),
        "mechanics": sorted(m_by.get(r.bgg_id, [])),
    })
    rows[-1]["story_themes"], rows[-1]["story_src"] = story_themes(int(r.bgg_id), rows[-1]["themes"])
    box = BOXES / f"{int(r.bgg_id)}.webp"
    if box.exists():
        with Image.open(box) as im:
            rows[-1]["box"] = f"images/boxes/{box.name}"
            rows[-1]["box_w"], rows[-1]["box_h"] = im.size

out = {
    "source": os.environ.get("PC_SOURCE_LABEL", "BoardGameGeek via Kaggle (threnjen, v4, 2021)") + "; duplicate editions excluded",
    "popularity": "num_user_ratings",
    "story_themes": "user's bubble-map themes where the game is on the user's list (story_src=user), "
                    "else mapped from BGG theme tags and BGG War/Party categories (story_src=tags)",
    "n_games_total": n_all,
    "games": rows,
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

# ---- checks printed for the notes ----
print(f"shelf extras: {len(extra)} ({', '.join(extra.name)}); not in the tables: {sorted(missing_shelf) or 'none'}")
print(f"wrote {OUT.name}: {len(rows)} games, {OUT.stat().st_size / 1024:.0f} KB; "
      f"cut-off {top.num_user_ratings.iloc[:TOP_N].min()} ratings")
by_owned = set(g.sort_values("num_owned", ascending=False).head(TOP_N).bgg_id)
print(f"top {TOP_N} by ratings vs by owners: {len(ids & by_owned)} games in both")
print(f"no theme tag: {sum(1 for r in rows if not r['themes'])}, no mechanic: "
      f"{sum(1 for r in rows if not r['mechanics'])}")
print(f"weight median {top.game_weight.iloc[:TOP_N].median():.2f}; com_min != pub playtime: "
      f"{(top.com_min_playtime != top.mfg_playtime).sum()}; com_max != pub: "
      f"{(top.com_max_playtime != top.mfg_playtime).sum()}")

src = pd.Series([r["story_src"] for r in rows]).value_counts().to_dict()
cnt = pd.Series([x for r in rows for x in r["story_themes"]]).value_counts().to_dict()
print(f"box images: {sum(1 for r in rows if 'box' in r)} of {len(rows)}")
print(f"story themes: source {src}; none: {sum(1 for r in rows if not r['story_themes'])}; per theme {cnt}")

# Curated names from the storyboard gateway table must exist exactly in the data.
CURATED = {
    "Catan": (["Economic"], ["Dice Rolling", "Negotiation", "Network and Route Building", "Trading", "Variable Set-up"]),
    "Carcassonne": (["City Building", "Medieval"], ["Area Majority / Influence", "Map Addition", "Tile Placement"]),
    "Ticket to Ride": (["Trains"], ["End Game Bonuses", "Hand Management", "Network and Route Building", "Push Your Luck"]),
    "Pandemic": (["Medical"], ["Action Points", "Cooperative Game", "Hand Management", "Variable Player Powers"]),
    "Splendor": (["Economic"], ["Race", "Set Collection", "TableauBuilding"]),
    "Azul": (["Art"], ["Pattern Building", "Set Collection", "Tile Placement"]),
    "Codenames": (["Spies/Secret Agents"], ["Communication Limits", "Deduction", "Team-Based Game"]),
    "Sushi Go!": (["Food / Cooking"], ["Drafting", "Set Collection", "Simultaneous Action Selection"]),
    "Love Letter": (["Renaissance"], ["Deduction", "Hand Management", "Player Elimination", "Score-and-Reset Game"]),
}
all_t, all_m = set(themes.theme), set(mechs.mechanic)
by_name = {r["name"]: r for r in rows if not r.get("shelf_extra")}
for name, (ts, ms) in CURATED.items():
    r = by_name[name]
    bad = [x for x in ts if x not in all_t] + [x for x in ms if x not in all_m]
    not_on_game = [x for x in ts if x not in r["themes"]] + [x for x in ms if x not in r["mechanics"]]
    extra = [x for x in r["themes"] if x not in ts]
    print(f"{name} ({r['bgg_id']}): weight {r['weight']}, players {r['min_players']}-{r['max_players']} "
          f"best {r['best_players']}, time {r['playtime']}, pop #{r['pop_rank']}; "
          f"unknown names {bad or 'none'}; not tagged on game {not_on_game or 'none'}; "
          f"other theme tags {extra or 'none'}")
    for x in ts:
        print(f"   theme {x}: {sum(x in q['themes'] for q in rows)} of top {TOP_N}")
    for x in ms:
        print(f"   mech  {x}: {sum(x in q['mechanics'] for q in rows)} of top {TOP_N}")
