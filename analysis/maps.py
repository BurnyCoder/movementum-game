"""
Experiment 4: map-based search against random search and hill climbing. Rules: reports/preregistration.md, "Experiment 4".
QD-score: the sum of the scores of all filled cells (Pugh, Soros and Stanley 2016, https://doi.org/10.3389/frobt.2016.00040).
"""
import numpy as np

from data import lines, percentiles, read

MINE, OTHERS = "map-elites", ("random", "hill climbing")


def difference(x, y, rng, samples=10000):
    """Difference of the medians, with an interval from drawing seeds with repeats. Both methods had the same blocks in the same seed, so seeds are drawn together."""
    pick = rng.integers(0, len(x), (samples, len(x)))
    return {"difference": float(np.median(x) - np.median(y)), "interval": percentiles(np.median(x[pick], axis=1) - np.median(y[pick], axis=1))}


def analyse(folder="map", seed=1):
    drawn = read(f"{folder}/drawn.json")
    if not drawn:
        return None
    seeds = range(1, drawn["seeds"] + 1)
    runs = list(lines(f"{folder}/runs.jsonl", [f"{m}|{s}" for m in drawn["methods"] for s in seeds]).values())
    of = lambda method, what: np.array([next(r[what] for r in runs if r["method"] == method and r["seed"] == s) for s in seeds])
    rng = np.random.default_rng(seed)
    out = {"seeds": len(seeds), "pool": drawn["pool"], "badges in the pool": drawn["badges"], "methods": {m: {w: {"median": float(np.median(of(m, w))), "quartiles": [float(q) for q in np.percentile(of(m, w), [25, 75])]} for w in ("qd", "coverage", "best")} for m in (MINE, *OTHERS)}}
    for what in ("qd", "coverage", "best"):
        out[f"{what}: {MINE} minus"] = {o: difference(of(MINE, what), of(o, what), rng) for o in OTHERS}
    out["decision"] = "supported" if all(d["interval"][0] > 0 for d in out[f"qd: {MINE} minus"].values()) else "not supported"
    return out
