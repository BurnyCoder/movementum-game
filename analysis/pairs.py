"""
Experiment 3: do tricks with different causes combine better? Rules: reports/preregistration.md, "Experiment 3". The two tests are the ones from the
appendix of reports/standardized-methods-review.md: shuffling the labels of the blocks (the idea of QAP tests, Krackhardt 1988,
https://doi.org/10.1016/0378-8733(88)90004-4), and a t test on one contrast per cause after additive block effects are removed.
"""
import json
from collections import Counter
from itertools import combinations

import numpy as np
from scipy import stats

from data import ROOT, lines, percentiles, read, share

SCALES = {
    "gains multiply": lambda ab, a, b, o: np.log(ab * o / (a * b)),
    "gains add": lambda ab, a, b, o: np.log(ab / np.maximum(1, a + b - o)),
    "gains add in speed squared": lambda ab, a, b, o: np.log(ab / np.sqrt(np.maximum(1, a**2 + b**2 - o**2))),
}
STEPS = [0, 0.5, 0.8, 0.95, 1.05, 1.25, 2, np.inf]  # classes of "speed of both together, divided by the speed of the better one alone"
LIMIT = 1e6 * 0.999  # a pair that holds this speed for a second in the median is kept at the safety limit


def gap(s, same):
    return s[~same].mean() - s[same].mean()


def shuffle_test(s, i, j, labels, rng, shuffles=9999):
    """One-sided. p = (b + 1) / (m + 1): Phipson and Smyth, https://arxiv.org/abs/1603.05766"""
    seen, more = gap(s, labels[i] == labels[j]), 0
    for _ in range(shuffles):
        p = rng.permutation(labels)
        more += gap(s, p[i] == p[j]) >= seen - 1e-12
    return (more + 1) / (shuffles + 1)


def cause_test(s, i, j, labels):
    """Takes out one additive effect per block, then compares pairs inside each cause with pairs that leave it. One-sided t test over causes."""
    blocks = max(i.max(), j.max()) + 1
    X = np.zeros((len(s), blocks))
    X[np.arange(len(s)), i] = X[np.arange(len(s)), j] = 1
    rest = s - X @ np.linalg.lstsq(X, s, rcond=None)[0]
    d = []
    for c in np.unique(labels):
        a, b = labels[i] == c, labels[j] == c
        d.append(rest[a ^ b].mean() - rest[a & b].mean())
    return float(stats.ttest_1samp(d, 0, alternative="greater").pvalue), [float(x) for x in d]


def bootstrap(s, i, j, labels, rng, whole_causes=True, samples=10000):
    """Interval of the gap. Draws whole causes, or single blocks, with repeats; a pair of a block with its own copy has no score and is left out."""
    n, table = len(labels), np.full((len(labels),) * 2, np.nan)
    table[i, j] = table[j, i] = s
    names, out = np.unique(labels), []
    for _ in range(samples):
        pick = np.concatenate([np.flatnonzero(labels == c) for c in rng.choice(names, len(names))]) if whole_causes else rng.integers(0, n, n)
        t, l = table[np.ix_(pick, pick)], labels[pick]
        up = np.triu(np.ones_like(t, bool), 1) & ~np.isnan(t)
        same = (l[:, None] == l[None, :]) & up
        if same.any() and (up & ~same).any():
            out.append(t[up & ~same].mean() - t[same].mean())
    return percentiles(out)


def medians(runs, prefix=""):
    """Median over seeds, by the key without its seed."""
    by = {}
    for key, r in runs.items():
        if key.startswith(prefix):
            by.setdefault(key[len(prefix):].rsplit("|", 1)[0], []).append(r["held"])
    return {k: float(np.median(v)) for k, v in by.items()}


def fast(runs, prefix=""):
    """Everything that touched the safety limit with at least one seed."""
    return {k[len(prefix):].rsplit("|", 1)[0] for k, r in runs.items() if k.startswith(prefix) and r.get("runaway")}


