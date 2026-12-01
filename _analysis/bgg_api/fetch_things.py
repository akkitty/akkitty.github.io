"""Polite, resumable downloader for BoardGameGeek XML API2 `thing` data (with stats).

Usage:
  python -I fetch_things.py --ids-csv games.csv --id-col BGGId --token-file TOKEN.txt \
      --out OUTDIR [--batch 20] [--delay 5] [--max-batches N]

Raw XML for each batch is saved to OUTDIR/raw/batch_<firstid>.xml. Re-running skips
batches already saved and valid. Progress -> OUTDIR/fetch_log.txt; at the end
OUTDIR/missing_ids.txt lists requested IDs the API did not return.
The token is read at runtime and never logged.
"""
import argparse
import csv
import datetime as dt
import email.utils
import os
import sys
import time
import xml.etree.ElementTree as ET

import requests

API = "https://boardgamegeek.com/xmlapi2/thing"
UA = "boardgame-data-analysis/1.0 (+python-requests; polite batch fetcher)"


def log(fh, msg):
    line = f"{dt.datetime.now().isoformat(timespec='seconds')} {msg}"
    print(line, flush=True)
    fh.write(line + "\n")
    fh.flush()


def read_ids(path, col):
    ids = []
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            v = (row.get(col) or "").strip()
            if v.isdigit():
                ids.append(int(v))
    return sorted(set(ids))


def parse_items(data):
    """Return set of item ids if data is well-formed <items> XML, else None."""
    try:
        root = ET.fromstring(data)
    except ET.ParseError:
        return None
    if root.tag != "items":
        return None
    return {int(i.get("id")) for i in root.findall("item") if (i.get("id") or "").isdigit()}


def retry_after(resp):
    v = resp.headers.get("Retry-After")
    if not v:
        return None
    if v.strip().isdigit():
        return int(v)
    try:
        return max(0, (email.utils.parsedate_to_datetime(v) - dt.datetime.now(dt.timezone.utc)).total_seconds())
    except Exception:
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids-csv", required=True)
    ap.add_argument("--id-col", default="BGGId")
    ap.add_argument("--token-file", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--batch", type=int, default=20)
    ap.add_argument("--delay", type=float, default=5.0, help="min seconds between requests")
    ap.add_argument("--backoff-start", type=float, default=30.0)
    ap.add_argument("--backoff-cap", type=float, default=600.0)
    ap.add_argument("--max-retries", type=int, default=12)
    ap.add_argument("--max-batches", type=int, default=0, help="stop after N fetched batches (0=all)")
    a = ap.parse_args()
    a.batch = min(a.batch, 20)

    with open(a.token_file, encoding="utf-8") as f:
        token = f.read().strip()
    raw = os.path.join(a.out, "raw")
    os.makedirs(raw, exist_ok=True)
    ids = read_ids(a.ids_csv, a.id_col)
    batches = [ids[i:i + a.batch] for i in range(0, len(ids), a.batch)]

    s = requests.Session()
    s.headers.update({"User-Agent": UA, "Authorization": f"Bearer {token}", "Accept": "application/xml"})
    s.mount("https://", requests.adapters.HTTPAdapter(pool_connections=1, pool_maxsize=1, max_retries=0))

    logf = open(os.path.join(a.out, "fetch_log.txt"), "a", encoding="utf-8")
    log(logf, f"start: {len(ids)} ids, {len(batches)} batches, delay={a.delay}s")
    returned, last_req, fetched = set(), 0.0, 0
    for n, b in enumerate(batches, 1):
        path = os.path.join(raw, f"batch_{b[0]}.xml")
        if os.path.exists(path):
            with open(path, "rb") as f:
                got = parse_items(f.read())
            if got is not None:
                returned |= got
                continue
        if a.max_batches and fetched >= a.max_batches:
            log(logf, f"max-batches reached; stopping at batch {n}")
            break
        wait = a.backoff_start
        for attempt in range(1, a.max_retries + 1):
            gap = a.delay - (time.time() - last_req)
            if gap > 0:
                time.sleep(gap)
            last_req = time.time()
            try:
                r = s.get(API, params={"id": ",".join(map(str, b)), "stats": 1}, timeout=60)
                status = r.status_code
            except requests.RequestException as e:
                r, status = None, f"error {type(e).__name__}"
            if r is not None and status == 200:
                got = parse_items(r.content)
                if got is not None:
                    tmp = path + ".tmp"
                    with open(tmp, "wb") as f:
                        f.write(r.content)
                    os.replace(tmp, path)
                    returned |= got
                    fetched += 1
                    log(logf, f"batch {n}/{len(batches)} first={b[0]} ok items={len(got)}/{len(b)}")
                    break
                status = "200 but invalid XML"
            if r is not None and status in (401, 403):
                log(logf, f"batch {n} HTTP {status}: auth/forbidden - aborting")
                sys.exit(2)
            ra = retry_after(r) if r is not None else None
            sleep_for = min(a.backoff_cap, max(wait, ra or 0))
            log(logf, f"batch {n} first={b[0]} attempt {attempt}: {status}; sleeping {sleep_for:.0f}s")
            time.sleep(sleep_for)
            wait = min(a.backoff_cap, wait * 2)
        else:
            log(logf, f"batch {n} first={b[0]} FAILED after {a.max_retries} attempts; will retry next run")

    missing = [i for i in ids if i not in returned]
    with open(os.path.join(a.out, "missing_ids.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(map(str, missing)) + ("\n" if missing else ""))
    log(logf, f"done: returned={len(returned)} missing={len(missing)} (missing includes unfetched batches)")


if __name__ == "__main__":
    main()
