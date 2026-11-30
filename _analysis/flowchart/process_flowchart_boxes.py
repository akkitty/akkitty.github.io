"""Box thumbnails for the flowchart's picks and opposites, with the same settings as the bubble map's.

Runs _src/board-games/scripts/process_box_images.py (160 px long side, WebP q78, metadata dropped) on a
folder of downloads named <bgg_id>.<ext>, but for the ids in picks_needing_images.json (written by
`node enumerate_outcomes.mjs all`) instead of bubble-games.json. Ids that already have a file in
static/images/boxes are skipped, so existing images are never overwritten.

Usage (project venv):
    python -I process_flowchart_boxes.py <downloads_dir> <scratch_dir>
<scratch_dir> gets a temporary id list; delete it afterwards with the downloads.
"""
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1] / "_src/board-games"
SCRIPT = SITE / "scripts/process_box_images.py"


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    downloads, scratch = Path(sys.argv[1]), Path(sys.argv[2])
    spec = importlib.util.spec_from_file_location("process_box_images", SCRIPT)
    pbi = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(pbi)

    ids = json.loads((HERE / "picks_needing_images.json").read_text(encoding="utf-8"))
    have = {int(f.stem) for f in pbi.OUT_DIR.glob("*.webp") if f.stem.isdigit()}
    new = [i for i in ids if i not in have]
    print(f"{len(ids)} picks/opposites, {len(ids) - len(new)} already have a box, {len(new)} to process")
    wanted = scratch / "flowchart_box_ids.json"
    wanted.write_text(json.dumps([{"bgg_id": i} for i in new]), encoding="utf-8")
    pbi.GAMES = wanted
    sys.argv = [sys.argv[0], str(downloads)]
    pbi.main()


if __name__ == "__main__":
    main()
