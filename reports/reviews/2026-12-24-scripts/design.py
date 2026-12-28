"""Review check of experiment 3: how often would the planned four tests say "supported" in worlds without any cause-specific interaction,
and how often in a world with one? Run: uv run --no-project --with numpy python design.py   (about 2 minutes; add --system-certs if the certificate is refused)"""
import numpy as np
rng = np.random.default_rng(20261224)
B, C = 32, 8
lab = np.repeat(np.arange(C), 4)
I, J = np.triu_indices(B, 1)
same = lab[I] == lab[J]
K = np.array([(p := rng.permutation(lab))[I] == p[J] for _ in range(999)])
X = np.zeros((len(I), B)); X[np.arange(len(I)), I] = X[np.arange(len(I)), J] = 1
Q = np.eye(len(I)) - X @ np.linalg.pinv(X)
def shuffle(s):
    gap = s[~same].mean() - s[same].mean()
    null = (s.sum() - K @ s) / 448 - (K @ s) / 48
    return (1 + (null >= gap - 1e-12 * abs(gap)).sum()) / 1000 < .05
def cause(s):
    r = Q @ s; d = []
    for c in range(C):
        a, b = lab[I] == c, lab[J] == c
        d.append(r[a ^ b].mean() - r[a & b].mean())
    d = np.array(d); return d.mean() / (d.std(ddof=1) / np.sqrt(C)) > 1.8946
S0, CAP = 7.0, 1e6
def world(law, delta=0., between=0., runaway=0, noise=.05, muted=0):
    """Solo gains: factor over S0, log-normal (median 1.8 extra log-SD .6), 'between' = share of that variance that sits between causes.
    law 'times': gains multiply; 'plus': gains add; 'energy': gains add in speed squared. delta: same-cause pairs lose this much log speed.
    runaway: number of blocks with solo speeds of 1e3..1e5 m/s. muted: same-cause pairs that switch each other off (S_ab = S0)."""
    z = np.sqrt(between) * rng.normal(size=C)[lab] + np.sqrt(1 - between) * rng.normal(size=B)
    S = S0 * (1 + .8 * np.exp(.6 * z))
    if runaway:
        w = rng.choice(B, runaway, replace=False); S[w] = 10 ** rng.uniform(3, 5, runaway)
    a, b = S[I], S[J]
    P = {'times': a * b / S0, 'plus': a + b - S0, 'energy': np.sqrt(a * a + b * b - S0 * S0)}[law]
    P = P * np.exp(-delta * same)
    if muted:
        P[rng.choice(np.flatnonzero(same & (lab[I] < max(1, -(-muted // 6)))), muted, replace=False)] = S0
    P = np.minimum(P * np.exp(rng.normal(0, noise, len(P))), CAP); S = np.minimum(S * np.exp(rng.normal(0, noise / 3, B)), CAP)
    a, b = S[I], S[J]
    return np.log(P * S0 / (a * b)), P - a - b + S0
def run(n=600, **k):
    t = []
    for _ in range(n):
        m, p = world(**k); t.append((shuffle(m), cause(m), shuffle(p), cause(p)))
    t = np.array(t)
    print(f"{str(k):78s} mult shuffle {t[:,0].mean():.2f} cause {t[:,1].mean():.2f} | add shuffle {t[:,2].mean():.2f} cause {t[:,3].mean():.2f} | SUPPORTED {t.all(1).mean():.2f}  none {(~t).all(1).mean():.2f}", flush=True)
if __name__ == '__main__':
    print('A. no cause-specific interaction (SUPPORTED should be at most .05)')
    for law in ('times', 'plus', 'energy'):
        for between in (0., .3, .6): run(law=law, between=between)
    print('B. same-cause pairs that mute each other, otherwise gains multiply or add')
    for law in ('times', 'energy'):
        for muted in (3, 6, 12): run(law=law, muted=muted)
    print('C. a true loss for same-cause pairs: power, without and with runaway blocks')
    for runaway in (0, 1, 2, 4):
        for delta in (.1, .2, .4): run(law='times', delta=delta, runaway=runaway)
