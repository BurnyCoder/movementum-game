"""
Turns the raw results into all numbers, tables and figures. One command:
    npm run analysis
Writes results/summary.json, results/tables/*.md and results/figures/*. Experiments that have not been run yet are skipped.
results/first/ holds experiments 2 to 4 on the version frozen before any result, results/{cause,pairs,map} their repetition after errors in the data had
been corrected (reports/preregistration.md, "What was done differently"). Both are judged by the same rules and shown side by side.
"""
import json
from collections import Counter

import cause
import figures
import generality
import maps
import pairs
import repeat
from data import RESULTS, ROOT, read
from fill import PAPER, fill, number, percent, tex_table


def table(name, head, rows):
    """A table in its own file, for Markdown and for LaTeX. fill.py puts it into the texts, so that no number is copied by hand."""
    text = "\n".join("| " + " | ".join(map(str, r)) + " |" for r in [head, ["---"] * len(head), *rows])
    file = RESULTS / "tables" / f"{name}.md"
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(text + "\n", encoding="utf8", newline="\n")
    folder = PAPER / "tables" if RESULTS == ROOT / "results" else file.parent
    folder.mkdir(exist_ok=True)
    (folder / f"{name}.tex").write_text(tex_table(head, rows), encoding="utf8", newline="\n")


def write_generality(r):
    table("generality", ["What was tried", "Glitches that fit"], [
        ["All twelve forms", percent(r["fits"])], ["Only the form `kick`", percent(r["only kicks"])], ["Decoys: a gain with the wrong cause", percent(r["decoys that fit"])],
        *[[f"Rater {x.upper()}: claimed, then accepted by the other rater", f"{r['claimed by rater'][x]['k']}, then {r['accepted by rater'][x]['k']}"] for x in "ab"]])
    if about := r["cards"].get("source gives a mechanism"):
        table("generality-mechanism", ["Does the source say why it happens? (view of the checker)", "Glitches", "Of these fit"], [[k, s["n"], s["k"]] for k, s in about.items()])
    if r["why not"]:
        table("generality-why", ["Why a glitch did not count as fitting", "Glitches"], list(r["why not"].items()))
    says = lambda t, x: "yes" if t[f"rows {x} claimed"] else "no"
    # The frame called the pages under /la/ those of the remake; they are about the first game (preregistration, "What was done differently").
    game = lambda t: "Link's Awakening" if "zeldaspeedruns.com/la/" in t["source"] else t["game"]
    table("generality-tasks", ["Glitch", "Game", "Rater A", "Rater B", "Result"], [
        [t["title"].rstrip("*"), game(t), says(t, "a"), says(t, "b"), "**fits**" if t["rows"] else t["why not"] or "does not fit"] for t in r["tasks"] if not t["decoy"]])
    figures.generality(r)


def write_cause(r, tag=""):
    table(f"{tag}cause", ["Blocks", "Prediction held"], [
        ["All tested blocks", percent(r["passed"])], ["The fix changes how the push works", percent(r["the fix changes how the push works"])], ["The fix takes the whole push away", percent(r["the fix takes the whole push away"])],
        ["One strong rival", percent(r["one strong rival"])], ["Two or more strong rivals", percent(r["two or more strong rivals"])], ["With the blocks whose seeds differ too much", percent(r["with the blocks whose seeds differ too much"])]])
    table(f"{tag}cause-conditions", ["What was fixed", "Gain gone (under 10% left)"], [
        ["The predicted cause", percent(r["cause removes the gain"])], ["All rivals together", percent(r["all rivals together remove the gain"])], ["A random slider of the block", percent(r["random slider removes the gain"])]])
    table(f"{tag}cause-failed", ["Block", "Cause", "Why it failed", "Left with the cause fixed", "Least left with a rival fixed"], [
        [b["block"], b["cause"], b["failed"], f"{100 * b['left']['cause']:.0f}%", f"{100 * min(v for c, v in b['left'].items() if c.startswith('rival')):.0f}%"] for b in r["blocks"] if "dropped" not in b and b["failed"]])
    table(f"{tag}cause-dropped", ["Why a block was not tested", "Blocks"], sorted(r["dropped"].items(), key=lambda x: -x[1]))
    figures.cause(r, f"{tag}cause")


