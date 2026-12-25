"""
Experiment 2: is the predicted cause the real one? Rules: reports/preregistration.md, "Experiment 2".
Remaining gain = (fixed - without) / (full - without). A block passes if less than 10% remains with the predicted cause fixed and at least 50%
remains with every rival fixed.
"""
from collections import Counter

import numpy as np

from data import lines, read, share

NOISY = "seeds differ too much"
ALONE = "left with the cause fixed, scripted hands only"
OWN = 2  # rivals named by the author of a block
SCRIPTED = "0"  # seed 0 stands for the scripted hands


def values(runs, what="value"):
    """block -> condition -> {seed: value}"""
    out = {}
    for key, r in runs.items():
        block, condition, seed = key.split("|")
        out.setdefault(block, {}).setdefault(condition, {})[seed] = r[what]
    return out


def spread(seeds, sign):
    """Standard deviation between seeds. The value of a seed is the better one of the scripted hands and the bot with that seed."""
    return float(np.std([max(sign * seeds[SCRIPTED], sign * x) for s, x in seeds.items() if s != SCRIPTED], ddof=1))


def judge(about, v):
    """One block: why it drops out, or what remains under each condition and whether it passes."""
    row = {k: about.get(k) for k in ("block", "cause", "read", "unit", "strong", "allOff")}
    if "untested" in about:
        return row | {"dropped": about["untested"]}
    sign, unit = about["sign"], 1 if about["unit"] == "m/s" else 0.5
    best = {c: max(sign * x for x in seeds.values()) for c, seeds in v.items()}  # the best hands count, scripted or searched
    row["verdicts"] = [r["verdict"] for r in about["rivals"]]
    gain, noise = best["full"] - best["without"], max(spread(v["full"], sign), spread(v["without"], sign))
    row |= {"without": sign * best["without"], "full": sign * best["full"], "gain": gain, "spread": noise, "random": about["random"]}
    if gain < max(unit, 0.1 * abs(best["without"])):
        # Many walking rulesets hold the trick already, such as air strafing in Quake. The block then repeats a rule that is there without it.
        same = abs(v["full"][SCRIPTED] - v["without"][SCRIPTED]) <= 0.01 * max(1, abs(v["full"][SCRIPTED]))
        return row | {"dropped": "the walking rules already contain the trick" if same else "gain too small" if gain < unit else "gain under 10%"}
    left = {c: (x - best["without"]) / gain for c, x in best.items() if c not in ("without", "full")}
    needed = [f"rival {i + 1}" for i, r in enumerate(about["rivals"]) if r["verdict"] == "needed"]

    def verdict(rivals):
        least = min(left[c] for c in rivals)
        return "cause does not matter enough" if left["cause"] >= 0.1 else "rival needed" if least < 0.1 else "rival partly needed" if least < 0.5 else None
    every = [c for c in left if c.startswith("rival")]
    # Exploratory: what the scripted hands alone would say, without a bot that looks for another way.
    script = {c: sign * v[c][SCRIPTED] for c in v}
    alone = (script["cause"] - script["without"]) / (script["full"] - script["without"]) if script["full"] > script["without"] else None
    failed = verdict([c for c in every if c not in needed])
    row |= {ALONE: alone, "left": {c: x for c, x in left.items() if c not in needed}, "left with something the trick needs fixed": {c: left[c] for c in needed}, "passes": failed is None, "failed": failed, "passes with needed rivals": verdict(every) is None}
    # Judged as well, because the share is also reported with these blocks, but they do not count for the hypothesis.
    return row | {"dropped": NOISY} if gain < 20 * noise else row


def rivals(about):
    """What the reviewers said about the other explanations before this run, as stored with it. Counts the blocks that could be tested if a rival was
    strong. The first two rivals of a block are its author's own, a third one was added by the reviewers."""
    judged = [a["rivals"] for a in about if a.get("untested") in (None, "no strong rival")]
    words = [r["verdict"] for x in judged for r in x[:OWN]]
    return {"blocks": len(judged), "judged": len(words), "added": sum(len(x) > OWN for x in judged), **{w: words.count(w) for w in ("strong", "weak", "needed")}}


