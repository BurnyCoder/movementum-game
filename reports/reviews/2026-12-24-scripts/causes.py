"""Review check of experiment 2: how often does search noise alone make a correct block fail? Run: uv run --no-project --with numpy python causes.py"""
import numpy as np
rng = np.random.default_rng(1)
n = 200_000
print("A perfect block: the predicted fix returns the speed to 'without' exactly. Chance that 'remaining gain' is still 10% or more:")
for gain in (1, 2, 5, 20):
    row = []
    for sd in (.05, .1, .2, .4):     # spread between seeds of one search, m/s; the best of 5 seeds counts in every condition
        best = lambda mean: mean + sd * rng.normal(size=(n, 5)).max(1)
        w, f, full = best(7), best(7), best(7 + gain)
        row.append(((f - w) / (full - w) >= .1).mean())
    print(f"  true gain {gain:>2} m/s, seed SD .05/.1/.2/.4 m/s:", ' '.join(f"{x:.2f}" for x in row))
print("Chance that at least 80% of 40 perfect blocks pass, if each fails by noise with probability q:")
from math import comb
for q in (.05, .1, .2, .3): print(f"  q {q}: {sum(comb(40,k)*q**k*(1-q)**(40-k) for k in range(0, 9)):.2f}")
