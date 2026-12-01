import pandas as pd, sys
p = sys.argv[1]; out = sys.argv[2]
g = pd.read_parquet(p + '/games.parquet'); f = pd.read_parquet(p + '/game_flags.parquet')
g = g[~(g.year_published > 2026)]
d = g.merge(f[['bgg_id', 'duplicate_edition']], on='bgg_id')
nd = d[~d.duplicate_edition.astype(bool)]
med = nd.bayes_avg_rating.median()
r = nd[(nd.num_user_ratings > 1000) & (nd.bayes_avg_rating >= med)].copy()
print('nondup', len(nd), 'median', med, 'reputable', len(r))
r['name'] = r['name'].astype(str).str.strip()
r = r[r.name != 'Medium']
dups = r[r.name.duplicated(keep=False)].sort_values(['name', 'num_user_ratings'], ascending=[True, False])
print(dups[['bgg_id', 'name', 'year_published', 'num_user_ratings']].to_string())
r = r.sort_values('num_user_ratings', ascending=False).drop_duplicates('name')
r = r.sort_values('bgg_id')[['bgg_id', 'name', 'year_published']]
r['year_published'] = r['year_published'].astype('Int64')
r.to_csv(out, index=False); print('written', len(r))