def write_pairs(r, tag=""):
    keys = [("mean, different causes", "Mean, different causes"), ("mean, same cause", "Mean, same cause"), ("mean, trick with itself", "Mean, trick with itself"), ("gap", "Gap"), ("shuffle p", "p, shuffle test"), ("cause-level p", "p, cause-level test"), ("gap without pairs at the limit", "Gap without pairs at the limit"), ("gap by form (no shared form minus shared form)", "Gap by form instead of cause")]
    rows = [[label, *[number(s[k]) for s in r["scales"].values()]] for k, label in keys]
    rows.insert(4, ["95% interval of the gap, over causes", *[" to ".join(number(x) for x in s["interval, whole causes"]) for s in r["scales"].values()]])
    table(f"{tag}pairs", ["Score where 0 means:", *r["scales"]], rows)
    names = {b["block"]: b["cause"] for b in r["blocks"]}
    order = sorted(r["pairs"], key=lambda p: -p["gains multiply"])
    row = lambda p: [p["a"], p["b"], "same" if names[p["a"]] == names[p["b"]] else "different", *[number(p[k]) for k in ("S_a", "S_b", "S_ab")], number(p["gains multiply"], 2)]
    table(f"{tag}pairs-extremes", ["First trick", "Second trick", "Causes", "First alone, m/s", "Second alone, m/s", "Both, m/s", "Score"], [row(p) for p in order[:8] + order[-8:]])
    table(f"{tag}pairs-sensitivity", ["Changed setting", "Rank correlation with the usual scores", "Gap"], [[k, number(v["gains multiply"]["rank correlation"], 2), number(v["gains multiply"]["gap"], 2)] for k, v in r["sensitivity"].items()])
    figures.pairs(r, f"{tag}pairs")


def write_maps(r, tag=""):
    ends = r["methods"]
    table(f"{tag}maps", ["Method", "QD-score", "Filled cells", "Best speed, m/s"], [[m, *[f"{number(v[k]['median'])} ({' to '.join(number(q) for q in v[k]['quartiles'])})" for k in ("qd", "coverage", "best")]] for m, v in ends.items()])
    table(f"{tag}maps-differences", ["MAP-Elites minus", "Difference in QD-score", "95% interval"], [[m, number(d["difference"]), " to ".join(number(x) for x in d["interval"])] for m, d in r["qd: map-elites minus"].items()])
    figures.maps(r, f"{tag}maps")


def write_validation(rows):
    done = [r for r in rows if r["second"] is not None]
    table("validation", ["Block", "Our rows", "Separate version", "Difference"], [[r["id"], number(r["ours"], 5), number(r["second"], 5), f"{100 * r['off']:.2g}%" if r["second"] else "the separate version gains nothing"] for r in sorted(done, key=lambda r: r["off"])])
    figures.validation(rows)
    return {"compared": len(done), "same": sum(r["same"] for r in done), "without a second version": [r["id"] for r in rows if r["second"] is None], "different": [r["id"] for r in done if not r["same"]], "rows": rows}


def write_source_check():
    """Every block with the badge "source code" against its source: what the checkers found, and what a second agent per family confirmed and did."""
    found = [json.loads(f.read_text(encoding="utf8")) for f in sorted((RESULTS / "validation/source-check").glob("*.json"))]
    fixed = {f.stem: json.loads(f.read_text(encoding="utf8")) for f in (RESULTS / "validation/corrections").glob("*.json")}
    if not found:
        return None
    blocks, findings = [b for f in found for b in f["blocks"]], [(f["family"], m) for f in found for m in f["findings"]]
    large = {m["block"] for _, m in findings if m["effect"].startswith("changes")}
    out = {"blocks": len(blocks), "verdicts": Counter(b["verdict"] for b in blocks), "findings": len(findings), "kinds": Counter(m["kind"] for _, m in findings), "blocks with a large effect": len(large)}
    table("source-check", ["Kind of difference", "Findings"], [[k.capitalize(), n] for k, n in out["kinds"].most_common()])
    if fixed:
        again = [(family, x) for family, f in fixed.items() for x in f["findings"]]
        out |= {"looked at again": len(again), "second verdicts": Counter(x["verdict"] for _, x in again), "actions": Counter(x["action"] for _, x in again)}
        effect = {(f, m["nr"]): m["effect"].startswith("changes") for f, m in findings}
        real = {x["block"] for f, x in again if x["verdict"] in ("confirmed", "partly") and effect.get((f, x["nr"]))}
        out["blocks with a confirmed large effect"] = len(real)
        changed = json.loads((RESULTS / "validation/changed-rows.json").read_text(encoding="utf8"))  # written by analysis/changed_rows.py
        out |= {"blocks whose rules changed": len(changed["rules"]), "source-code blocks whose rules changed": len(changed["rules of source-code blocks"]), "blocks whose control sets something else": len(changed["controls"]), "blocks whose rivals set something else": len(changed["rivals"])}
        second = json.loads((RESULTS / "validation/second-rival-review.json").read_text(encoding="utf8"))  # written by analysis/merge_rival_reviews.py
        out["second rival review"] = {k: v if isinstance(v, int) else len(v) for k, v in second.items()}
        table("source-check-second", ["View of the second agent", "Findings"], [[k.capitalize(), n] for k, n in out["second verdicts"].most_common()])
        table("source-check-actions", ["What was done", "Findings"], [[k.capitalize(), n] for k, n in out["actions"].most_common()])
    return out


