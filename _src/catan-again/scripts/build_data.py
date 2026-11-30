"""Build public/data/reddit-mentions.json for section 2 (Reddit findings).

Input: ../../_analysis/reddit/data/reddit_recommendations.csv (rec_comments = top-level comments naming
the game, once per comment) and public/data/gateway-graphs.json (BGG rank per game).
Run from _src/catan-again with the Pudding Cup .venv python.
"""
import json
from pathlib import Path
import pandas as pd

DATA = Path.home() / 'Downloads/Pudding Cup/Data/threnjen_parquet'

d = pd.read_csv('../../_analysis/reddit/data/reddit_recommendations.csv')
d = d.sort_values('rec_comments', ascending=False).reset_index(drop=True)
total = int(d.rec_comments.sum())
cum = d.rec_comments.cumsum() / total
half = int((cum >= 0.5).idxmax()) + 1

g = json.load(open('public/data/gateway-graphs.json', encoding='utf-8'))
# BGG rank: Bayesian average rank among non-duplicate games (same rule as build_gateway_graphs.py)
bg = pd.read_parquet(DATA / 'games.parquet')
fl = pd.read_parquet(DATA / 'game_flags.parquet')
bg = bg[bg.bgg_id.isin(fl.bgg_id[~fl.duplicate_edition])].copy()
bg['bgg_rank'] = bg.bayes_avg_rating.rank(ascending=False, method='min').astype(int)
rank = dict(zip(bg.bgg_id, bg.bgg_rank))

top = []
for i, r in d.head(30).iterrows():
    top.append({'bgg_id': int(r.bgg_id), 'name': r['name'], 'mentions': int(r.rec_comments),
                'rec_rank': i + 1, 'bgg_rank': int(rank[int(r.bgg_id)]) if int(r.bgg_id) in rank else None})

out = {
    'meta': {**g['meta'], 'games': len(d), 'total_mentions': total,
             'half_games': half, 'half_share_of_games': round(half / len(d), 4)},
    # mentions per game, most mentioned first (all games, for the curve)
    'mentions': [int(x) for x in d.rec_comments],
    'top': top,
    'bgg_top': g['bgg_top'],
}
json.dump(out, open('public/data/reddit-mentions.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(out['meta'], sum(1 for t in top if t['bgg_rank'] is None), 'top games without a BGG rank')
