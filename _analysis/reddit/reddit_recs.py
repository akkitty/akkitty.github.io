"""
Count how often each board game is RECOMMENDED on Reddit.

Pipeline (each stage resumable, writes to ./data/):
  1. posts     - find recommendation-request posts by title keywords
  2. comments  - download every comment on those posts
  3. match     - find game names in comments, count recommendations per game

Usage (put names.txt next to this script, one game name per line):
  pip install requests pandas wordfreq
  python reddit_recs.py                       # runs everything
  python reddit_recs.py --names games.csv --name-col Name   # or use a CSV

Output: reddit_recommendations.csv next to this script.
Safe to stop (Ctrl+C) and re-run: it picks up where it left off.

Data source: Arctic Shift (https://arctic-shift.photon-reddit.com), a free
archive of Reddit. Be polite: it's run by one person. For very large pulls,
use their monthly dumps instead.
"""
import argparse, json, os, re, time, unicodedata
from collections import defaultdict
from datetime import datetime, timezone

import requests

API = "https://arctic-shift.photon-reddit.com/api"
DATA = "data"
POSTS_FILE = os.path.join(DATA, "posts.jsonl")
COMMENTS_FILE = os.path.join(DATA, "comments.jsonl")

# ---- config: edit these ----------------------------------------------------
SUBREDDITS = ["boardgames"]
TITLE_KEYWORDS = [
    "recommend", "recommendation", "suggest", "suggestion",
    "what should i buy", "what to buy", "which game", "looking for a game",
    "looking for games", "games like", "first game", "gateway",
    "games for", "need a game", "help me choose", "help me pick",
]
START = "2015-01-01"          # how far back to go
END = None                    # None = now
# ---------------------------------------------------------------------------

session = requests.Session()
session.headers["User-Agent"] = "boardgame-rec-research/0.1"


def get(path, params):
    """GET with retry, rate-limit handling and back-off when the archive is busy."""
    for attempt in range(12):
        try:
            r = session.get(f"{API}{path}", params=params, timeout=90)
        except requests.RequestException as e:
            wait = min(2 ** attempt, 120)
            print(f"  network error ({type(e).__name__}); retry in {wait}s")
            time.sleep(wait)
            continue
        if r.status_code == 429:
            wait = float(r.headers.get("X-RateLimit-Reset", 10)) + 1
            print(f"  rate limited; sleeping {wait:.0f}s")
            time.sleep(wait)
            continue
        busy = r.status_code == 422 and ("timeout" in r.text.lower() or "timed out" in r.text.lower())
        if busy or r.status_code >= 500:
            wait = min(10 * (attempt + 1), 180)
            print(f"  archive busy ({r.status_code}); waiting {wait}s then retrying")
            time.sleep(wait)
            continue
        if r.status_code >= 400:
            print(f"  server said {r.status_code}: {r.text[:300]}")
        r.raise_for_status()
        return r.json()
    raise RuntimeError(f"archive kept failing for {path}")


def to_epoch(d):
    return int(datetime.fromisoformat(d).replace(tzinfo=timezone.utc).timestamp())


def read_jsonl(path):
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


# ---- stage 1: posts --------------------------------------------------------
CURSOR_FILE = os.path.join(DATA, "posts_cursor.txt")


