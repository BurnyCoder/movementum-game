"""
What became of the single blocks and pairs between the first run of experiments 2 to 4 and their repetition with corrected rows? Written before any
result of the repetition existed. Only counts, no test: the two runs share most of their data, so they are not two independent samples.
"""
from scipy import stats

from data import share


def later(changed, blocks, parts=("rules", "controls", "rivals")):
    """
    Tells for a block whether it was corrected after the frozen version: one of these parts of it, or only the rules of its way of walking
    (results/validation/changed-rows.json). Repairs of the simulation itself are not counted; they may touch any block.
    """
    touched, rules = {b for k in parts for b in changed[k]}, set(changed["rules"])
    walks = {b["id"]: [b["demo"].get("on"), *b["demo"].get("with", [])] for b in blocks if b.get("demo")}
    return lambda i: "corrected later" if i in touched else "only the walking rules corrected later" if any(w in rules for w in walks.get(i, [])) else "never corrected"


def pairs_corrected(first, changed, blocks):
    """How many of the tricks and pairs of experiment 3 had their own rules corrected later? All of them walk with the block "base"."""
    group = later(changed, [], ("rules",))
    fixed = {b["block"] for b in first["pairs"]["blocks"] if group(b["block"]) == "corrected later"}
    return {"tricks corrected later": len(fixed), "pairs without a corrected trick": sum(p["a"] not in fixed and p["b"] not in fixed for p in first["pairs"]["pairs"]), "walking corrected": "base" in changed["rules"]}


def judged(first):
    """What did experiment 2 find about the named causes of the tricks that experiment 3 combined?"""
    ours = {b["block"] for b in first["pairs"]["blocks"]}
    seen = [b for b in first["cause"]["blocks"] if b["block"] in ours and "dropped" not in b]
    return {"tested": len(seen), "held": sum(b["passes"] for b in seen), "another setting mattered too": sum(not b["passes"] and b["left"]["cause"] < 0.1 for b in seen), "left without the named cause": {b["block"]: 100 * b["left"]["cause"] for b in seen if b["left"]["cause"] >= 0.1}}


def corrected(first, changed, blocks):
    """How did experiment 2 end for the blocks that were corrected afterwards, and for the others? Exploratory: chosen after its result was known."""
    group = later(changed, blocks)
    tested = [x for x in first["cause"]["blocks"] if "dropped" not in x]
    groups = {name: [x["passes"] for x in tested if group(x["block"]) == name] for name in ("corrected later", "only the walking rules corrected later", "never corrected")}
    return {name: share(sum(passes), len(passes)) for name, passes in groups.items()}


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
