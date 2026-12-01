"""Which data snapshot the graph scripts read, and where they write.

Environment variables (all optional; the defaults reproduce the 2021 outputs):
  PC_TABLES     folder with games.parquet, game_flags.parquet, mechanics_long.parquet, ...
  PC_RAW        folder with the raw threnjen CSVs (games.csv, designers_reduced.csv, ...)
  PC_LAST_YEAR  last year in the data, used for ratings per year and labels (default 2021)
  PC_OUT        folder for PNG and CSV outputs (default: this graphs folder)
"""
import os
from pathlib import Path

_DATA = Path.home() / "Downloads/Pudding Cup/Data"
TABLES = Path(os.environ.get("PC_TABLES") or _DATA / "threnjen_parquet")
RAW = Path(os.environ.get("PC_RAW") or _DATA / "boardgames_threnjen/datasets/threnjen/board-games-database-from-boardgamegeek/versions/4")
LAST_YEAR = int(os.environ.get("PC_LAST_YEAR") or 2021)
OUT = Path(os.environ.get("PC_OUT") or Path(__file__).resolve().parent)
OUT.mkdir(parents=True, exist_ok=True)
# Last year drawn on year-by-year graphs. The 2026 snapshot re-fetches only the games of the 2021
# dataset, so years after 2021 hold a handful of re-dated games, not a real release count; plotting
# them would show a false collapse. Ratings per year still divide by LAST_YEAR.
PLOT_LAST_YEAR = int(os.environ.get("PC_PLOT_LAST_YEAR") or min(LAST_YEAR, 2021))
# Games dated after LAST_YEAR (announced, not yet released) are dropped from every graph.
MAX_YEAR = LAST_YEAR
# First year whose numbers are not settled (newest games still gathering ratings, or a year in
# progress). Off by default; set PC_INCOMPLETE_FROM (e.g. 2025) to shade those years on year charts.
INCOMPLETE_FROM = int(os.environ["PC_INCOMPLETE_FROM"]) if os.environ.get("PC_INCOMPLETE_FROM") else None


def drop_future(games):
    """Leave out games published after MAX_YEAR; games with no year stay."""
    return games[games.year_published.isna() | (games.year_published <= MAX_YEAR)]


def mark_incomplete(ax, note=True):
    """Shade incomplete years, dash the last line segment, fade bars in those years, add a note."""
    if INCOMPLETE_FROM is None or INCOMPLETE_FROM > PLOT_LAST_YEAR:
        return
    import numpy as np
    from matplotlib.patches import Rectangle
    a, b = INCOMPLETE_FROM, PLOT_LAST_YEAR
    for line in list(ax.get_lines()):
        x = np.asarray(line.get_xdata(), dtype=float)
        y = np.asarray(line.get_ydata(), dtype=float)
        if len(x) < 3 or x[-1] != b or not np.all(np.diff(x) > 0):
            continue
        keep = x <= b - 1
        line.set_data(x[keep], y[keep])
        ax.plot(x[~keep | (x == b - 1)], y[~keep | (x == b - 1)], color=line.get_color(), lw=line.get_linewidth(),
                ls=(0, (2, 2)), alpha=0.5, marker=line.get_marker() if line.get_marker() not in (None, "None", "") else "o",
                ms=max(line.get_markersize(), 5), zorder=line.get_zorder())
    for p in ax.patches:
        if isinstance(p, Rectangle) and a - 0.5 <= p.get_x() + p.get_width() / 2 <= b + 0.5:
            p.set_alpha(0.4)
            p.set_hatch("//")
    ax.axvspan(a - 0.5, b + 0.5, color="#8a8a8a", alpha=0.12, lw=0, zorder=0)
    if note:
        ax.text(1.0, 1.005, f"Shaded: {a} still gathering ratings; {b} is a year in progress.\n"
                f"Don't read a {b} change as real.", transform=ax.transAxes, ha="right", va="bottom",
                fontsize=9, color="#666666", style="italic", zorder=10)
