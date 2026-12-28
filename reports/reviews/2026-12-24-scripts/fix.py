"""Review check: would the proposed scoring repair experiment 3? Each score is the log of measured over expected pair speed, for three expectations
(gains multiply, add, add in speed squared); shuffle and cause-level tests must pass on all three. Also: milder runaways, mutes spread over causes.
Run: uv run --system-certs --no-project --python 3.13 --with numpy python fix.py"""
import numpy as np, design as D
from design import I, J, same, lab, S0, CAP, shuffle, cause, rng, B, C
def make(law, delta=0., between=0., top=(), noise=.05, spread=0):
    z = np.sqrt(between) * rng.normal(size=C)[lab] + np.sqrt(1 - between) * rng.normal(size=B)
    S = S0 * (1 + .8 * np.exp(.6 * z))
    for t in top: S[rng.integers(B)] = t
    a, b = S[I], S[J]
    P = {'times': a * b / S0, 'plus': a + b - S0, 'energy': np.sqrt(a * a + b * b - S0 * S0)}[law] * np.exp(-delta * same)
    for c in range(spread): P[rng.choice(np.flatnonzero(same & (lab[I] == c)))] = S0      # one mutually muted pair in each of 'spread' causes
    P = np.minimum(P * np.exp(rng.normal(0, noise, len(P))), CAP); S = np.minimum(S * np.exp(rng.normal(0, noise / 3, B)), CAP)
    a, b = S[I], S[J]
    old = [np.log(P * S0 / (a * b)), P - a - b + S0]
    e = np.sqrt(np.maximum(a * a + b * b - S0 * S0, 1)); new = [old[0], np.log(P / np.maximum(a + b - S0, 1)), np.log(P / e)]
    return old, new
def run(n=400, **k):
    o = w = 0
    for _ in range(n):
        old, new = make(**k); o += all(shuffle(s) and cause(s) for s in old); w += all(shuffle(s) and cause(s) for s in new)
    print(f"{str(k):75s} SUPPORTED by the present rule {o/n:.2f}   by the proposed rule {w/n:.2f}", flush=True)
if __name__ == '__main__':
    print('no cause-specific interaction (want at most .05)')
    for law in ('times', 'plus', 'energy'):
        for between in (0., .6): run(law=law, between=between)
    print('one mutually muted pair in each of k causes, nothing else')
    for spread in (4, 6, 8): run(law='times', spread=spread)
    print('true loss for same-cause pairs, one or two fast blocks (solo speed in m/s)')
    for top in ((), (80,), (300,), (3000,), (3000, 30000)):
        for delta in (.1, .2): run(law='times', delta=delta, top=top)
    for delta in (.1, .2): run(law='energy', delta=delta, between=.3)
