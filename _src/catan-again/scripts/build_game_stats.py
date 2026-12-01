"""Build public/data/game-stats.json: the stats panel (section 5, "<game> has the following stats.") for
each of the nine gateway games. Same fields as the old site's catan-stats.json, plus designers and a
short description. Run from _src/catan-again with the Pudding Cup .venv python.

Sources: BGG 2021 (Kaggle threnjen v4: games.parquet, mechanics/themes long tables, designers_reduced.csv),
duplicates excluded; Reddit counts from _analysis/reddit/data/reddit_recommendations.csv (rec_comments);
descriptions from public/data/bubble-games.json (written for the bubble map).
owners_scale (1-10) is Claude's: owners as a share of the most-owned game's, rounded up to a tenth.
"""
import json
import math
import os
from pathlib import Path
import pandas as pd

D = Path.home() / 'Downloads/Pudding Cup/Data'
# Optional environment overrides (defaults = the 2021 build): PC_TABLES, PC_RAW (folder with
# designers_reduced.csv), PC_REDDIT, PC_OUT (folder with bubble-games.json, receives game-stats.json),
# PC_SOURCE_LABEL (start of the meta 'bgg' string).
P = Path(os.environ.get('PC_TABLES', D / 'threnjen_parquet'))
RAW = Path(os.environ.get('PC_RAW', D / 'boardgames_threnjen/datasets/threnjen/board-games-database-from-boardgamegeek/versions/4'))
REDDIT = os.environ.get('PC_REDDIT', '../../_analysis/reddit/data/reddit_recommendations.csv')
OUT = Path(os.environ.get('PC_OUT', 'public/data'))
LABEL = os.environ.get('PC_SOURCE_LABEL', 'BoardGameGeek data 2021 (Kaggle threnjen v4)')
GATEWAY = {13: 'catan', 822: 'carcassonne', 9209: 'ticket-to-ride', 30549: 'pandemic', 148228: 'splendor',
           230802: 'azul', 178900: 'codenames', 133473: 'sushi-go', 129622: 'love-letter'}

# Theme names cut short in the source table (display fix only).
THEME_FIX = {'Love / Romanc': 'Love / Romance'}

g = pd.read_parquet(P / 'games.parquet')
fl = pd.read_parquet(P / 'game_flags.parquet')
g = g[g.bgg_id.isin(fl.bgg_id[~fl.duplicate_edition])].copy()
g['bgg_rank'] = g.bayes_avg_rating.rank(ascending=False, method='min').astype(int)
g['owned_rank'] = g.num_owned.rank(ascending=False, method='min').astype(int)
max_owned = g.num_owned.max()
mech = pd.read_parquet(P / 'mechanics_long.parquet')
them = pd.read_parquet(P / 'themes_long.parquet')
des = pd.read_csv(RAW / 'designers_reduced.csv')
rec = pd.read_csv(REDDIT)
rec = rec.sort_values('rec_comments', ascending=False).reset_index(drop=True)
rec['rec_rank'] = rec.index + 1
bub = {b['bgg_id']: b for b in json.load(open(OUT / 'bubble-games.json', encoding='utf-8'))}

def col(df, name):
    return [c for c in df.columns if c != 'bgg_id'][0] if name not in df.columns else name

idcol = 'BGGId' if 'BGGId' in des.columns else des.columns[0]
out = {'meta': {'bgg': f'{LABEL}, {len(g):,} non-duplicate games',
                'reddit': 'r/boardgames recommendation threads, 2015 to Nov 2026; count = top-level comments naming the game',
                'owners_scale': 'Claude: ceil(10 x owners / most-owned game), 1-10'},
       'games': {}}
for i, key in GATEWAY.items():
    r = g[g.bgg_id == i].iloc[0]
    drow = des[des[idcol] == i]
    designers = [c for c in des.columns if c != idcol and not drow.empty and drow.iloc[0][c] == 1]
    rr = rec[rec.bgg_id == i].iloc[0]
    nn = lambda v: None if pd.isna(v) else (int(v) if float(v).is_integer() else float(v))
    out['games'][key] = {
        'bgg_id': i, 'name': bub[i]['name'], 'year_published': nn(r.year_published), 'designers': designers,
        'min_players': nn(r.min_players), 'max_players': nn(r.max_players), 'best_players': nn(r.best_players),
        'weight': round(float(r.game_weight), 2), 'mfg_playtime': nn(r.mfg_playtime),
        'com_min_playtime': nn(r.com_min_playtime), 'com_max_playtime': nn(r.com_max_playtime),
        'bgg_rank': int(r.bgg_rank), 'bayes_avg_rating': round(float(r.bayes_avg_rating), 2),
        'num_owned': int(r.num_owned), 'owned_rank': int(r.owned_rank),
        'owners_scale': max(1, math.ceil(10 * r.num_owned / max_owned)),
        'rec_comments': int(rr.rec_comments), 'rec_rank': int(rr.rec_rank),
        'mechanics': sorted(mech[mech.bgg_id == i].iloc[:, 1].tolist()),
        'themes': sorted(THEME_FIX.get(t, t) for t in them[them.bgg_id == i].iloc[:, 1].tolist()),
        'description': bub[i].get('description'), 'box': bub[i].get('box'), 'bgg_url': bub[i].get('bgg_url'),
    }
json.dump(out, open(OUT / 'game-stats.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for k, v in out['games'].items():
    print(k, v['year_published'], v['designers'], v['owners_scale'], v['rec_rank'], v['bgg_rank'], len(v['mechanics']), v['themes'])
