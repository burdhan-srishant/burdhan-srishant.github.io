"""Rank synthetic vendor proposals on a shared, explainable 0–100 scale."""
from collections.abc import Mapping
from math import isfinite

DEFAULT_WEIGHTS = {"cost": 30, "reliability": 30, "security": 25, "effort": 15}
# Each pair maps to (0 points, 100 points), in the criterion's native units.
BANDS = {
    "cost": (160_000, 40_000),  # annual USD
    "reliability": (98, 100),   # uptime percent
    "security": (0, 100),      # checklist percent
    "effort": (24, 4),         # implementation weeks
}


def _number(value, label):
    if not isinstance(value, (int, float)) or isinstance(value, bool):
        raise ValueError(f"{label} must be a finite number")
    try:
        result = float(value)
    except OverflowError as error:
        raise ValueError(f"{label} must be a finite number") from error
    if not isfinite(result):
        raise ValueError(f"{label} must be a finite number")
    return result


def rank_vendors(vendors, weights=None):
    """Return ranked rows with raw-metric scores and weighted contributions."""
    weights = DEFAULT_WEIGHTS if weights is None else weights
    if not isinstance(weights, Mapping) or weights.keys() != BANDS.keys():
        raise ValueError("Supply one weight for each criterion")
    amounts = {key: _number(value, key) for key, value in weights.items()}
    largest = max(amounts.values())
    if min(amounts.values()) < 0 or largest == 0:
        raise ValueError("Weights must be nonnegative and at least one must be positive")
    scaled = {key: value / largest for key, value in amounts.items()}
    total = sum(scaled.values())
    shares = {key: value / total for key, value in scaled.items()}

    rows = []
    names = set()
    for vendor in vendors:
        if not isinstance(vendor, Mapping) or not isinstance(vendor.get("name"), str):
            raise ValueError("Each vendor must have a name")
        name = vendor["name"].strip()
        if not name or name.casefold() in names:
            raise ValueError("Vendor names must be nonempty and unique")
        names.add(name.casefold())
        scores = {}
        for key, (zero, full) in BANDS.items():
            metric = _number(vendor.get(key), f"{name}: {key}")
            if metric < 0 or (key in {"security", "reliability"} and metric > 100):
                raise ValueError(f"{name}: {key} is outside its valid range")
            scores[key] = 100 * max(0, min(1, (metric - zero) / (full - zero)))
        contributions = {key: scores[key] * shares[key] for key in BANDS}
        rows.append({"name": name, "scores": scores, "contributions": contributions,
                     "total": sum(contributions.values())})
    return sorted(rows, key=lambda row: (-row["total"], row["name"].casefold()))
