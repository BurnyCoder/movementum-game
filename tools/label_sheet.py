"""
Experiment 3: writes the sheets for the blind second labels: every eligible block with its texts and rules, but without the fields that would give the
first label away (cause, why, rivals, control), as the preregistration says ("Labels"). Usage: python tools/label_sheet.py <folder with data/ and results/> <out folder>
"""
import json
import sys
from pathlib import Path

home, out = Path(sys.argv[1]), Path(sys.argv[2])
SHOWN, HIDDEN, PER_FILE = ("id", "name", "game", "plain", "how", "note", "units", "replaces", "rules"), {"cause", "why", "rivals", "control"}, 60
eligible = [b["block"] for b in json.loads((home / "results/pairs/eligible.json").read_text(encoding="utf8"))["blocks"] if b["eligible"]]
blocks = {b["id"]: b for f in (home / "data/tricks").glob("*.json") for b in json.loads(f.read_text(encoding="utf8"))}


def bare(x):
    """The same data without the hidden fields, at every depth."""
    return {k: bare(v) for k, v in x.items() if k not in HIDDEN} if isinstance(x, dict) else [bare(v) for v in x] if isinstance(x, list) else x


out.mkdir(parents=True, exist_ok=True)
sheet = [bare({k: blocks[i][k] for k in SHOWN if k in blocks[i]}) for i in sorted(eligible)]
for n in range(0, len(sheet), PER_FILE):
    (out / f"blocks-{n // PER_FILE + 1}.txt").write_text("\n".join(json.dumps(b, ensure_ascii=False) for b in sheet[n : n + PER_FILE]) + "\n", encoding="utf8", newline="\n")
print(len(sheet), "blocks")