def collect_posts():
    """
    Page through EVERY post in each subreddit by date and keep the ones whose
    title contains a keyword. (The archive's own title search refuses very
    active subreddits like r/boardgames, so the filtering happens here.)
    Resumable: the last date reached is saved in data/posts_cursor.txt.
    """
    os.makedirs(DATA, exist_ok=True)
    seen = {p["id"] for p in read_jsonl(POSTS_FILE)}
    cursors = {}
    if os.path.exists(CURSOR_FILE):
        with open(CURSOR_FILE) as f:
            cursors = json.load(f)
    fields = "id,title,selftext,created_utc,score,num_comments,subreddit"
    end = to_epoch(END) if END else int(time.time())

    with open(POSTS_FILE, "a", encoding="utf-8") as out:
        for sub in SUBREDDITS:
            after = cursors.get(sub, to_epoch(START))
            scanned = kept = 0
            WINDOW = 30 * 86400              # ask for at most 30 days at a time
            while after < end:
                window_end = min(after + WINDOW, end)
                params = {"subreddit": sub, "after": after, "before": window_end,
                          "sort": "asc", "limit": 100, "fields": fields}
                try:
                    batch = get("/posts/search", params).get("data") or []
                except RuntimeError as e:
                    print(f"  {e}; pausing 5 minutes, then continuing")
                    time.sleep(300)
                    continue
                if not batch:                 # nothing left in this window
                    after = window_end
                    cursors[sub] = after
                    with open(CURSOR_FILE, "w") as f:
                        json.dump(cursors, f)
                    continue
                for p in batch:
                    scanned += 1
                    t = (p.get("title") or "").lower()
                    if p["id"] in seen or (p.get("num_comments") or 0) == 0:
                        continue
                    if any(kw in t for kw in TITLE_KEYWORDS):
                        seen.add(p["id"])
                        out.write(json.dumps(p) + "\n")
                        kept += 1
                last = int(batch[-1]["created_utc"])
                after = last if last > after else after + 1
                out.flush()
                cursors[sub] = after
                with open(CURSOR_FILE, "w") as f:
                    json.dump(cursors, f)
                day = datetime.fromtimestamp(after, timezone.utc).strftime("%Y-%m-%d")
                print(f"r/{sub}: up to {day} | scanned {scanned:,} | "
                      f"recommendation threads {kept:,} (total {len(seen):,})")
                time.sleep(1.5)


# ---- stage 2: comments -----------------------------------------------------
def flatten(node, out):
    """Walk Arctic Shift's comment tree (Reddit-style nesting) into a flat list."""
    if isinstance(node, list):
        for x in node:
            flatten(x, out)
    elif isinstance(node, dict):
        d = node.get("data", node) if node.get("kind") in ("t1", "Listing", "more") or "data" in node else node
        if isinstance(d, dict) and "body" in d:
            out.append({k: d.get(k) for k in
                        ("id", "link_id", "parent_id", "body", "score", "author", "created_utc")})
        for v in (d.values() if isinstance(d, dict) else []):
            if isinstance(v, (list, dict)):
                flatten(v, out)


def collect_comments():
    posts = read_jsonl(POSTS_FILE)
    done = {c["link_id"] for c in read_jsonl(COMMENTS_FILE)}
    done = {x.replace("t3_", "") for x in done if x}
    todo = [p for p in posts if p["id"] not in done]
    print(f"{len(posts)} posts, {len(todo)} still need comments")

    with open(COMMENTS_FILE, "a", encoding="utf-8") as out:
        for i, p in enumerate(todo, 1):
            try:
                res = get("/comments/tree", {"link_id": p["id"], "limit": 25000})
            except RuntimeError as e:
                print(f"  {e}; pausing 5 minutes, will retry this thread on next run")
                time.sleep(300)
                continue
            rows = []
            flatten(res.get("data", res), rows)
            uniq = {r["id"]: r for r in rows if r.get("id")}
            if not uniq:  # mark as done even if empty, so we don't re-fetch
                uniq = {"_": {"id": None, "link_id": f"t3_{p['id']}", "body": "",
                              "parent_id": None, "score": 0}}
            for r in uniq.values():
                r["link_id"] = r.get("link_id") or f"t3_{p['id']}"
                out.write(json.dumps(r) + "\n")
            if i % 50 == 0:
                out.flush()
                print(f"  {i}/{len(todo)}")
            time.sleep(1.0)


# ---- stage 3: matching -----------------------------------------------------
def norm(text):
    """Lowercase and strip accents/odd letter variants, so 'RİNG' == 'ring'."""
    t = unicodedata.normalize("NFKD", text.casefold())
    return "".join(ch for ch in t if not unicodedata.combining(ch))


