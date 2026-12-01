import pandas as pd
def st(path, total_list):
    d = pd.read_csv(path).sort_values('rec_threads', ascending=False)
    t = d.rec_threads.sum(); cs = d.rec_threads.cumsum() / t
    o = dict(list_size=total_list, csv_rows=len(d), total=t, rec_comments=d.rec_comments.sum(),
             incl_replies=d.mention_threads_incl_replies.sum())
    for n in (10, 20, 30, 50, 100): o[f'top{n}'] = round(100 * d.rec_threads.head(n).sum() / t, 2)
    for s in (.5, .75, .9): o[f'X{int(s*100)}'] = int((cs < s).sum() + 1)
    o['zero_csv'] = int((d.rec_threads == 0).sum()); o['no_mention'] = int((d.mention_threads_incl_replies == 0).sum())
    o['lt5'] = int((d.rec_threads < 5).sum())
    o['top10_names'] = '; '.join(f'{r.name} {r.rec_threads:,}' for r in d.head(10).itertuples())
    return o, d
a, da = st('data/reddit_recommendations.csv', 2789)
b, db = st('data_2026/reddit_recommendations.csv', 3592)
c, dc = st('data_all2026/reddit_recommendations.csv', 4313)
for k in a: print(k, '|', a[k], '|', b[k], '|', c[k])
ia, ic = set(da.bgg_id), set(dc.bgg_id)
ent = dc[dc.bgg_id.isin(ic - ia)]; left = da[da.bgg_id.isin(ia - ic)]
print('entered', len(ent), 'left', len(left), 'median yr', ent.year_published.median())
print(ent.head(40)[['bgg_id','name','year_published','rec_threads']].to_string(index=False))
print(left[['bgg_id','name','year_published','rec_threads']].to_string(index=False))
ent[['bgg_id','name','year_published','rec_threads']].to_csv('data_all2026/entered.csv', index=False)
left[['bgg_id','name','year_published','rec_threads']].to_csv('data_all2026/left.csv', index=False)
print('post-2021 entered', (ent.year_published >= 2021).sum(), 'not in 2026-ids list', len(ent[~ent.bgg_id.isin(db.bgg_id)]))
