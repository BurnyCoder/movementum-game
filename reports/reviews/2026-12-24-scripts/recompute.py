"""Review check: recompute the numbers of the preregistration. Standard library only."""
from math import comb  # file is not called numbers.py, because that name hides a standard module that NumPy needs
def tail(k,n,p): return sum(comb(n,i)*p**i*(1-p)**(n-i) for i in range(k,n+1))
def cp(k,n,a=.05):
    def solve(f):
        lo,hi=0.,1.
        for _ in range(100):
            m=(lo+hi)/2
            lo,hi=(m,hi) if f(m) else (lo,m)
        return lo
    return solve(lambda p: tail(k,n,p)<a/2), solve(lambda p: 1-tail(k+1,n,p)>a/2)
for p in (.5,.62,.7,.8,.9): print(f"P(X>=24 | 30, {p}) = {tail(24,30,p):.4f}")
for k,n in ((24,30),(27,30),(29,30),(58,93)): print(k,n,"CP",[round(x,3) for x in cp(k,n)])
print("pairs",comb(32,2),"same",8*comb(4,2),"diff",comb(32,2)-48)
S=10;R=1500;ms=.020;cores=14
parts=dict(pairs=496*S*R, singles_and_empty=33*S*2*R, self_pairs=32*S*R, strengths_half_and_double=32*2*S*2*R,
           neutral_with_32=4*32*S*R, sensitivity=40*4*(R*8+R*(.25+4)))
for k,v in parts.items(): print(f"{k:28s}{v:>12,.0f} runs {v*ms/3600/cores:6.2f} h on {cores} cores")
t=sum(parts.values()); print(f"total {t:,.0f} runs, {t*ms/3600/cores:.1f} h;  old plan 496 x 20 x 5000: {496*20*5000*ms/3600/cores:.1f} h")
print("exp 4:",3*10*20000*ms/3600/cores,"h without the tick-rate re-runs")
