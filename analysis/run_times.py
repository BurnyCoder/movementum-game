"""
Takes the length of every experiment step out of the log of a run, for the table of runs (reports/runs.md). The log itself is not kept in the repository.
    python analysis/run_times.py <logs/experiments.log> <results/first/times.json>
The lines it needs come from experiments/pool.ts: "<file>: 1632 jobs, 1632 to do" and "<file>: done in 48.8 minutes".
"""
import json
import re
import sys
from pathlib import Path

steps, begun = [], {}
for line in Path(sys.argv[1]).read_text(encoding="utf8").splitlines():
    if m := re.match(r"(\S+) (results/\S+): (\d+) jobs, (\d+) to do", line):
        begun[m[2]] = {"file": m[2], "jobs": int(m[3]), "started": m[1], "to do": int(m[4])}
    elif m := re.match(r"\S+ (results/\S+): done in ([\d.]+) minutes", line):
        steps.append({**begun.pop(m[1]), "minutes": float(m[2])})
if begun:
    sys.exit(f"Steps without an end: {', '.join(begun)}")
if resumed := [s["file"] for s in steps if s["to do"] != s["jobs"]]:
    print("A part of these searches was there already, so their times are those of the rest:", ", ".join(resumed))
Path(sys.argv[2]).write_text(json.dumps(steps, indent=1) + "\n", encoding="utf8", newline="\n")
print(f"{len(steps)} steps, {sum(s['minutes'] for s in steps) / 60:.1f} hours")