def write_public(rows, name):
    """Comparison with public packages: paths of a glide (largest difference over the whole flight), or one speed."""
    def cells(r):
        if "ticks" in r:
            return [r["what"], r["with"], f"up to {number(r['largest speed'], 4)}", f"never more than {number(r['largest difference'], 2)} apart", "yes" if r["same"] else "no"]
        return [r["what"], r["with"], number(r["ours"], 4), number(r["theirs"], 4), "yes" if r["same"] else "no"]
    table(name, ["Run", "Package", "Our rows (m/s)", "Package (m/s)", "Within 1%"], [cells(r) for r in rows])
    return {"compared": len(rows), "same": sum(r["same"] for r in rows), "different": [r["what"] for r in rows if not r["same"]]}


def blocks():
    return [b for f in sorted((ROOT / "data" / "tricks").glob("*.json")) for b in json.loads(f.read_text(encoding="utf8"))]


# What each cause means, in the words of the preregistration.
CAUSES = {
    "one-way limit": "a limit that does not look at every direction of your speed", "missing limit": "nothing holds the speed in this direction or state",
    "skipped loss": "friction or a speed penalty is avoided", "misdirected correction": "a brake or repair pushes the wrong way or overshoots",
    "repeated bonus": "a gain can be collected again and again", "height into speed": "a fall is turned forward",
    "uncapped push": "a blast, push-out or moving thing pushes without a limit", "stale or coarse number": "an old, rounded or rarely checked value",
}


def write_framework(r):
    """How widely the forms, sliders and causes are used. Our own ideas count as one more game."""
    table("forms", ["Form", "In plain words", "Sliders", "Blocks", "Games"], [[f["title"], f["plain"], len(f["sliders"]), f["blocks"], f["games"]] for f in r["forms"]])
    table("causes", ["Cause", "Meaning", "Blocks", "Games"], [[f"`{c['cause']}`", CAUSES[c["cause"]], c["blocks"], c["games"]] for c in r["causes"]])
    table("formulas", ["Form", "Formula"], [[f["title"], f["formula"]] for f in r["forms"]])
    hop = next(b for b in blocks() if b["id"] == "back-hop")
    (PAPER / "tables" / "back-hop.txt").write_text(json.dumps({k: hop[k] for k in ("id", "badge", "rules", "demo")}, indent=1).replace('"', ""), encoding="utf8", newline="\n")
    figures.forms(r["forms"])
    sliders = [s for f in r["forms"] for s in f["sliders"]]
    return {"since version 1": r["since"], "sliders": len(sliders), "used by two or more games": sum(s["games"] > 1 for s in sliders), "used by one game": sum(s["games"] == 1 for s in sliders), "used by no named game": sum(s["games"] == 0 for s in sliders), "used by no block": sum(s["blocks"] == 0 for s in sliders)}


RUNS = {"cause": ("cause", cause.analyse, write_cause), "pairs": ("pairs", pairs.analyse, write_pairs), "maps": ("map", maps.analyse, write_maps)}