def build_matchers(names, aliases):
    """
    Two regexes:
      - safe names (multi-word or not a common English word): case-insensitive
      - ambiguous names ('Root', 'Azul', 'Coup', 'Risk'...): must be Capitalised
        exactly as written, and not the first word of a sentence
    """
    try:
        from wordfreq import zipf_frequency
        def common(w): return zipf_frequency(w.lower(), "en") >= 3.0
    except ImportError:
        print("wordfreq not installed: treating every single-word name as ambiguous")
        def common(w): return True

    canon = {}                      # surface form -> canonical name
    for n in names:
        canon[n] = n
        # "Catan: Cities & Knights" also matchable without punctuation quirks
        stripped = re.sub(r"\s*\(.*?\)\s*$", "", n).strip()
        if stripped and stripped not in canon:
            canon[stripped] = n
    for alias, n in aliases.items():
        canon[alias] = n

    safe, ambiguous = [], []
    for form in canon:
        if len(form) < 3:
            continue
        # one or two plain words, all of them common English words -> ambiguous
        plain = re.fullmatch(r"[A-Za-z']+( [A-Za-z']+)?", form) is not None
        (ambiguous if plain and all(common(w) for w in form.split()) else safe).append(form)

    def compile_(forms, flags):
        # prefix-tree regex (fast with thousands of names); longest match wins
        trie = {}
        for f in forms:
            t = trie
            for ch in f:
                t = t.setdefault(ch, {})
            t[""] = {}

        def to_re(t):
            alts = [re.escape(ch) + to_re(sub) for ch, sub in t.items() if ch]
            if not alts:
                return ""
            body = alts[0] if len(alts) == 1 else "(?:" + "|".join(alts) + ")"
            return "(?:" + body + ")?" if "" in t else body
        pat = r"(?<![\w])(" + to_re(trie) + r")(?![\w])"
        return re.compile(pat, flags) if forms else None

    safe_re = compile_(safe, re.IGNORECASE)
    amb_re = compile_(ambiguous, 0)
    lower_canon = {norm(k): v for k, v in canon.items()}
    return safe_re, amb_re, canon, lower_canon


def find_games(text, safe_re, amb_re, canon, lower_canon):
    # Collect matches from both regexes, then keep the longest non-overlapping
    # ones, so "Nottingham" inside "Sheriff of Nottingham" is not counted twice.
    spans = []
    if safe_re:
        for m in safe_re.finditer(text):
            g = lower_canon.get(norm(m.group(1)))
            if g:
                spans.append((m.start(), m.end(), g))
    if amb_re:
        for m in amb_re.finditer(text):
            before = text[:m.start()].rstrip()
            if before == "" or before[-1] in ".!?\n":   # sentence start: unreliable
                continue
            g = canon.get(m.group(1))
            if g:
                spans.append((m.start(), m.end(), g))
    spans.sort(key=lambda s: (s[0], s[0] - s[1]))
    found, end = set(), -1
    for a, b, g in spans:
        if a >= end:
            found.add(g)
            end = b
    return found


def load_names(path, name_col):
    """Accept a .txt (one name per line) or a .csv (use name_col)."""
    import pandas as pd
    if path.lower().endswith(".txt"):
        with open(path, encoding="utf-8-sig") as f:
            names = [l.strip() for l in f if l.strip()]
        return pd.DataFrame({"name": names}), "name"
    df = pd.read_csv(path)
    if name_col not in df.columns:
        raise SystemExit(f"Column '{name_col}' not found. Columns are: {list(df.columns)}")
    return df, name_col


