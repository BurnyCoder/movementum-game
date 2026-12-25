"""
Checks the statistics on invented data with a known answer: uv run --system-certs --python 3.13 --with-requirements analysis/requirements.txt python analysis/test_stats.py
False alarms must stay near 5% when both tests are required, a real gap must be found, and the interval must cover the truth about 95% of the time.
"""
import tempfile
from pathlib import Path

import numpy as np

from cause import NOISY, judge
from data import lines
from generality import kappa, measured
from pairs import bootstrap, cause_test, gap, shuffle_test

rng = np.random.default_rng(3)
labels = np.repeat(np.arange(8), 4)
i, j = np.triu_indices(32, 1)
same = labels[i] == labels[j]


def scores(h, true_gap):
    """Block effects, an effect per pair of causes (SD h), noise, and a true gap."""
    u, c = rng.normal(0, 1, 32), np.triu(rng.normal(0, h, (8, 8)))
    c = c + np.triu(c, 1).T
    return u[i] + u[j] + c[labels[i], labels[j]] + rng.normal(0, 1, len(i)) - true_gap * same


def both(s):
    return shuffle_test(s, i, j, labels, rng, 199) < 0.05 and cause_test(s, i, j, labels)[0] < 0.05


false_alarms = {h: np.mean([both(scores(h, 0)) for _ in range(400)]) for h in (0, 0.5, 1)}
power = np.mean([both(scores(0, 1)) for _ in range(100)])
covered = np.mean([low <= 0.5 <= high for low, high in (bootstrap(scores(0.5, 0.5), i, j, labels, rng, samples=300) for _ in range(200))])
print("false alarms", false_alarms, "power", power, "interval covers", covered)
assert all(x < 0.09 for x in false_alarms.values()) and power > 0.95 and 0.86 < covered <= 1

about = {"block": "x", "cause": "c", "read": "speed", "unit": "m/s", "sign": 1, "strong": 1, "allOff": False, "random": None, "rivals": [{"verdict": "strong"}, {"verdict": "weak"}]}
steady = lambda x: {"0": x, "1": x, "2": x}
runs = lambda without, full, cause, r1, r2: {"without": steady(without), "full": steady(full), "cause": steady(cause), "rival 1": steady(r1), "rival 2": steady(r2)}
assert judge(about, runs(10, 20, 10.5, 20, 15.1))["passes"]
assert judge(about, runs(10, 20, 11.5, 20, 20))["failed"] == "cause does not matter enough"
assert judge(about, runs(10, 20, 10, 10.5, 20))["failed"] == "rival needed"
assert judge(about, runs(10, 20, 10, 14, 20))["failed"] == "rival partly needed"
assert judge(about, runs(10, 10.5, 10, 14, 20))["dropped"] == "gain too small"
assert judge(about, runs(100, 105, 10, 14, 20))["dropped"] == "gain under 10%"
assert judge(about, runs(10, 10, 5, 10, 10))["dropped"] == "the walking rules already contain the trick"
assert judge(about | {"sign": -1}, runs(-10, -20, -10, -20, -20))["passes"]
assert judge(about | {"untested": "no strong rival"}, {})["dropped"] == "no strong rival"
# A rival that the trick needs anyway is judged apart, and noise in either condition drops a block out.
needed = judge(about | {"rivals": [{"verdict": "strong"}, {"verdict": "needed"}]}, runs(10, 20, 10, 20, 10))
assert needed["passes"] and not needed["passes with needed rivals"]
assert judge(about, runs(10, 20, 10, 20, 20) | {"without": {"0": 5, "1": 10, "2": 8}})["dropped"] == NOISY
assert abs(gap(np.array([1.0, 3.0]), np.array([True, False])) - 2) < 1e-12

assert abs(kappa([1, 1, 0, 0], [1, 1, 0, 0])["kappa"] - 1) < 1e-12 and abs(kappa([1, 1, 0, 0], [1, 0, 1, 0])["kappa"]) < 1e-12
assert measured({"problems": [], "gain": 0.3, "left": 0.05}) and not measured({"problems": [], "gain": 0.05, "left": 0}) and not measured({"problems": [], "gain": 0.3, "left": 0.4})
# An unfinished or failed experiment must stop the analysis instead of being judged.
import data

with tempfile.TemporaryDirectory() as folder:
    data.RESULTS = Path(folder)
    (data.RESULTS / "version.json").write_text('{"jobs": {"runs.jsonl": 2}}')
    for text in ('{"key": "a", "value": 1}\n', '{"key": "a", "value": 1}\n{"key": "b", "error": "x"}\n', '{"key": "a", "value": 1}\n{"key": "c", "value": 1}\n'):
        (data.RESULTS / "runs.jsonl").write_text(text)
        try:
            lines("runs.jsonl", ["a", "b"])
        except ValueError:
            continue
        raise AssertionError("an unfinished file was accepted: " + text)
print("all checks passed")
