"""Writes invented raw results in the format of the experiments, to test the analysis and the figures before real results exist. Usage: invent.py <folder>"""
import json
import sys
from pathlib import Path

import numpy as np

out, rng = Path(sys.argv[1]), np.random.default_rng(3)
CAUSES = ["one-way limit", "missing limit", "skipped loss", "misdirected correction", "repeated bonus", "height into speed", "stored value", "outside push"]


def write(path, data):
    file = out / path
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text("\n".join(map(json.dumps, data)) + "\n" if path.endswith("jsonl") else json.dumps(data), encoding="utf8")


# Experiment 1
tasks = [{"task": n, "gain": n, "cause": n, "decoy": n > 30, "title": f"t{n}", "game": "g", "source": "s"} for n in range(1, 41)]
write("generality/tasks.json", tasks)
for r in "ab":
    fits = {str(n): bool(rng.random() < (0.7 if n <= 30 else 0.2)) for n in range(1, 41)}
    write(f"generality/verdict-{r}.json", {k: {"fits": v} for k, v in fits.items()})
    write(f"generality/verdict-kick-{r}.json", {k: {"fits": bool(rng.random() < 0.2)} for k in fits})
    write(f"generality/judge-{r}.json", {k: {"rows": bool(rng.random() < 0.85), "kick": True} for k in fits})
    write(f"generality/screen-{r}.json", {str(n): bool(rng.random() < 0.3) for n in range(1, 200)})
    for n in range(1, 41):
        for kind in ("rows", "kick"):
            write(f"generality/attempts/{r}/{kind}-{n}-1.json", {"rater": r, "kind": kind, "task": n, "attempt": 1, "problems": [], "gain": 0.5, "left": 0.0})

# Experiment 2
runs, blocks = [], []
for b in range(120):
    blocks.append({"block": f"b{b}", "cause": CAUSES[b % 8], "read": "speed", "unit": "m/s", "sign": 1, "strong": int(rng.integers(0, 3)), "allOff": bool(rng.random() < 0.35)})
    for c, left in {"without": 0, "full": 1, "cause": rng.choice([0, 0, 0, 0.3]), "rival 1": rng.choice([1, 1, 1, 0.3]), "rival 2": 1, "all rivals": 0.8, "random": rng.choice([1, 0.4])}.items():
        runs += [{"key": f"b{b}|{c}|{s}", "value": 10 + 20 * left + rng.normal(0, 0.2)} for s in range(6)]
write("cause/runs.jsonl", runs)
write("cause/blocks.json", blocks)

# Experiment 3
names = [(f"trick {i}", CAUSES[i // 4]) for i in range(32)]
alone = {n: 14 * (1.2 + 2 * rng.random()) for n, _ in names} | {"empty": 13.7}
write("pairs/chosen.json", {"blocks": [{"block": n, "cause": c, "forms": ["pull" if i % 3 else "kick"]} for i, (n, c) in enumerate(names)], "causes": CAUSES, "dropped": []})
single = lambda extra=1: [{"key": f"2|{n}|{s}", "held": v * extra} for n, v in alone.items() for s in range(1, 11)]
write("pairs/pairs-singles.jsonl", single())
write("pairs/strengths-singles.jsonl", [{"key": f"2|{n}*2|{s}", "held": v * 1.2} for n, v in alone.items() if n != "empty" for s in range(1, 11)])
pair = lambda a, b, same: alone[a] * alone[b] / alone["empty"] * np.exp((-0.35 if same else -0.1) + rng.normal(0, 0.1))
pairs = [(a, b, ca == cb) for i, (a, ca) in enumerate(names) for b, cb in names[i + 1:]]
write("pairs/pairs.jsonl", [{"key": f"{a}|{b}|{s}", "held": v} for a, b, same in pairs for v in [pair(a, b, same)] for s in range(1, 11)])
for label in ("usual", "rate-60", "strength-0.5"):
    k = label.removeprefix("strength-") if label.startswith("strength") else ""
    write(f"pairs/sensitivity-{label}-singles.jsonl", [{"key": f"2|{n}{f'*{k}' if k and n != 'empty' else ''}|{s}", "held": v} for n, v in alone.items() for s in (1, 2)])
    write(f"pairs/sensitivity-{label}.jsonl", [{"key": f"{a}{f'*{k}' if k else ''}|{b}{f'*{k}' if k else ''}|{s}", "held": pair(a, b, same)} for a, b, same in pairs[:40] for s in (1, 2)])

# Experiment 4
for_method = {"map-elites": 260, "random": 230, "hill climbing": 200}
write("map/runs.jsonl", [{"key": f"{m}|{s}", "method": m, "seed": s, "qd": q, "coverage": q / 500, "best": 100.0, "history": [[200 * i, q * (i / 100) ** 0.3, 70, 100] for i in range(1, 101)]} for m, base in for_method.items() for s in range(1, 21) for q in [base + rng.normal(0, 12)]])

write("validation/compare.json", [{"id": f"block-{i}", "ours": 10.0, "second": None if i == 5 else 10 + d, "off": d / 10, "same": bool(d < 0.1)} for i, d in enumerate(np.abs(rng.normal(0, 0.05, 28)))])