def scored(folder, stage, suffix="", size=None):
    """Scores of all pairs of one stage on every scale. "size" is how many pairs the plan has, and with how many seeds each."""
    runs = lines(f"{folder}/{stage}.jsonl")
    one, both, limit = medians(lines(f"{folder}/{stage}-singles.jsonl"), "2|"), medians(runs), fast(runs)
    if size and (len(both), {size[1]}) != (size[0], set(Counter(k.rsplit("|", 1)[0] for k in runs).values())):
        raise ValueError(f"{folder}/{stage}.jsonl: not {size[0]} pairs with {size[1]} seeds each")
    rows = []
    for key, ab in both.items():
        a, b = key.split("|")
        rows.append({"a": a.removesuffix(suffix), "b": b.removesuffix(suffix), "S_ab": ab, "S_a": one[a], "S_b": one[b], "S_0": one["empty"], "at the limit": key in limit} | {n: float(f(ab, one[a], one[b], one["empty"])) for n, f in SCALES.items()})
    return rows


def labels_again(folder):
    """How often the blind second labeller chose the same cause as the author of the block, over all blocks that were fast enough."""
    found, second = read(f"{folder}/eligible.json"), ROOT / "research" / "second-labels.json"
    if not found or not second.exists():
        return None
    again = json.loads(second.read_text(encoding="utf8"))
    both = [(b["cause"], again[b["block"]]) for b in found["blocks"] if b["eligible"]]
    n, same = len(both), sum(x == y for x, y in both) / len(both)
    chance = sum(sum(x == c for x, _ in both) * sum(y == c for _, y in both) for c in {x for x, _ in both}) / n**2
    unsure = json.loads((ROOT / "research" / "second-labels-doubts.json").read_text(encoding="utf8"))  # the labeller's own second choices
    return {"tried": found["tried"], "fast enough": n, "fast enough, but at the limit": sum(b["runaway"] and b["held"] >= 1.1 * found["empty"] for b in found["blocks"]), "doubtful": sum(b["block"] in unsure for b in found["blocks"] if b["eligible"]), "same label": sum(x == y for x, y in both), "agreement": same, "kappa": (same - chance) / (1 - chance),
            "by cause": {c: share(sum(x == y for x, y in both if x == c), sum(x == c for x, _ in both)) for c in sorted({x for x, _ in both})}}


