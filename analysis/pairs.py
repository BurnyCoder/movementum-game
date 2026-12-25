"""
Experiment 3: do tricks with different causes combine better? Rules: reports/preregistration.md, "Experiment 3". The two tests are the ones from the
appendix of reports/standardized-methods-review.md: shuffling the labels of the blocks (the idea of QAP tests, Krackhardt 1988,
https://doi.org/10.1016/0378-8733(88)90004-4), and a t test on one contrast per cause after additive block effects are removed.
"""
import json
from itertools import combinations

import numpy as np
from scipy import stats

from data import ROOT, lines, percentiles, read, share

SCALES = {
    "gains multiply": lambda ab, a, b, o: np.log(ab * o / (a * b)),
    "gains add": lambda ab, a, b, o: np.log(ab / np.maximum(1, a + b - o)),
    "gains add in speed squared": lambda ab, a, b, o: np.log(ab / np.sqrt(np.maximum(1, a**2 + b**2 - o**2))),
}
LIMIT = 1e6 * 0.999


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


def scored(folder, stage, suffix=""):
    """Scores of all pairs of one stage on every scale."""
    one, both, runs = medians(lines(f"{folder}/{stage}-singles.jsonl"), "2|"), medians(lines(f"{folder}/{stage}.jsonl")), lines(f"{folder}/{stage}.jsonl")
    fast = {k.rsplit("|", 1)[0] for k, r in runs.items() if r.get("runaway")}
    rows = []
    for key, ab in both.items():
        a, b = key.split("|")
        rows.append({"a": a.removesuffix(suffix), "b": b.removesuffix(suffix), "S_ab": ab, "S_a": one[a], "S_b": one[b], "S_0": one["empty"], "at the limit": key in fast} | {n: float(f(ab, one[a], one[b], one["empty"])) for n, f in SCALES.items()})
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
    return {"tried": found["tried"], "fast enough": n, "same label": sum(x == y for x, y in both), "agreement": same, "kappa": (same - chance) / (1 - chance),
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
    rng, out = np.random.default_rng(seed), {}
    limit = np.array([r["at the limit"] for r in rows])
    shared = np.array([bool(forms[a] & forms[b]) for a, b in zip(i, j)])
    for name, f in SCALES.items():
        s = np.array([r[name] for r in rows])
        t_p, contrasts = cause_test(s, i, j, labels)
        self_ = [float(f(strong[f"{n}*2"], single[n], single[n], single["empty"])) for n in names]
        out[name] = {
            "gap": float(gap(s, same)), "shuffle p": shuffle_test(s, i, j, labels, rng), "cause-level p": t_p, "contrast per cause": dict(zip(np.unique(labels).tolist(), contrasts)),
            "interval, whole causes": bootstrap(s, i, j, labels, rng), "interval, blocks": bootstrap(s, i, j, labels, rng, False),
            "mean, different causes": float(s[~same].mean()), "mean, same cause": float(s[same].mean()), "mean, trick with itself": float(np.mean(self_)),
            "median gap": float(np.median(s[~same]) - np.median(s[same])),
            "gap without pairs at the limit": float(gap(s[~limit], same[~limit])) if (same & ~limit).any() else None,
            "gap by form (no shared form minus shared form)": float(s[~shared].mean() - s[shared].mean()) if shared.any() and (~shared).any() else None,
        }
    plain = np.array([r["S_ab"] - r["S_a"] - r["S_b"] + r["S_0"] for r in rows])
    ps = [x[k] for x in out.values() for k in ("shuffle p", "cause-level p")]
    up = all(x["gap"] > 0 for x in out.values())
    return {
        "scales": out, "pairs": rows, "blocks": chosen["blocks"], "causes": chosen["causes"], "dropped causes": chosen["dropped"], "single": single, "strengths": strong,
        "same-cause pairs": int(same.sum()), "different-cause pairs": int((~same).sum()), "at the limit": int(limit.sum()),
        "plain sum score in m/s": {"mean gap": float(gap(plain, same)), "median gap": float(np.median(plain[~same]) - np.median(plain[same]))},
        "decision": "inconclusive" if len(chosen["causes"]) < 6 else "supported" if up and max(ps) < 0.05 else "not supported" if min(ps) >= 0.05 else "inconclusive",
        "controls": controls(folder, i, j, labels, names), "sensitivity": sensitivity(folder, names, labels),
    }


def controls(folder, i, j, labels, names):
    """Blocks at strength 0 do nothing, so their mean score must stay within 0.05 of 0, which is about 5% in speed. Random inputs show the gap that is
    left without a search."""
    neutral, blind, at = scored(folder, "neutral"), scored(folder, "random-inputs"), {n: k for k, n in enumerate(names)}
    same = np.array([labels[at[r["a"]]] == labels[at[r["b"]]] for r in blind])
    means = {n: float(np.mean([r[n] for r in neutral])) for n in SCALES}
    return {"neutral blocks": {n: {"mean": means[n], "largest": float(np.max(np.abs([r[n] for r in neutral]))), "as it should be": abs(means[n]) <= 0.05} for n in SCALES},
            "random inputs": {n: float(gap(np.array([r[n] for r in blind]), same)) for n in SCALES}}


def sensitivity(folder, names, labels):
    """The same 40 pairs under other settings: how alike are the scores, and what is the gap?"""
    def table(label):
        k = label.removeprefix("strength-") if label.startswith("strength") else ""
        return {(r["a"], r["b"]): r for r in scored(folder, f"sensitivity-{label}", f"*{k}" if k else "")}
    usual, cause = table("usual"), dict(zip(names, labels))
    out = {}
    for label in ("rate-60", "rate-240", "strength-0.5", "strength-1.5", "budget-0.25", "budget-4"):
        t = table(label)
        both = [p for p in usual if p in t]
        if len(both) > 2:
            same = np.array([cause[a] == cause[b] for a, b in both])
            out[label] = {n: {"rank correlation": float(stats.spearmanr([usual[p][n] for p in both], [t[p][n] for p in both]).statistic), "mean score": float(np.mean([t[p][n] for p in both])), "usual mean score": float(np.mean([usual[p][n] for p in both])),
                              "gap": float(gap(np.array([t[p][n] for p in both]), same)) if same.any() and not same.all() else None} for n in SCALES}
    return out
