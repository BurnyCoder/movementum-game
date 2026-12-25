"""Reads the raw results that the experiments wrote (results/), and small helpers that all analyses share."""
import json
import os
from pathlib import Path

import numpy as np
from scipy import stats

ROOT = Path(__file__).resolve().parent.parent
RESULTS = Path(os.environ.get("RESULTS", ROOT / "results"))  # the checks point this to invented data


def lines(path, expected=None):
    """All lines of a .jsonl file as dictionaries, by key. Nothing is judged from an unfinished experiment: a missing file, a failed run, fewer lines
    than the program had jobs, or keys other than the expected ones stop the analysis."""
    out = {r["key"]: r for r in map(json.loads, (RESULTS / path).read_text(encoding="utf8").splitlines())}
    failed, jobs = [k for k, r in out.items() if "error" in r], read(Path(path).parent / "version.json")["jobs"][Path(path).name]
    if len(out) < jobs:
        raise ValueError(f"{path}: {len(out)} of {jobs} runs are there")
    missing, extra = (set(expected) - set(out), set(out) - set(expected)) if expected is not None else ((), ())
    if failed or missing or extra:
        raise ValueError(f"{path}: {len(failed)} failed runs, {len(missing)} missing, {len(extra)} that nobody expected, such as {[*failed, *missing, *extra][:3]}")
    return out


def read(path):
    file = RESULTS / path
    return json.loads(file.read_text(encoding="utf8")) if file.exists() else None


def share(k, n):
    """k of n with a 95% Clopper-Pearson interval (exact binomial, https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html)."""
    if n == 0:
        return {"k": 0, "n": 0, "share": None, "low": None, "high": None}
    ci = stats.binomtest(k, n).proportion_ci(0.95, method="exact")
    return {"k": int(k), "n": int(n), "share": k / n, "low": float(ci.low), "high": float(ci.high)}


def percentiles(samples):
    """95% percentile interval of bootstrap samples."""
    return [float(x) for x in np.nanpercentile(samples, [2.5, 97.5])]
