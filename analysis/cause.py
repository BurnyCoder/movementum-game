"""
Experiment 2: is the predicted cause the real one? Rules: reports/preregistration.md, "Experiment 2".
Remaining gain = (fixed - without) / (full - without). A block passes if less than 10% remains with the predicted cause fixed and at least 50%
remains with every rival fixed.
"""
from collections import Counter

import numpy as np

from data import lines, read, share

NOISY = "seeds differ too much"
SCRIPTED = "0"  # seed 0 stands for the scripted hands


def values(runs):
    """block -> condition -> {seed: value}"""
    out = {}
    for key, r in runs.items():
        block, condition, seed = key.split("|")
        if "error" not in r:
            out.setdefault(block, {}).setdefault(condition, {})[seed] = r["value"]
    return out


def judge(about, v):
    """One block: why it drops out, or what remains under each condition and whether it passes."""
    row = {k: about[k] for k in ("block", "cause", "read", "unit", "strong", "allOff")}
    if about["unit"] is None:
        return row | {"dropped": "reads neither a speed nor a length"}
    if about["strong"] == 0:
        return row | {"dropped": "no strong rival"}
    if "full" not in v or "without" not in v:
        return row | {"dropped": "a run failed"}
    sign = about["sign"]
    best = {c: max(sign * x for x in seeds.values()) for c, seeds in v.items()}  # the best hands count, scripted or searched
    gain = best["full"] - best["without"]
    script = sign * v["full"].get(SCRIPTED, -sign * np.inf)
    spread = float(np.std([max(script, sign * x) for s, x in v["full"].items() if s != SCRIPTED], ddof=1))
    row |= {"without": sign * best["without"], "full": sign * best["full"], "gain": gain, "spread": spread}
    if gain < (1 if about["unit"] == "m/s" else 0.5):
        return row | {"dropped": "gain too small"}
    if gain < 0.1 * abs(best["without"]):
        return row | {"dropped": "gain under 10%"}
    left = {c: (x - best["without"]) / gain for c, x in best.items() if c not in ("without", "full")}
    rivals = [x for c, x in left.items() if c.startswith("rival")]
    failed = "cause does not matter enough" if left["cause"] >= 0.1 else "rival needed" if min(rivals) < 0.1 else "rival partly needed" if min(rivals) < 0.5 else None
    row |= {"left": left, "passes": failed is None, "failed": failed}
    # Judged as well, because the share is also reported with these blocks, but they do not count for the hypothesis.
    return row | {"dropped": NOISY} if gain < 20 * spread else row


def analyse(folder="cause"):
    runs, about = lines(f"{folder}/runs.jsonl"), read(f"{folder}/blocks.json")
    if not about:
        return None
    v = values(runs)
    rows = [judge(a, v.get(a["block"], {})) for a in about]
    tested = [r for r in rows if "dropped" not in r]
    passed = sum(r["passes"] for r in tested)
    under = lambda c, limit: share(sum(r["left"][c] < limit for r in tested if c in r["left"]), sum(c in r["left"] for r in tested))
    causes = sorted({r["cause"] for r in rows})
    among = lambda test: share(sum(r["passes"] for r in tested if test(r)), sum(map(test, tested)))
    result = share(passed, len(tested))
    return {
        "blocks": rows,
        "dropped": Counter(r["dropped"] for r in rows if "dropped" in r),
        "passed": result,
        "decision": "inconclusive" if len(tested) < 20 else "not supported" if passed < 0.8 * len(tested) else "supported",
        "failed": Counter(r["failed"] for r in tested if r["failed"]),
        "cause removes the gain": under("cause", 0.1),
        "all rivals together remove the gain": under("all rivals", 0.1),
        "random slider removes the gain": under("random", 0.1),
        "random slider takes half": under("random", 0.5),
        "single rival takes half": share(sum(x < 0.5 for r in tested for c, x in r["left"].items() if c.startswith("rival")), sum(c.startswith("rival") for r in tested for c in r["left"])),
        "with the blocks whose seeds differ too much": share(sum(r.get("passes", False) for r in rows), sum("passes" in r for r in rows)),
        "one strong rival": among(lambda r: r["strong"] == 1),
        "two or more strong rivals": among(lambda r: r["strong"] >= 2),
        "the fix takes the whole push away": among(lambda r: r["allOff"]),
        "the fix changes how the push works": among(lambda r: not r["allOff"]),
        "by cause": {c: among(lambda r: r["cause"] == c) for c in causes},
    }
