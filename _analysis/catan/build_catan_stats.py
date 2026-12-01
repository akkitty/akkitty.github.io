"""Build _src/board-games/static/data/catan-stats.json for the section 5 stat panel.

Every number is recomputed here from the BGG tables (2021 by default; see graphs/snapshot.py) (duplicate editions excluded) and the Reddit
recommendation counts. Run with the project venv: python -I build_catan_stats.py
"""
import json
from pathlib import Path
import sys
import pandas as pd

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE.parent / "graphs"))
from snapshot import TABLES as DATA, LAST_YEAR  # noqa: E402
REC = ROOT / "_analysis/reddit/data/reddit_recommendations.csv"
OUT = ROOT / "_src/board-games/static/data/catan-stats.json"
CATAN = 13

g = pd.read_parquet(DATA / "games.parquet")
fl = pd.read_parquet(DATA / "game_flags.parquet")
g = g.merge(fl[["bgg_id", "duplicate_edition"]], on="bgg_id", how="left")
g = g[g["duplicate_edition"] != True].copy()
N = len(g)
g["bgg_rank"] = g["bayes_avg_rating"].rank(ascending=False, method="min").astype(int)
g["rated_rank"] = g["num_user_ratings"].rank(ascending=False, method="min").astype(int)
g["owned_rank"] = g["num_owned"].rank(ascending=False, method="min").astype(int)

c = g[g.bgg_id == CATAN].iloc[0]
mech = pd.read_parquet(DATA / "mechanics_long.parquet")
themes = pd.read_parquet(DATA / "themes_long.parquet")
mechanics = mech.loc[mech.bgg_id == CATAN, "mechanic"].tolist()
theme_tags = themes.loc[themes.bgg_id == CATAN, "theme"].tolist()

rec = pd.read_csv(REC)
total = int(rec.rec_comments.sum())
rec["rec_rank"] = rec.rec_comments.rank(ascending=False, method="min").astype(int)
r = rec[rec.bgg_id == CATAN].iloc[0]

good = c.good_players
out = {
    "meta": {
        "bgg": f"BoardGameGeek data {LAST_YEAR}" + (" (Kaggle threnjen v4)" if LAST_YEAR == 2021 else "") + f", {N:,} non-duplicate games",
        "reddit": "r/boardgames recommendation threads, 2015 to Nov 2026; count = comments naming the game (once per comment)",
        "bgg_games": N,
        "reddit_games": len(rec),
        "total_rec_comments": total,
    },
    "name": c["name"],
    "year_published": int(c.year_published),
    "num_user_ratings": int(c.num_user_ratings),
    "rated_rank": int(c.rated_rank),
    "bgg_rank": int(c.bgg_rank),
    "bayes_avg_rating": round(float(c.bayes_avg_rating), 2),
    "avg_rating": round(float(c.avg_rating), 2),
    "weight": round(float(c.game_weight), 2),
    "num_weight_votes": int(c.num_weight_votes),
    "mfg_playtime": int(c.mfg_playtime),
    "com_min_playtime": int(c.com_min_playtime),
    "com_max_playtime": int(c.com_max_playtime),
    "min_players": int(c.min_players),
    "max_players": int(c.max_players),
    "best_players": int(c.best_players),
    "good_players": [int(x) for x in good] if good is not None else [],
    "num_owned": int(c.num_owned),
    "owned_rank": int(c.owned_rank),
    "mechanics": mechanics,
    "themes": theme_tags,
    "rec_rank": int(r.rec_rank),
    "rec_comments": int(r.rec_comments),
    "rec_share": round(float(r.rec_comments) / total, 5),
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
print(json.dumps(out, indent=1))
