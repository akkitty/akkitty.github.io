"""Build _src/board-games/static/data/gateway-graphs.json for the two section 4 charts.

Optional environment overrides (defaults = the 2021 build): PC_TABLES (parquet folder), PC_REDDIT
(reddit_recommendations.csv), PC_OUT (output folder), PC_SOURCE_LABEL (start of the meta "bgg" string).
"""
import json
import os
from pathlib import Path
import pandas as pd

HERE = Path(__file__).resolve().parent
DATA = Path(os.environ.get("PC_TABLES", Path.home() / "Downloads/Pudding Cup/Data/threnjen_parquet"))
OUT = Path(os.environ.get("PC_OUT", HERE.parents[1] / "_src/board-games/static/data")) / "gateway-graphs.json"
REDDIT = Path(os.environ.get("PC_REDDIT", HERE / "data/reddit_recommendations.csv"))
LABEL = os.environ.get("PC_SOURCE_LABEL", "BoardGameGeek data 2021 (Kaggle threnjen v4)")

# Ticket to Ride is plain TtR (9209), not Europe (14996): user decision 2026-11-29,
# because Reddit posts almost always say just "Ticket to Ride".
GATEWAY = {13: "Catan", 822: "Carcassonne", 9209: "Ticket to Ride", 30549: "Pandemic",
           148228: "Splendor", 230802: "Azul", 178900: "Codenames", 133473: "Sushi Go!",
           129622: "Love Letter"}
# Highlighted in graph 1 and carried into graph 2: the top 6 by recommendations (user feedback 2026-11-29).
HIGHLIGHT = [13, 9209, 30549, 822, 178900, 230802]

rec = pd.read_csv(REDDIT)
g = pd.read_parquet(DATA / "games.parquet")
fl = pd.read_parquet(DATA / "game_flags.parquet")
g = g.merge(fl[["bgg_id", "duplicate_edition"]], on="bgg_id", how="left")
g = g[g["duplicate_edition"] != True].copy()
N = len(g)
g["bgg_rank"] = g["bayes_avg_rating"].rank(ascending=False, method="min").astype(int)
g["rated_rank"] = g["num_user_ratings"].rank(ascending=False, method="min").astype(int)

for i, n in GATEWAY.items():
    row = g[g.bgg_id == i]
    print(i, n, "->", row.name.tolist(), "in CSV:", i in set(rec.bgg_id))

total = int(rec.rec_comments.sum())
rec["rec_rank"] = rec.rec_comments.rank(ascending=False, method="min").astype(int)
rec = rec.merge(g[["bgg_id", "bgg_rank", "bayes_avg_rating", "num_user_ratings", "rated_rank"]], on="bgg_id", how="left")
rec["share"] = (rec.rec_comments / total).round(5)
rec = rec.sort_values(["rec_rank", "name"])

def rb(r, extra=()):
    d = {"bgg_id": int(r.bgg_id), "name": r["name"], "rec_rank": int(r.rec_rank),
         "rec_comments": int(r.rec_comments), "share": float(r.share),
         "bgg_rank": None if pd.isna(r.bgg_rank) else int(r.bgg_rank),
         "bayes_avg_rating": None if pd.isna(r.bayes_avg_rating) else round(float(r.bayes_avg_rating), 3)}
    for e in extra:
        d[e] = int(r[e])
    return d

top = [dict(rb(r), gateway=int(r.bgg_id) in GATEWAY) for _, r in rec.head(25).iterrows()]
gw = [rb(r, ("num_user_ratings", "rated_rank")) for _, r in rec[rec.bgg_id.isin(GATEWAY)].iterrows()]
recrank = dict(zip(rec.bgg_id.astype(int), rec.rec_rank.astype(int)))
bgg_top = []
for _, r in g.sort_values(["bgg_rank", "name"]).head(10).iterrows():
    d = {"bgg_id": int(r.bgg_id), "name": r["name"], "bgg_rank": int(r.bgg_rank),
         "bayes_avg_rating": round(float(r.bayes_avg_rating), 3)}
    if int(r.bgg_id) in recrank:
        d["rec_rank"] = recrank[int(r.bgg_id)]
    bgg_top.append(d)
hl = rec[rec.bgg_id.isin(HIGHLIGHT)].sort_values("rec_rank")
assert len(hl) == len(HIGHLIGHT)
highlight = [{"bgg_id": int(r.bgg_id), "name": r["name"], "rec_rank": int(r.rec_rank),
              "bgg_rank": int(r.bgg_rank), "bayes_avg_rating": round(float(r.bayes_avg_rating), 3)}
             for _, r in hl.iterrows()]
# Graph 2 context (user feedback 2026-11-29: "a game on either side of the highlighted ones"):
# for each highlighted game, every game at the next BGG rank above and below it (ties: all of them,
# e.g. two games share rank 430 above Catan 432). A single rank between two shown ranks is filled in,
# so close highlights (Codenames 103, Pandemic 107) read as one run instead of a "…" for one game.
ranks = sorted(g.bgg_rank.unique())
shown = set()
top_ids = {d["bgg_id"] for d in bgg_top}
shown |= {int(r) for r in g[g.bgg_id.isin(top_ids)].bgg_rank}
for h in highlight:
    i = ranks.index(h["bgg_rank"])
    shown |= {int(ranks[j]) for j in (i - 1, i, i + 1) if 0 <= j < len(ranks)}
srt = sorted(shown)
for a, b in zip(srt, srt[1:]):
    between = [r for r in ranks if a < r < b]
    if len(between) == 1:
        shown.add(int(between[0]))
hl_ids = {h["bgg_id"] for h in highlight}
bgg_context = []
for _, r in g[g.bgg_rank.isin(shown) & ~g.bgg_id.isin(top_ids | hl_ids)].sort_values(["bgg_rank", "name"]).iterrows():
    d = {"bgg_id": int(r.bgg_id), "name": r["name"], "bgg_rank": int(r.bgg_rank),
         "bayes_avg_rating": round(float(r.bayes_avg_rating), 3)}
    if int(r.bgg_id) in recrank:
        d["rec_rank"] = recrank[int(r.bgg_id)]
    bgg_context.append(d)

out = {"meta": {
    "reddit": "r/boardgames recommendation threads, 2015 to Nov 2026; count = comments naming the game (once per comment)",
    "bgg": f"{LABEL}; rank by Bayesian average among {N:,} non-duplicate games",
    "bgg_games": N, "reputable_games": len(rec), "total_rec_comments": total},
    "recommended": top, "gateway": gw, "bgg_top": bgg_top, "highlight": highlight,
    "bgg_context": bgg_context}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
print(N, len(rec), total)
for r in gw: print(r)
for r in top[:10]: print(r)
print("BGG top 10"); [print(r) for r in bgg_top]
print("highlight"); [print(r) for r in highlight]
print("BGG context"); [print(r) for r in bgg_context]
