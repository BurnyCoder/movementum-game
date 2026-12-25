"""
What became of the single blocks and pairs between the first run of experiments 2 to 4 and their repetition with corrected rows? Written before any
result of the repetition existed. Only counts, no test: the two runs share most of their data, so they are not two independent samples.
"""
from scipy import stats


def between(first, again):
    """Compares the same blocks and pairs. `first` and `again` hold the analysed experiments by name; what is missing in one of them is left out."""
    out = {}
    if "cause" in first and "cause" in again:
        a, b = ({x["block"]: x for x in r["cause"]["blocks"]} for r in (first, again))
        tested = [{k for k, x in r.items() if "dropped" not in x} for r in (a, b)]
        both = sorted(tested[0] & tested[1])
        out["cause"] = {
            "tested in both": len(both), "held in both": sum(a[k]["passes"] and b[k]["passes"] for k in both), "failed in both": sum(not a[k]["passes"] and not b[k]["passes"] for k in both),
            "held only in the first": [k for k in both if a[k]["passes"] and not b[k]["passes"]], "held only in the repetition": [k for k in both if not a[k]["passes"] and b[k]["passes"]],
            "no longer tested": sorted(tested[0] - tested[1]), "newly tested": sorted(tested[1] - tested[0]),
            # The programs give the same result for the same rules, so these blocks were not touched by any correction.
            "exactly the same numbers": sum(a[k]["left"] == b[k]["left"] and a[k]["gain"] == b[k]["gain"] for k in both)}
    if "pairs" in first and "pairs" in again:
        blocks = [{x["block"] for x in r["pairs"]["blocks"]} for r in (first, again)]
        a, b = ({frozenset((p["a"], p["b"])): p["gains multiply"] for p in r["pairs"]["pairs"]} for r in (first, again))
        same = [k for k in a if k in b]
        out["pairs"] = {"blocks in both": len(blocks[0] & blocks[1]), "pairs in both": len(same),
                        "rank correlation of the scores": float(stats.spearmanr([a[k] for k in same], [b[k] for k in same]).statistic) if len(same) > 2 else None}
    return out
