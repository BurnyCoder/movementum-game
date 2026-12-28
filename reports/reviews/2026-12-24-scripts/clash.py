"""Review check: false 'supported' when tag clashes occur at the rates seen in rows_now.py (same cause 9.2%, different cause 3.5%) and nothing else happens."""
import numpy as np
from design import I, J, same, S0, shuffle, cause, rng, B
def rate(both, n=400):
    k = 0
    for _ in range(n):
        S = S0 * (1 + .8 * np.exp(.6 * rng.normal(size=B))); a, b = S[I], S[J]
        P = np.where(rng.random(len(I)) < np.where(same, .092, .035), S0 if both else np.maximum(a, b), a * b / S0) * np.exp(rng.normal(0, .05, len(I)))
        k += all(shuffle(s) and cause(s) for s in (np.log(P * S0 / (a * b)), P - a - b + S0))
    return k / n
print('clash removes both gains:', rate(True), ' only the smaller gain:', rate(False))
