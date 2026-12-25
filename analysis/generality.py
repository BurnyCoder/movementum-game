"""
Experiment 1: do the forms fit glitches they were not made for? Rules: reports/preregistration.md, "Experiment 1".
An entry fits if a stored attempt of one rater passes the measured tests and the other rater accepts the rows.
"""
import json
from collections import Counter

from data import RESULTS, read, share

FOLDER = "generality"
RATERS = {"a": "b", "b": "a"}  # rater -> who judges the rows


def kappa(x, y):
    """Cohen's kappa of two lists of yes and no (Cohen 1960, https://doi.org/10.1177/001316446002000104)."""
    n = len(x)
    agree = sum(p == q for p, q in zip(x, y)) / n
    chance = (sum(x) * sum(y) + (n - sum(x)) * (n - sum(y))) / n**2
    return {"agreement": agree, "kappa": (agree - chance) / (1 - chance) if chance < 1 else None, "n": n}


def measured(attempt, less=False):
    """Conditions 1, 4 (at least 10% more, or less where less is the gain) and 5 (under 10% of the gain is left without the cause)."""
    if attempt["problems"] or attempt["gain"] is None:
        return False
    return (-attempt["gain"] if less else attempt["gain"]) >= 0.1 and attempt["left"] < 0.1


def attempts():
    """(rater, kind, task) -> stored attempts, in order"""
    out = {}
    for file in sorted((RESULTS / FOLDER / "attempts").glob("*/*.json")):
        a = json.loads(file.read_text(encoding="utf8"))
        out.setdefault((a["rater"], a["kind"], a["task"]), []).append(a)
    return out


def analyse():
    tasks = read(f"{FOLDER}/tasks.json")
    judged = {r: read(f"{FOLDER}/judge-{r}.json") for r in RATERS}
    if not tasks or not all(judged.values()):
        return None
    tried = attempts()
    said = {("rows", r): read(f"{FOLDER}/verdict-{r}.json") for r in RATERS} | {("kick", r): read(f"{FOLDER}/verdict-kick-{r}.json") for r in RATERS}
    rows = []
    for t in tasks:
        n, row = str(t["task"]), dict(t)
        for kind in ("rows", "kick"):
            for rater, judge in RATERS.items():
                claims = said[kind, rater][n]
                passes = any(measured(a, claims.get("less", False)) for a in tried.get((rater, kind, t["task"]), []))
                verdict = judged[judge].get(n, {})
                row[f"{kind} {rater}"] = bool(claims["fits"] and passes and verdict.get(kind) and not verdict.get("disputed"))
                row[f"{kind} {rater} claimed"] = bool(claims["fits"])
            row[kind] = row[f"{kind} a"] or row[f"{kind} b"]
        rows.append(row)
        rows[-1]["disputed"] = any(judged[r].get(n, {}).get("disputed", False) for r in RATERS)
    real, decoys = [r for r in rows if not r["decoy"]], [r for r in rows if r["decoy"]]
    why = (read(f"{FOLDER}/reasons.json") or {"reasons": {}})["reasons"]  # exploratory, see the file
    for r in rows:
        r["why not"] = why.get(str(r["task"]))
    count = lambda what, among: share(sum(r[what] for r in among), len(among))
    screens = [read(f"{FOLDER}/screen-{r}.json") for r in RATERS]
    last = max(max(t["gain"], t["cause"]) for t in tasks)
    fits = count("rows", real)
    if why and {str(r["task"]) for r in real if not r["rows"]} != why.keys():
        raise ValueError("reasons.json does not name exactly the glitches that did not fit")
    # An agent that knew the source texts compared the cards with them afterwards.
    cards, about = read(f"{FOLDER}/card-check.json") or {}, "source gives a mechanism"
    entry = lambda r, k: cards.get(str(r[k]), {})
    return {
        "cards": {"checked": len(cards), "faithful": sum(c["faithful"] for c in cards.values()), "not faithful": sum(not c["faithful"] for c in cards.values()),
                  "could change a verdict": sum(c["could change a verdict"] for c in cards.values()), "of these real glitches": sum(entry(r, "gain").get("could change a verdict", False) for r in real),
                  about: {k: count("rows", [r for r in real if entry(r, "cause").get(about) == k]) for k in ("yes", "partly", "no")},
                  # How often the checker agrees where the author of the forms wrote that the source gives no mechanism.
                  "same view on no mechanism": share(sum(entry(r, "cause").get(about) == "no" for r in real if r["why not"] == "the source gives no mechanism"), sum(r["why not"] == "the source gives no mechanism" for r in real)),
                  "no movement gain": sum(not entry(r, "gain").get("is a movement gain", True) for r in real)},
        "tasks": rows, "fits": fits, "only kicks": count("kick", real), "decoys that fit": count("rows", decoys),
        "decision": "supported" if fits["k"] >= 24 else "not supported", "why not": dict(Counter(why.values()).most_common()),
        "claimed by rater": {r: count(f"rows {r} claimed", real) for r in RATERS}, "accepted by rater": {r: count(f"rows {r}", real) for r in RATERS},
        "agreement on the claims": kappa([r["rows a claimed"] for r in rows], [r["rows b claimed"] for r in rows]),
        "agreement without decoys": kappa([r["rows a claimed"] for r in real], [r["rows b claimed"] for r in real]),
        "screened": last, "agreement in screening": kappa(*[[bool(s[str(n)]) for n in range(1, last + 1)] for s in screens]),
        "attempts": {f"{kind} {r}": sum(len(v) for (rr, k, _), v in tried.items() if rr == r and k == kind) for kind in ("rows", "kick") for r in RATERS},
    }