def analyse(folder="pairs", seed=1):
    chosen = read(f"{folder}/chosen.json")
    if not chosen:
        return None
    names, seeds = [b["block"] for b in chosen["blocks"]], range(1, chosen["seeds"] + 1)
    lines(f"{folder}/pairs.jsonl", [f"{a}|{b}|{s}" for a, b in combinations(names, 2) for s in seeds])
    lines(f"{folder}/pairs-singles.jsonl", [f"2|{n}|{s}" for n in ["empty", *names] for s in seeds])
    rows = scored(folder, "pairs")
    at = {n: k for k, n in enumerate(names)}
    labels = np.array([b["cause"] for b in chosen["blocks"]])
    forms = [set(b["forms"]) for b in chosen["blocks"]]
    i, j = np.array([at[r["a"]] for r in rows]), np.array([at[r["b"]] for r in rows])
    same = labels[i] == labels[j]
    single = medians(lines(f"{folder}/pairs-singles.jsonl"), "2|")
    strong = medians(lines(f"{folder}/strengths.jsonl", [f"{n}*{k}|{s}" for n in names for k in (0.5, 2) for s in seeds]))
    rng, extra, out = np.random.default_rng(seed), np.random.default_rng(seed + 1), {}  # what was added later has random numbers of its own, so that the planned results do not depend on it
    limit = np.array([r["at the limit"] for r in rows])
    shared = np.array([bool(forms[a] & forms[b]) for a, b in zip(i, j)])
    doubled = Counter(k.split("*2|")[0] for k, r in lines(f"{folder}/strengths.jsonl").items() if "*2|" in k and r.get("runaway"))  # tricks that touch the safety limit alone at double strength, with how many seeds
    for name, f in SCALES.items():
        s = np.array([r[name] for r in rows])
        t_p, contrasts = cause_test(s, i, j, labels)
        self_ = [float(f(strong[f"{n}*2"], single[n], single[n], single["empty"])) for n in names]
        out[name] = {
            "gap": float(gap(s, same)), "shuffle p": shuffle_test(s, i, j, labels, rng), "cause-level p": t_p, "contrast per cause": dict(zip(np.unique(labels).tolist(), contrasts)),
            "interval, whole causes": bootstrap(s, i, j, labels, rng), "interval, blocks": bootstrap(s, i, j, labels, rng, False),
            "mean, different causes": float(s[~same].mean()), "mean, same cause": float(s[same].mean()), "mean, trick with itself": float(np.mean(self_)), "median, trick with itself": float(np.median(self_)),
            "mean, trick with itself, without those at the limit": float(np.mean([x for n, x in zip(names, self_) if n not in doubled])),
            "median gap": float(np.median(s[~same]) - np.median(s[same])), "median, different causes": float(np.median(s[~same])), "median, same cause": float(np.median(s[same])),
            **without_limit(s, i, j, labels, ~limit, extra),
            "gap by form (no shared form minus shared form)": float(s[~shared].mean() - s[shared].mean()) if shared.any() and (~shared).any() else None,
        }
    for x in out.values():  # scores are logarithms of speeds, so a gap of -0.1 means 0.9 times the speed
        x["gap as a factor"], x["interval as factors"] = float(np.exp(x["gap"])), [float(np.exp(v)) for v in x["interval, whole causes"]]
    plain = np.array([r["S_ab"] - r["S_a"] - r["S_b"] + r["S_0"] for r in rows])
    return {
        "scales": out, "pairs": rows, "blocks": chosen["blocks"], "causes": chosen["causes"], "dropped causes": chosen["dropped"], "single": single, "strengths": strong,
        "same-cause pairs": int(same.sum()), "different-cause pairs": int((~same).sum()),
        "at the limit": int(limit.sum()), "at the limit, same cause": int((limit & same).sum()), "at the limit in the median": sum(r["S_ab"] >= LIMIT for r in rows), "at the limit, most frequent trick": most(rows, {b["block"]: b["name"] for b in chosen["blocks"]}),
        "single blocks at the limit": sorted(fast(lines(f"{folder}/pairs-singles.jsonl"), "2|")), "at the limit at double strength": {"tricks": len(doubled), "seeds": dict(doubled)},
        "strength curve": curve(names, single, strong), "hardly faster than walking": hardly_faster(rows, names, single), "least steady trick": least_steady(folder, rows, {b["block"]: b["name"] for b in chosen["blocks"]}),
        "bot against scripted hands": bot_and_hands(folder), "interval if only the seeds are drawn again": seeds_only(folder, names, i, j, same, np.random.default_rng(seed + 2)),
        "plain sum score in m/s": {"mean gap": float(gap(plain, same)), "median gap": float(np.median(plain[~same]) - np.median(plain[same]))},
        "decision": decide(out, len(chosen["causes"])), "decision without pairs at the limit": decide(out, len(chosen["causes"]), " without pairs at the limit"),
        "gap below zero on every scale": all(x["gap"] < 0 for x in out.values()),
        "controls": controls(folder, labels, names, chosen["seeds"]), "together": together(folder, rows, same, chosen["seeds"]), "sensitivity": sensitivity(folder, names, labels),
    }


def curve(names, single, strong):
    """The planned curve over the strength of each trick: speed at strength 0.5, 1 and 2, as a multiple of the speed without any trick (strength 0). Differences below 1% are not counted."""
    at = {"half": [strong[f"{n}*0.5"] for n in names], "usual": [single[n] for n in names], "double": [strong[f"{n}*2"] for n in names]}
    return {k: float(np.median(v) / single["empty"]) for k, v in at.items()} | {"faster at half": sum(h > 1.01 * u for h, u in zip(at["half"], at["usual"])), "slower at double": sum(1.01 * d < u for d, u in zip(at["double"], at["usual"]))}


def hardly_faster(rows, names, single):
    """Tricks that passed the first check (1.1 times walking, 3 seeds) but are below it in the main run with more seeds."""
    slow = {n: single[n] / single["empty"] for n in names if single[n] < 1.1 * single["empty"]}
    return {"tricks": len(slow), "factor": slow, "pairs": sum(r["a"] in slow or r["b"] in slow for r in rows)}


