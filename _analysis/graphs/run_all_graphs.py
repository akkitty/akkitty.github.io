"""Run every graph script (with all documented variants) against one snapshot.

Set PC_TABLES, PC_RAW, PC_LAST_YEAR, PC_OUT (see snapshot.py); they pass through to each script.
Example: PC_OUT=out_2026 PC_LAST_YEAR=2026 PC_TABLES=... python -I run_all_graphs.py
Prints the files written to the output folder and any scripts that failed.
"""
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script folder off sys.path
from snapshot import OUT  # noqa: E402

HERE = Path(__file__).resolve().parent
RUNS = [
    ["mechanic_share_by_year.py"], ["mechanic_share_by_year.py", "--flagged"],
    ["mechanic_share_by_year.py", "--top10", "--flagged"],
    ["single_mechanic_by_year.py"],
    ["all_mechanics_by_year.py"], ["all_mechanics_by_year.py", "--themes"],
    ["selected_mechanics_top10.py"], ["mechanic_introductions.py"],
    ["theme_share_by_year.py"], ["theme_share_by_year.py", "--top10"],
    ["average_mechanics_by_year.py"], ["weight_by_year.py"], ["playtime_by_year.py"],
    ["ratings_per_game.py"], ["rating_distribution.py"], ["ratings_vs_bayes.py"],
    ["ratings_share_by_rank.py"], ["ratings_lorenz.py"], ["ratings_per_year_lorenz.py"],
    ["ratings_per_year_share_by_rank.py"], ["most_rated_games.py"], ["most_rated_per_year.py"],
    ["rating_graphs.py"], ["mechanic_pairs.py"], ["designer_by_year.py"],
]
listed = {r[0] for r in RUNS}
missing = sorted(p.name for p in HERE.glob("*.py")
                 if p.name not in listed | {"snapshot.py", "run_all_graphs.py"})
if missing:
    print("Not in RUNS (not run):", ", ".join(missing))

start = time.time()
failures = []
for run in RUNS:
    label = " ".join(run)
    res = subprocess.run([sys.executable, "-I", str(HERE / run[0]), *run[1:]], cwd=HERE,
                         capture_output=True, text=True, encoding="utf-8", errors="replace")
    print(("ok   " if res.returncode == 0 else "FAIL ") + label)
    if res.returncode:
        failures.append((label, res.stderr.strip().splitlines()[-1:] or ["?"]))

print(f"\nOutputs in {OUT}:")
for f in sorted(OUT.iterdir()):
    if f.suffix in (".png", ".csv") and f.stat().st_mtime >= start - 1:
        print("  " + f.name)
print(f"\nFailures: {len(failures)}")
for label, err in failures:
    print(f"  {label}: {err[0]}")
sys.exit(1 if failures else 0)
