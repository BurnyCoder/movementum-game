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
    return {"difference": float(np.median(x) - np.median(y)), "interval": percentiles(np.median(x[pick], axis=1) - np.median(y[pick], axis=1)), "seeds ahead": int((x > y).sum()), "median of the paired differences": float(np.median(x - y))}


def lead(runs, seeds, at=(2000, 2500, 3000, 5000)):
    """In how many seeds was MAP-Elites ahead of random search after so many runs?"""
    score = {(x["method"], x["seed"]): np.interp(at, [h[0] for h in x["history"]], [h[1] for h in x["history"]]) for x in runs}
    return {str(n): int(sum(score[MINE, s][i] > score["random", s][i] for s in seeds)) for i, n in enumerate(at)}


def curve(runs, points=101):
    """QD-score after so many runs: [runs, lower quartile, median, upper quartile] over the seeds."""
    at = np.linspace(0, max(x["history"][-1][0] for x in runs), points)[1:]
    found = np.percentile([np.interp(at, [h[0] for h in x["history"]], [h[1] for h in x["history"]]) for x in runs], [25, 50, 75], axis=0)
    return np.column_stack([at, *found]).round(2).tolist()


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
    out["ahead of random search after"] = lead(runs, seeds)
    out["curves"] = {m: curve([r for r in runs if r["method"] == m]) for m in drawn["methods"]}
    out["finals"] = {m: of(m, "qd").tolist() for m in drawn["methods"]}
    out["decision"] = "supported" if all(d["interval"][0] > 0 for d in out[f"qd: {MINE} minus"].values()) else "not supported"
    return out