def least_steady(folder, rows, names, ends=8):
    """The trick whose speed alone differs most between seeds, and in how many of the listed extreme pairs it takes part (main.py lists 8 at each end)."""
    by = {}
    for key, r in lines(f"{folder}/pairs-singles.jsonl").items():
        by.setdefault(key.split("|")[1], []).append(r["held"])
    n = max(names, key=lambda n: max(by[n]) / min(by[n]))
    order = sorted(rows, key=lambda r: -r["gains multiply"])
    return {"name": names[n], "slowest seed": min(by[n]), "fastest seed": max(by[n]), "extreme pairs with it": sum(n in (r["a"], r["b"]) for r in order[:ends] + order[-ends:]), "extreme pairs": 2 * ends}


def bot_and_hands(folder):
    """The bot had to reach 80% of the speed of each trick's own scripted hands on the course."""
    bot = {b["block"]: b["held"] for b in read(f"{folder}/eligible.json")["blocks"]}
    ratio = [bot[k.split("|")[1]] / r["held"] for k, r in lines(f"{folder}/hands.jsonl").items()]
    return {"lowest": min(ratio), "as fast as the hands": share(sum(x >= 1 for x in ratio), len(ratio))}


def seeds_only(folder, names, i, j, same, rng, samples=2000):
    """How far does the gap move if the tricks stay the same and only the seeds are drawn again? Tells how much of the uncertainty more seeds could remove."""
    def held(file, keys):
        runs = lines(f"{folder}/{file}.jsonl")
        by = {}
        for k, r in runs.items():
            by.setdefault(k.rsplit("|", 1)[0], []).append(r["held"])
        return np.array([by[k] for k in keys])
    singles, both = held("pairs-singles", [f"2|{n}" for n in ["empty", *names]]), held("pairs", [f"{names[a]}|{names[b]}" for a, b in zip(i, j)])
    again = lambda x: np.median(np.take_along_axis(x, rng.integers(0, x.shape[1], x.shape), 1), 1)
    out = {n: [] for n in SCALES}
    for _ in range(samples):
        one, ab = again(singles), again(both)
        for n, f in SCALES.items():
            out[n].append(gap(f(ab, one[i + 1], one[j + 1], one[0]), same))
    return {n: percentiles(v) for n, v in out.items()}


def most(rows, names):
    """The trick that takes part in most of the pairs that touched the safety limit."""
    name, n = (Counter(r[k] for r in rows if r["at the limit"] for k in "ab").most_common(1) or [("none", 0)])[0]
    return {"name": names.get(name, name), "pairs": n}


def decide(scales, causes, which=""):
    """The rule of the preregistration: supported if the gap is above zero and all six tests pass, not supported if none passes, otherwise inconclusive."""
    ps = [x[k + which] for x in scales.values() for k in ("shuffle p", "cause-level p")]
    if causes < 6 or None in ps:
        return "inconclusive"
    if min(ps) >= 0.05:
        return "not supported"
    return "supported" if max(ps) < 0.05 and all(x["gap" + which] > 0 for x in scales.values()) else "inconclusive"


def without_limit(s, i, j, labels, use, rng):
    """Gap and both tests without the pairs that touched the safety limit. One such pair weighs as much as a hundred others, so the reader must see whether
    the answer hangs on them. The cause-level test needs pairs of both kinds for every cause."""
    s, i, j = s[use], i[use], j[use]
    same = labels[i] == labels[j]
    whole = all((same & (labels[i] == c)).any() and ((labels[i] == c) ^ (labels[j] == c)).any() for c in np.unique(labels))
    found = {"gap": float(gap(s, same)), "shuffle p": shuffle_test(s, i, j, labels, rng)} if same.any() and not same.all() else {"gap": None, "shuffle p": None}
    return {f"{k} without pairs at the limit": v for k, v in (found | {"cause-level p": cause_test(s, i, j, labels)[0] if whole else None}).items()}


