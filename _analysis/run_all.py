"""Rebuild everything from a raw dataset: Parquet tables, then the analysis page.

Example:
  python -I run_all.py --raw "<folder with games.csv>" --name 2026 --last-year 2026 --source "Kaggle owner/dataset, version N"

Tables go to Pudding Cup/Data/threnjen_parquet_<name>, so older tables are kept.
"""
import argparse
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--raw", type=Path, required=True)
ap.add_argument("--name", required=True, help="short label for this snapshot, e.g. 2026")
ap.add_argument("--last-year", type=int, required=True, help="latest publication year to include")
ap.add_argument("--source", required=True, help="where the data came from, shown on the page")
ap.add_argument("--overwrite", action="store_true")
args = ap.parse_args()

out = Path.home() / "Downloads/Pudding Cup/Data" / f"threnjen_parquet_{args.name}"


def run(script, *extra):
    result = subprocess.run([sys.executable, "-I", str(HERE / script), *map(str, extra)])
    if result.returncode:
        sys.exit(f"Stopped: {script} failed.")


run("build_parquet.py", args.raw.resolve(), out, *(["--overwrite"] if args.overwrite else []))
run("build_flags.py", "--data", out, "--raw", args.raw.resolve(), "--last-year", args.last_year)  # the page needs the flags, so this runs first
run("build_eda_page.py", "--data", out, "--raw", args.raw.resolve(), "--last-year", args.last_year, "--source", args.source)
print("\nTables:", out, "\nPage:  ", HERE / "eda.html")