def rivals_that_take_half(tested, which=lambda number, verdict: True):
    """Of all single rivals of a kind: how many take at least half of the gain when they are fixed."""
    left = [r["left"][c] for r in tested for i, v in enumerate(r["verdicts"]) if which(i, v) and (c := f"rival {i + 1}") in r["left"]]
    return share(sum(x < 0.5 for x in left), len(left))


def analyse(folder="cause"):
    about = read(f"{folder}/blocks.json")
    if not about:
        return None
    runs = lines(f"{folder}/runs.jsonl", [f"{a['block']}|{c}|{s}" for a in about["blocks"] for c in a.get("conditions", []) for s in range(about["seeds"] + 1)])
    v, limit = values(runs), values(runs, "runaway")
    rows = [judge(a, v.get(a["block"], {})) for a in about["blocks"]]
    for r in rows:
        r["at the safety limit"] = any(x for c in limit.get(r["block"], {}).values() for x in c.values())
    tested = [r for r in rows if "dropped" not in r]
    passed = sum(r["passes"] for r in tested)
    under = lambda c, limit: share(sum(r["left"][c] < limit for r in tested if c in r["left"]), sum(c in r["left"] for r in tested))
    causes = sorted({r["cause"] for r in rows})
    among = lambda test: share(sum(r["passes"] for r in tested if test(r)), sum(map(test, tested)))
    result = share(passed, len(tested))
    return {
        "blocks": rows, "rivals": rivals(about["blocks"]),
        "dropped": Counter(r["dropped"] for r in rows if "dropped" in r),
        "the walking rules already contain the trick, by cause": Counter(r["cause"] for r in rows if r.get("dropped", "").startswith("the walking")),
        "tested without a random slider": sum(r["random"] is None for r in tested),
        "passed": result,
        "decision": "inconclusive" if len(tested) < 20 else "not supported" if passed < 0.8 * len(tested) else "supported",
        "failed": Counter(r["failed"] for r in tested if r["failed"]),
        "passed when needed rivals count too": share(sum(r["passes with needed rivals"] for r in tested), len(tested)),
        "without blocks that reach the safety limit": among(lambda r: not r["at the safety limit"]),
        "cause removes the gain": under("cause", 0.1),
        "all rivals together remove the gain": under("all rivals", 0.1),
        "random slider removes the gain": under("random", 0.1),
        "random slider takes half": under("random", 0.5),
        # Exploratory, not in the plan: did the bot find a way back to the gain that the scripted hands had lost?
        "cause removes the gain, scripted hands only": share(sum(x is not None and x < 0.1 for x in (r[ALONE] for r in tested)), len(tested)),
        "the bot brought the gain back": sum(r[ALONE] is not None and r[ALONE] < 0.1 <= r["left"]["cause"] for r in tested),
        "single rival takes half": rivals_that_take_half(tested),
        "own rival takes half": rivals_that_take_half(tested, lambda i, v: i < OWN), "added rival takes half": rivals_that_take_half(tested, lambda i, v: i >= OWN),
        "strong rival takes half": rivals_that_take_half(tested, lambda i, v: v == "strong"), "weak rival takes half": rivals_that_take_half(tested, lambda i, v: v == "weak"),
        "some rival takes half": share(sum(any(x < 0.5 for c, x in r["left"].items() if c.startswith("rival")) for r in tested), len(tested)),
        "cause leaves at least half": share(sum(r["left"]["cause"] >= 0.5 for r in tested), len(tested)), "cause leaves nearly all": share(sum(r["left"]["cause"] >= 0.9 for r in tested), len(tested)),
        "cause is not enough even for the scripted hands": sum(r["failed"] == "cause does not matter enough" and r[ALONE] is not None and r[ALONE] >= 0.1 for r in tested),
        "the bot brought nearly all of it back": sum(r[ALONE] is not None and r[ALONE] < 0.1 and r["left"]["cause"] >= 0.9 for r in tested),
        "with the blocks whose seeds differ too much": share(sum(r.get("passes", False) for r in rows), sum("passes" in r for r in rows)),
        "one strong rival": among(lambda r: r["strong"] == 1),
        "two or more strong rivals": among(lambda r: r["strong"] >= 2),
        "the fix takes the whole push away": among(lambda r: r["allOff"]),
        "the fix changes how the push works": among(lambda r: not r["allOff"]),
        "by cause": {c: among(lambda r: r["cause"] == c) for c in causes},
    }
