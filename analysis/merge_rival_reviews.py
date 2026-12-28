"""Puts the second blind reviews (research/raw/rivals/repeat-review-N.json) into research/rival-review.json, the file that experiment 2 reads.

What it does: every reviewed block's entry is replaced as a whole; blocks nobody looked at again keep their first review. It also writes down
what changed, so that the preregistration and the paper can count it.
How it fits in: analysis/changed_rows.py writes the lists the reviewers read; experiments/cause.ts reads the merged file.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW, REVIEW = ROOT / "research/raw/rivals", ROOT / "research/rival-review.json"


def usable(entry: dict) -> bool:
    """Can the block be tested? It needs one rival that somebody could seriously believe."""
    return "strong" in entry["rivals"] or bool(entry["add"])


def main() -> None:
    merged = json.loads(REVIEW.read_text(encoding="utf8"))
    changes = {"looked at again": 0, "verdicts changed": [], "third rivals changed": [], "no longer testable": [], "testable now": []}
    for path in sorted(RAW.glob("repeat-review-*.json")):
        for block, new in json.loads(path.read_text(encoding="utf8")).items():
            old = merged.get(block)
            changes["looked at again"] += 1
            if old:
                changes["verdicts changed"] += [{"block": block, "rival": i + 1, "before": a, "now": b} for i, (a, b) in enumerate(zip(old["rivals"], new["rivals"], strict=True)) if a != b]
                if old["add"] != new["add"]:
                    changes["third rivals changed"].append(block)
                if usable(old) != usable(new):
                    changes["testable now" if usable(new) else "no longer testable"].append(block)
            merged[block] = new
    # One block per line, so that a change of one block is a change of one line.
    lines = ",\n".join(f"{json.dumps(block)}: {json.dumps(entry, ensure_ascii=False)}" for block, entry in sorted(merged.items()))
    REVIEW.write_text("{\n" + lines + "\n}\n", encoding="utf8", newline="\n")
    out = ROOT / "results/validation/second-rival-review.json"
    # Run twice, the script would find nothing left to change; the first list stays.
    if changes["verdicts changed"] or changes["third rivals changed"]:
        out.write_text(json.dumps(changes, ensure_ascii=False, indent=1) + "\n", encoding="utf8", newline="\n")
    print({k: v if isinstance(v, int) else len(v) for k, v in changes.items()}, changes["no longer testable"], changes["testable now"])


if __name__ == "__main__":
    main()
