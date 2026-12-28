"""Which blocks differ from an earlier version of the project, and in what?

    python analysis/changed_rows.py [tag] [parts]

Compares data/tricks with the same files at a git tag (forms-frozen by default) and writes results/validation/changed-rows.json.
With a number of parts it also writes the source-code blocks whose rules changed to research/raw/rivals/repeat-N.json,
each with its earlier review, for the agents that judge the rival causes again (reports/preregistration.md, "The repetition").
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# What the simulation sees of a block. A change of texts, sources or the demo's hands is not a change of rules.
RULES = ("rules", "things", "units", "controls", "body", "rate", "order", "collide", "signed")


def git(*words):
    return subprocess.run(["git", *words], capture_output=True, cwd=ROOT, check=True).stdout.decode("utf8")


def compare(tag):
    """The blocks at the tag and now, by name."""
    now = [json.loads(f.read_text(encoding="utf8")) for f in sorted((ROOT / "data/tricks").glob("*.json"))]
    then = [json.loads(git("show", f"{tag}:{f}")) for f in git("ls-tree", "--name-only", tag, "data/tricks/").split()]
    old, new = ({b["id"]: b for blocks in files for b in blocks} for files in (then, now))
    assert set(old) == set(new), f"blocks were added or removed: {set(old) ^ set(new)}"
    return old, new


def main(tag="forms-frozen", parts=0):
    old, new = compare(tag)
    differs = lambda i, *keys: any(old[i].get(k) != new[i].get(k) for k in keys)
    control = lambda b: (b.get("demo") or {}).get("control")
    hands = lambda b: (b.get("demo") or {}).get("hands")
    # Which slider of which rule the predicted cause sets. The expected range is left out: it only checks the demo.
    fixed = lambda b: {k: v for k, v in (control(b) or {}).items() if k != "expect"}
    source = [i for i in new if new[i]["badge"] == "source code"]
    out = {
        "since": tag, "blocks": len(new), "changed at all": sum(old[i] != new[i] for i in new),
        "rules": [i for i in new if differs(i, *RULES)], "rules of source-code blocks": [i for i in source if differs(i, *RULES)],
        "hands": [i for i in new if hands(old[i]) != hands(new[i])], "controls": [i for i in new if fixed(old[i]) != fixed(new[i])],
        "rivals": [i for i in new if differs(i, "rivals")], "causes": [i for i in new if differs(i, "cause")], "badges": [i for i in new if differs(i, "badge")],
    }
    (ROOT / "results/validation/changed-rows.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf8", newline="\n")
    print({k: v if not isinstance(v, list) or len(v) < 12 else f"{len(v)} blocks" for k, v in out.items()})
    if parts:
        review = json.loads((ROOT / "research/rival-review.json").read_text(encoding="utf8"))
        again = [i for i in out["rules of source-code blocks"] if i in review]
        folder = ROOT / "research/raw/rivals"
        folder.mkdir(parents=True, exist_ok=True)
        for n in range(parts):
            part = [{**new[i], "earlier review": review[i]} for i in again[n::parts]]
            (folder / f"repeat-{n + 1}.json").write_text(json.dumps(part, ensure_ascii=False, indent=1), encoding="utf8", newline="\n")
            print(f"repeat-{n + 1}.json: {len(part)} blocks")


if __name__ == "__main__":
    main(*sys.argv[1:2], *map(int, sys.argv[2:3]))
