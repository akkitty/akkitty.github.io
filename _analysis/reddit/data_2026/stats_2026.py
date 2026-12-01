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
for k in a: print(k, '|', a[k], '|', b[k])
ia, ib = set(da.bgg_id), set(db.bgg_id)
ent = db[db.bgg_id.isin(ib - ia)]; left = da[da.bgg_id.isin(ia - ib)]
print('entered', len(ent), 'left', len(left))
print('entered top 25:\n', ent.head(25)[['bgg_id','name','year_published','rec_threads']].to_string(index=False))
print('left:\n', left[['bgg_id','name','year_published','rec_threads']].head(25).to_string(index=False))
ent[['bgg_id','name','year_published','rec_threads']].to_csv('data_2026/entered.csv', index=False)
left[['bgg_id','name','year_published','rec_threads']].to_csv('data_2026/left.csv', index=False)
print('entered years', ent.year_published.describe().to_dict())
m = da.merge(db, on='bgg_id', suffixes=('_21','_26')); ch = m[m.rec_threads_21 != m.rec_threads_26]
print('common', len(m), 'changed counts', len(ch)); print(ch.assign(diff=ch.rec_threads_26-ch.rec_threads_21).sort_values('diff')[['name_21','name_26','rec_threads_21','rec_threads_26']].head(15).to_string())
print('renamed', m[m.name_21 != m.name_26][['name_21','name_26']].to_string())