def side_by_side(first, again):
    """Experiments 2 to 4 on the frozen version beside their repetition with corrected rows."""
    scale = lambda n: lambda r: f"{number(r['scales'][n]['gap'], 2)} (p = {number(r['scales'][n]['shuffle p'], 2)} and {number(r['scales'][n]['cause-level p'], 2)})"
    against = lambda o: lambda r: (lambda d: f"{number(d['difference'])} ({' to '.join(number(x) for x in d['interval'])})")(r[f"qd: {maps.MINE} minus"][o])
    show = {
        "cause": [("Experiment 2: blocks for which the prediction held", lambda r: percent(r["passed"])), ("Experiment 2: fixing the cause removes the gain", lambda r: percent(r["cause removes the gain"]))],
        "pairs": [(f"Experiment 3: different minus same causes, {n}", scale(n)) for n in pairs.SCALES],
        "maps": [(f"Experiment 4: QD-score, MAP-Elites minus {o}", against(o)) for o in maps.OTHERS]}
    rows = [[label, *[f(r[n]) if n in r else "not run yet" for r in (first, again)]] for n, about in show.items() for label, f in [*about, ("**Verdict**", lambda r: f"**{r['decision']}**")]]
    table("side-by-side", ["", "First run, frozen version", "Repetition, corrected rows"], rows)


def main():
    out = {"project": read("counts.json")} if read("counts.json") else {}
    if result := generality.analyse():
        write_generality(result)
        out["generality"] = result
        print(f"generality: {result['decision']}")
    out["first"] = {}
    for into, folder, tag in ((out["first"], "first/", "first-"), (out, "", "")):
        for name, (where, analyse, write) in RUNS.items():
            if result := analyse(folder + where):
                write(result, tag)
                into[name] = result
                print(f"{folder}{name}: {result['decision']}")
    side_by_side(out["first"], out)
    if between := repeat.between(out["first"], out):
        out["between the runs"] = between
    if compared := read("validation/compare.json"):
        out["validation"] = write_validation(compared)
        print(f"validation: {out['validation']['same']} of {out['validation']['compared']} the same")
    if first := read("validation/compare-first.json"):
        done = [r for r in first if r["second"] is not None]
        now = {r["id"]: r for r in compared or []}
        newly = [(r, now[r["id"]]) for r in done if not r["same"] and now.get(r["id"], {}).get("same")]
        # Which side moved by more than the tolerance of 1%? If it was the separate version, the agreement is partly of our own making.
        out["validation first"] = {"compared": len(done), "same": sum(r["same"] for r in done), "newly the same": len(newly), "separate version changed": sum(abs(b["second"] - a["second"]) > 0.01 * abs(b["second"]) for a, b in newly)}
    if checked := write_source_check():
        out["source check"] = checked
        print(f"source check: {checked['findings']} differences in {checked['blocks']} blocks")
    for key, file in (("public", "public"), ("public first", "public-first")):
        if rows := read(f"validation/{file}.json"):
            out[key] = write_public(rows, file)
            print(f"{key}: {out[key]['same']} of {out[key]['compared']} the same")
    if again := pairs.labels_again("first/pairs"):
        out["labels"] = again
        table("labels", ["Cause by the author", "Same label by the blind labeller"], [[f"`{c}`", percent(s)] for c, s in again["by cause"].items()])
    if frame := read("generality/frame.json"):
        out["frame"] = {"entries": len(frame["entries"]), "games": len({e["game"] for e in frame["entries"]}), "removed games": len(frame["removed"])}
    if framework := read("framework.json"):
        out["framework"] = write_framework(framework)
    # Names of the blocks that the results mention, for the results page.
    named = {b["block"] for x in (out, out["first"]) for k in ("cause", "pairs") if k in x for b in x[k]["blocks"]} | {r["id"] for r in out.get("validation", {}).get("rows", [])}
    out["names"] = {b["id"]: {"name": b["name"], "game": b["game"]} for b in blocks() if b["id"] in named}
    if shown := read("illustrations.json"):
        figures.examples(shown["tricks"])
        figures.turn(shown["turns"])
    (RESULTS / "summary.json").write_text(json.dumps(out, indent=1, ensure_ascii=False, sort_keys=True) + "\n", encoding="utf8", newline="\n")
    fill(out)


if __name__ == "__main__":
    main()