def match(names_path, name_col, aliases_csv, out_path):
    import pandas as pd
    games, name_col = load_names(names_path, name_col)
    names = games[name_col].dropna().astype(str).str.strip().unique().tolist()
    aliases = {}
    if aliases_csv and os.path.exists(aliases_csv):
        a = pd.read_csv(aliases_csv)          # columns: alias,name
        aliases = dict(zip(a["alias"].astype(str), a["name"].astype(str)))
    safe_re, amb_re, canon, lower_canon = build_matchers(names, aliases)
    print(f"matching {len(names)} names ({len(aliases)} aliases)")

    posts = {p["id"]: p for p in read_jsonl(POSTS_FILE)}
    asked_about = {}                    # games named in the QUESTION itself
    asked_count = defaultdict(int)      # how often a game is the thing asked about
    for pid, p in posts.items():
        q = f"{p.get('title','')}\n{p.get('selftext','')}"
        asked_about[pid] = find_games(q, safe_re, amb_re, canon, lower_canon)
        for g in asked_about[pid]:
            asked_count[g] += 1

    rec_threads = defaultdict(set)      # top-level answers: thread ids
    rec_comments = defaultdict(int)     # top-level answers: comment count
    rec_upvotes = defaultdict(int)      # top-level answers: summed score
    any_threads = defaultdict(set)      # any comment incl. replies: thread ids
    any_comments = defaultdict(int)     # any comment incl. replies: count

    for c in read_jsonl(COMMENTS_FILE):
        body = c.get("body") or ""
        if not body or body in ("[deleted]", "[removed]"):
            continue
        pid = (c.get("link_id") or "").replace("t3_", "")
        top_level = (c.get("parent_id") or "").startswith("t3_")
        for g in find_games(body, safe_re, amb_re, canon, lower_canon):
            # "I love Catan, what else?" -> Catan in answers isn't a recommendation
            if g in asked_about.get(pid, ()):
                continue
            any_threads[g].add(pid)
            any_comments[g] += 1
            if top_level:
                rec_threads[g].add(pid)
                rec_comments[g] += 1
                rec_upvotes[g] += max(int(c.get("score") or 0), 0)

    def col(d, g, size=False):
        v = d.get(g)
        if v is None:
            return 0
        return len(v) if size else v

    out = games.copy()
    key = out[name_col].astype(str).str.strip()
    out["rec_threads"] = [col(rec_threads, g, True) for g in key]
    out["rec_comments"] = [col(rec_comments, g) for g in key]
    out["rec_upvotes"] = [col(rec_upvotes, g) for g in key]
    out["mention_threads_incl_replies"] = [col(any_threads, g, True) for g in key]
    out["mention_comments_incl_replies"] = [col(any_comments, g) for g in key]
    out["times_asked_about"] = [col(asked_count, g) for g in key]
    out = out.sort_values("rec_threads", ascending=False)
    out.to_csv(out_path, index=False, encoding="utf-8-sig")   # utf-8-sig opens cleanly in Excel

    show = [name_col, "rec_threads", "rec_comments", "rec_upvotes", "times_asked_about"]
    print(out[show].head(30).to_string(index=False))
    print(f"\n{len(posts)} recommendation threads scanned")
    print(f"saved -> {os.path.abspath(out_path)}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Count board game recommendations on Reddit")
    ap.add_argument("stage", nargs="?", default="all",
                    choices=["all", "posts", "comments", "match"],
                    help="default 'all' runs every stage in order")
    ap.add_argument("--names", "--games", dest="names", default="names.txt",
                    help="names.txt (one per line) or a CSV (default: names.txt)")
    ap.add_argument("--name-col", default="name", help="column with names, if a CSV")
    ap.add_argument("--aliases", default="aliases.csv",
                    help="optional CSV with columns alias,name (e.g. TTR,Ticket to Ride)")
    ap.add_argument("--out", default="reddit_recommendations.csv")
    ap.add_argument("--data", default=DATA, help="folder holding posts.jsonl and comments.jsonl")
    a = ap.parse_args()
    DATA = a.data
    POSTS_FILE = os.path.join(DATA, "posts.jsonl")
    COMMENTS_FILE = os.path.join(DATA, "comments.jsonl")
    CURSOR_FILE = os.path.join(DATA, "posts_cursor.txt")

    # run from the script's own folder, so double-clicking / any cwd works
    os.chdir(os.path.dirname(os.path.abspath(__file__)))

    if a.stage in ("all", "match") and not os.path.exists(a.names):
        raise SystemExit(f"Can't find '{a.names}' in {os.getcwd()}")
    if a.stage in ("all", "posts"):
        print("== 1/3 finding recommendation threads ==")
        collect_posts()
    if a.stage in ("all", "comments"):
        print("== 2/3 downloading comments ==")
        collect_comments()
    if a.stage in ("all", "match"):
        print("== 3/3 counting mentions ==")
        match(a.names, a.name_col, a.aliases, a.out)
