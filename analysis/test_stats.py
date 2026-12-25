"""
Checks the statistics on invented data with a known answer: uv run --system-certs --python 3.13 --with-requirements analysis/requirements.txt python analysis/test_stats.py
False alarms must stay near 5% when both tests are required, a real gap must be found, and the interval must cover the truth about 95% of the time.
"""
import numpy as np

from cause import judge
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

about = {"block": "x", "cause": "c", "read": "speed", "unit": "m/s", "sign": 1, "strong": 1, "allOff": False}
runs = lambda without, full, cause, r1, r2: {"without": {"0": without, "1": without}, "full": {"0": full, "1": full, "2": full}, "cause": {"0": cause}, "rival 1": {"0": r1}, "rival 2": {"0": r2}}
assert judge(about, runs(10, 20, 10.5, 20, 15.1))["passes"]
assert judge(about, runs(10, 20, 11.5, 20, 20))["failed"] == "cause does not matter enough"
assert judge(about, runs(10, 20, 10, 10.5, 20))["failed"] == "rival needed"
assert judge(about, runs(10, 20, 10, 14, 20))["failed"] == "rival partly needed"
assert judge(about, runs(10, 10.5, 10, 14, 20))["dropped"] == "gain too small"
assert judge(about | {"sign": -1}, runs(-10, -20, -10, -20, -20))["passes"]
assert judge(about | {"strong": 0}, runs(10, 20, 10, 20, 20))["dropped"] == "no strong rival"
assert abs(gap(np.array([1.0, 3.0]), np.array([True, False])) - 2) < 1e-12

assert abs(kappa([1, 1, 0, 0], [1, 1, 0, 0])["kappa"] - 1) < 1e-12 and abs(kappa([1, 1, 0, 0], [1, 0, 1, 0])["kappa"]) < 1e-12
assert measured({"problems": [], "gain": 0.3, "left": 0.05}) and not measured({"problems": [], "gain": 0.05, "left": 0}) and not measured({"problems": [], "gain": 0.3, "left": 0.4})
print("all checks passed")
