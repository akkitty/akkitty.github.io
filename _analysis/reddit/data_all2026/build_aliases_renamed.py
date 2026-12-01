import pandas as pd, re
o = pd.read_csv('data/names_reputable.csv'); n = pd.read_csv('data_all2026/names_reputable.csv')
m = o.merge(n, on='bgg_id', suffixes=('_21', '_26'))
m = m[m.name_21.str.strip() != m.name_26.str.strip()]
cur = set(n.name.str.strip()) | {re.sub(r"\s*\(.*?\)\s*$", "", x).strip() for x in n.name}
old_alias = set(pd.read_csv('data/aliases.csv').alias)
skip = m[m.name_21.isin(cur) | m.name_21.isin(old_alias)]
print('skipped (old name is a current name/alias of another game):'); print(skip[['bgg_id','name_21','name_26']].to_string(index=False))
a = m[~m.index.isin(skip.index)].rename(columns={'name_21': 'alias', 'name_26': 'name'})[['alias', 'name', 'bgg_id']]
a.to_csv('data_all2026/aliases_renamed.csv', index=False); print('aliases', len(a))
pd.concat([pd.read_csv('data/aliases.csv'), a]).to_csv('data_all2026/aliases_combined.csv', index=False)
