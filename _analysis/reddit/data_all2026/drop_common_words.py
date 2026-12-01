"""Drop one-word titles that are ordinary English words and over-match in Reddit comments
(the user's decision, 2026-12-01). Run after the matcher; rewrites the two CSVs in place."""
import pandas as pd
from pathlib import Path
DROP = {"Quest", "Earth", "Ink", "Golem", "Rise"}
H = Path(__file__).parent
for f, enc in (("reddit_recommendations.csv", "utf-8-sig"), ("names_reputable.csv", "utf-8")):
    d = pd.read_csv(H / f)
    keep = ~d.name.isin(DROP)
    print(f, "dropped", d[~keep][["bgg_id", "name"]].to_dict("records"))
    d[keep].to_csv(H / f, index=False, encoding=enc)