def controls(folder, labels, names, seeds):
    """Blocks at strength 0 do nothing, so their mean score must stay within 0.05 of 0, which is about 5% in speed. Random inputs show the gap that is
    left without a search."""
    neutral, blind, at = scored(folder, "neutral", size=(32, seeds)), scored(folder, "random-inputs", size=(len(names) * (len(names) - 1) // 2, 1)), {n: k for k, n in enumerate(names)}
    same = np.array([labels[at[r["a"]]] == labels[at[r["b"]]] for r in blind])
    means = {n: float(np.mean([r[n] for r in neutral])) for n in SCALES}
    return {"neutral blocks": {n: {"mean": means[n], "largest": float(np.max(np.abs([r[n] for r in neutral]))), "as it should be": abs(means[n]) <= 0.05} for n in SCALES},
            "random inputs": {n: float(gap(np.array([r[n] for r in blind]), same)) for n in SCALES}}


def together(folder, rows, same, seeds):
    """Added after the results were known, so it tests nothing: does a second trick make you faster at all? Each pair is compared with the better one of
    its two tricks alone. Pairs in which one trick is at strength 0 show what the search alone does to this ratio."""
    ratio = lambda rs: np.array([r["S_ab"] / max(r["S_a"], r["S_b"]) for r in rs])
    part = lambda k, n: {"k": int(k), "n": n, "share": float(k / n)}  # no interval: pairs that have a trick in common are not independent
    neutral, all_ = scored(folder, "neutral", size=(32, seeds)), ratio(rows)
    groups = {"all pairs": all_, "same cause": all_[same], "different causes": all_[~same], "one trick switched off": ratio(neutral)}
    dead = sorted((r["gains add"] for r in neutral), key=abs)
    return {k: {"median": float(np.median(q)), "a quarter faster": part((q >= 1.25).sum(), len(q)), "a fifth slower": part((q <= 0.8).sum(), len(q)), "ratios": [round(float(x), 4) for x in q], "classes": np.histogram(q, STEPS)[0].tolist()} for k, q in groups.items()} | {
        "score with one trick switched off": {"median": float(np.median(dead)), "typical size": float(np.median(np.abs(dead))), "mean without its most extreme pair": float(np.mean(dead[:-1]))},
        "more than the gains multiplied": part(sum(r["gains multiply"] > 0 for r in rows), len(rows)), "more than the gains added": part(sum(r["gains add"] > 0 for r in rows), len(rows))}


def sensitivity(folder, names, labels):
    """The same 40 pairs under other settings: how alike are the scores, and what is the gap? Compare a gap only with that of these pairs under the usual
    settings: few of the 40 share a cause, so it can differ from the gap of all pairs."""
    def table(label):
        k = label.removeprefix("strength-") if label.startswith("strength") else ""
        return {(r["a"], r["b"]): r for r in scored(folder, f"sensitivity-{label}", f"*{k}" if k else "", (40, 4))}
    usual, cause = table("usual"), dict(zip(names, labels))
    out = {}
    for label in ("usual", "rate-60", "rate-240", "strength-0.5", "strength-1.5", "budget-0.25", "budget-4"):
        t = table(label)
        both = [p for p in usual if p in t]
        if len(both) > 2:
            same = np.array([cause[a] == cause[b] for a, b in both])
            out[label] = {"same-cause pairs": int(same.sum()), "pairs at the limit": sum(t[p]["at the limit"] for p in both), **({"most changed alone": moved(usual, t, both)} if label != "usual" else {})} | {n: {"rank correlation": float(stats.spearmanr([usual[p][n] for p in both], [t[p][n] for p in both]).statistic), "mean score": float(np.mean([t[p][n] for p in both])), "usual mean score": float(np.mean([usual[p][n] for p in both])),
                              "gap": float(gap(np.array([t[p][n] for p in both]), same)) if same.any() and not same.all() else None} for n in SCALES}
    return out


def moved(usual, now, both):
    """The trick whose speed alone changed most between two settings, and the mean scores of the pairs without it. A mean score can rise only because one
    single trick was measured slower, so this belongs next to it."""
    alone = lambda t: {n: t[p][s] for p in both for n, s in zip(p, ("S_a", "S_b"))}
    was, is_ = alone(usual), alone(now)
    n = max(was, key=lambda n: abs(np.log(is_[n] / was[n])))
    others = [p for p in both if n not in p]
    return {"block": n, "usual speed": was[n], "speed": is_[n], "pairs": len(both) - len(others)} | {x: {"usual mean score of the others": float(np.mean([usual[p][x] for p in others])), "mean score of the others": float(np.mean([now[p][x] for p in others]))} for x in SCALES}
