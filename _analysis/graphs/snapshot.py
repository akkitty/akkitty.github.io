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
