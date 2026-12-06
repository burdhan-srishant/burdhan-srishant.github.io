"""Build the static browser data from the canonical Python scoring engine."""
import json
from pathlib import Path

from simulator import BANDS, DEFAULT_WEIGHTS, rank_vendors

ROOT = Path(__file__).resolve().parent


def browser_data():
    vendors = json.loads((ROOT / "vendors.json").read_text(encoding="utf-8"))
    # Keep the Python tie-break order as a numeric index in the browser.
    alphabetical = rank_vendors(vendors, DEFAULT_WEIGHTS)
    alphabetical.sort(key=lambda row: row["name"].casefold())
    metrics_by_name = {vendor["name"].strip(): vendor for vendor in vendors}
    return {
        "criteria": list(BANDS),
        "weights": DEFAULT_WEIGHTS,
        "vendors": [
            {"name": row["name"], "tieOrder": index, "scores": row["scores"],
             "metrics": {key: metrics_by_name[row["name"]][key] for key in BANDS}}
            for index, row in enumerate(alphabetical)
        ],
    }


def render_data():
    return "export default " + json.dumps(browser_data(), ensure_ascii=False, indent=2) + ";\n"


if __name__ == "__main__":
    (ROOT / "vendor-data.mjs").write_text(render_data(), encoding="utf-8")
