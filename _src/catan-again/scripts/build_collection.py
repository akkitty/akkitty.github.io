"""Build public/data/collection.json from the user's BGG collection export (collection.csv).

Keeps only the game id and name (the export also holds private fields such as price paid: never copied).
Counts standalone games only (no expansions), each BGG id once (Wingspan is listed twice).
"played": NOT real data. The user's instruction (2026-11-30): approximate the games played with friends
as a random 50%, always including Catan. Fixed seed so the page doesn't change between builds.
Usage: python scripts/build_collection.py <path to collection.csv>
"""
import csv
import json
import random
import sys

rows = [r for r in csv.DictReader(open(sys.argv[1], encoding='utf-8')) if r['itemtype'] == 'standalone']
games = {}
for r in rows:
    games.setdefault(int(r['objectid']), r['objectname'])
ids = sorted(games)
rng = random.Random(2026)
others = [i for i in ids if i != 13]
played = {13} | set(rng.sample(others, len(ids) // 2 - 1))
out = {
    'meta': {'games': len(ids), 'played_note': 'approximation: random 50% of the collection, Catan always included (user, 2026-11-30)'},
    'games': [{'bgg_id': i, 'name': games[i], 'played': i in played} for i in ids],
}
json.dump(out, open('public/data/collection.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(ids), 'games,', len(played), 'played:', sorted(games[i] for i in played))
