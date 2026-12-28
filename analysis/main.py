"""
Turns the raw results into all numbers, tables and figures. One command:
    npm run analysis
Writes results/summary.json, results/tables/*.md and results/figures/*. Experiments that have not been run yet are skipped.
results/first/ holds experiments 2 to 4 on the version frozen before any result, results/{cause,pairs,map} their repetition after errors in the data had
been corrected (reports/preregistration.md, "What was done differently"). Both are judged by the same rules and shown side by side.
"""
import json
import re
from collections import Counter

import cause
import figures
import generality
import maps
import pairs
import repeat
from data import RESULTS, ROOT, lines, read, share
from fill import PAPER, fill, number, percent, tex_table

TABLES = PAPER / "tables" if RESULTS == ROOT / "results" else RESULTS / "tables"  # tables of invented data never land in the paper


def table(name, head, rows):
    """A table in its own file, for Markdown and for LaTeX. fill.py puts it into the texts, so that no number is copied by hand."""
    text = "\n".join("| " + " | ".join(map(str, r)) + " |" for r in [head, ["---"] * len(head), *rows])
    file = RESULTS / "tables" / f"{name}.md"
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(text + "\n", encoding="utf8", newline="\n")
    TABLES.mkdir(parents=True, exist_ok=True)
    (TABLES / f"{name}.tex").write_text(tex_table(head, rows), encoding="utf8", newline="\n")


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
        ["One strong rival", percent(r["one strong rival"])], ["Two or more strong rivals", percent(r["two or more strong rivals"])], ["With the blocks whose seeds differ too much", percent(r["with the blocks whose seeds differ too much"])],
        ["Without blocks that reach the safety limit", percent(r["without blocks that reach the safety limit"])], ["Rivals that the trick needs anyway count too", percent(r["passed when needed rivals count too"])]])
    table(f"{tag}cause-conditions", ["What was fixed", "Gain gone (under 10% left)"], [
        ["The predicted cause", percent(r["cause removes the gain"])], ["All rivals together", percent(r["all rivals together remove the gain"])], ["A random slider of the block", percent(r["random slider removes the gain"])]])
    table(f"{tag}cause-rivals", ["What was fixed", "Took at least half of the gain"], [
        ["A random slider of the block", percent(r["random slider takes half"])], ["Any single rival", percent(r["single rival takes half"])],
        ["Rivals named by the author", percent(r["own rival takes half"])], ["Rivals added by the reviewers", percent(r["added rival takes half"])]])
    table(f"{tag}cause-failed", ["Block", "Cause", "Why it failed", "Left with the cause fixed", "Least left with a rival fixed"], [
        [b["block"], b["cause"], b["failed"], f"{100 * b['left']['cause']:.0f}%", f"{100 * min(v for c, v in b['left'].items() if c.startswith('rival')):.0f}%"] for b in r["blocks"] if "dropped" not in b and b["failed"]])
    table(f"{tag}cause-dropped", ["Why a block was not tested", "Blocks"], sorted(r["dropped"].items(), key=lambda x: -x[1]))
    table(f"{tag}cause-walking", ["Named cause", "Tricks that the walking rules already contain"], sorted(r["the walking rules already contain the trick, by cause"].items(), key=lambda x: -x[1]))
    figures.cause(r, f"{tag}cause")


def write_pairs(r, tag=""):
    keys = [("mean, different causes", "Mean, different causes"), ("mean, same cause", "Mean, same cause"), ("mean, trick with itself", "Mean, trick with itself"), ("gap", "Gap"), ("shuffle p", "p, shuffle test"), ("cause-level p", "p, cause-level test")]
    line = lambda label, k: [label, *[number(s[k]) for s in r["scales"].values()]]
    rows = [line(label, k) for k, label in keys]
    rows.insert(4, ["95% interval of the gap, over causes", *[" to ".join(number(x) for x in s["interval, whole causes"]) for s in r["scales"].values()]])
    table(f"{tag}pairs", ["Score where 0 means:", *r["scales"]], rows)
    neutral, blind = r["controls"]["neutral blocks"], r["controls"]["random inputs"]
    table(f"{tag}pairs-checks", ["Score where 0 means:", *r["scales"]], [
        ["Pairs with a trick at strength 0, mean", *[number(neutral[k]["mean"]) for k in r["scales"]]], ["Is that within −0.05 to 0.05?", *["yes" if neutral[k]["as it should be"] else "no" for k in r["scales"]]],
        ["Gap with random key presses instead of the bot", *[number(blind[k]) for k in r["scales"]]],
        ["95% interval of the gap, over blocks", *[" to ".join(number(x) for x in s["interval, blocks"]) for s in r["scales"].values()]],
        *[line(label, k) for label, k in [("Gap of the medians", "median gap"), ("Gap by form instead of cause", "gap by form (no shared form minus shared form)"), ("Median, trick with itself", "median, trick with itself"),
          ("Median, same cause †", "median, same cause"), ("Gap without pairs at the limit", "gap without pairs at the limit"), ("p, shuffle test, without them *", "shuffle p without pairs at the limit"), ("p, cause-level test, without them *", "cause-level p without pairs at the limit")]]])
    t, part = r["together"], lambda s: f"{s['k']} of {s['n']} ({100 * s['share']:.0f}%)"
    table(f"{tag}pairs-together", ["Pairs", "At least a quarter faster than the better trick alone", "At least a fifth slower", "Median: speed of both divided by the better one"], [
        [label, part(t[k]["a quarter faster"]), part(t[k]["a fifth slower"]), number(t[k]["median"])] for label, k in (("Different causes", "different causes"), ("Same cause", "same cause"), ("One trick switched off (control)", "one trick switched off"))])
    names = {b["block"]: b["cause"] for b in r["blocks"]}
    table(f"{tag}pairs-blocks", ["Cause", "Trick", "Game", "Alone, m/s"], [[b["cause"], b["name"], b["game"], number(r["single"][b["block"]])] for c in r["causes"] for b in r["blocks"] if b["cause"] == c])
    order = sorted(r["pairs"], key=lambda p: -p["gains multiply"])
    called = {b["block"]: b["name"] for b in r["blocks"]}
    row = lambda p: [called[p["a"]], called[p["b"]], "same" if names[p["a"]] == names[p["b"]] else "different", *[number(p[k]) for k in ("S_a", "S_b", "S_ab")], number(p["gains multiply"], 2)]
    table(f"{tag}pairs-extremes", ["First trick", "Second trick", "Causes", "First", "Second", "Both", "Score"], [row(p) for p in order[:8] + order[-8:]])
    table(f"{tag}pairs-sensitivity", ["Setting", "Rank correlation with the usual scores", "Gap of these 40 pairs"], [[k, "" if k == "usual" else number(v["gains multiply"]["rank correlation"], 2), number(v["gains multiply"]["gap"], 2)] for k, v in r["sensitivity"].items()])
    figures.pairs(r, f"{tag}pairs")
    figures.together(t, f"{tag}pairs-together")


def write_maps(r, tag=""):
    ends = r["methods"]
    table(f"{tag}maps", ["Method", "QD-score", "Filled cells", "Best speed, m/s"], [[m, *[f"{number(v[k]['median'])} ({' to '.join(number(q) for q in v[k]['quartiles'])})" for k in ("qd", "coverage", "best")]] for m, v in ends.items()])
    names = {"qd": "QD-score", "coverage": "Filled cells", "best": "Best speed, m/s"}
    table(f"{tag}maps-differences", ["MAP-Elites minus", "What", "Difference of the medians", "95% interval", "Seeds ahead"], [
        [m, label, number(d["difference"]), " to ".join(number(x) for x in d["interval"]), f"{d['seeds ahead']} of {r['seeds']}"] for m in r["qd: map-elites minus"] for k, label in names.items() for d in [r[f"{k}: map-elites minus"][m]]])
    figures.maps(r, f"{tag}maps")


def compared(rows):
    """Our rows next to the separate versions: how many could be compared, how many agree within 1%."""
    done = [r for r in rows if r["second"] is not None]
    off = lambda x: sum(r["off"] > x for r in done)
    return {"compared": len(done), "same": sum(r["same"] for r in done), "agree": share(sum(r["same"] for r in done), len(done)), "different": [r["id"] for r in done if not r["same"]], "off by over 5 percent": off(0.05), "off by over 10 percent": off(0.1), "off by over 30 percent": off(0.3), "rows": rows}


def write_validation(first, frozen, now):
    """The same comparison at three times: the first try, the frozen version that the experiments used, and the present version."""
    out = {"validation first": compared(first), "validation frozen": compared(frozen), "validation": compared(now)}
    at = [{r["id"]: r for r in rows if r["second"] is not None} for rows in (now, frozen, first)]
    off = lambda r: "not comparable" if r is None else "under 0.001%" if r["off"] < 1e-5 else f"{100 * r['off']:.2g}%" if r["off"] < 1 else f"{100 * r['off']:.0f}%" if r["second"] else "the separate version gains nothing"
    line = lambda b, r: [b, number(r["ours"], 5), number(r["second"], 5), *[off(x.get(b)) for x in at]]
    table("validation", ["Block", "Our rows", "Separate version", "Difference now", "Frozen version", "First try"], [line(b, at[0].get(b, r)) for b, r in sorted(at[1].items(), key=lambda x: (x[0] not in at[0], at[0].get(x[0], x[1])["off"]))])
    figures.validation(now, first)
    newly = [(a, at[1][a["id"]]) for a in at[2].values() if not a["same"] and at[1].get(a["id"], {}).get("same")]
    # Which side moved by more than the tolerance of 1%? If it was the separate version, the agreement is partly of our own making.
    out["validation first"] |= {"newly the same": len(newly), "separate version changed": sum(abs(b["second"] - a["second"]) > 0.01 * abs(b["second"]) for a, b in newly)}
    # The complete reading of the sources came later. In how many blocks that agreed in the frozen version did it find a difference all the same?
    checked = [json.loads(f.read_text(encoding="utf8")) for f in (RESULTS / "validation/source-check").glob("*.json")]
    agreed = {b for b, r in at[1].items() if r["same"]}
    differ, large = {b["id"] for f in checked for b in f["blocks"] if b["verdict"] == "mismatch"}, {m["block"] for f in checked for m in f["findings"] if m["effect"].startswith("changes")}
    out["validation frozen"] |= {"agreed but differs from the source": len(agreed & differ), "agreed but differs with a large effect": len(agreed & differ & large)}
    return out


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
        r = r | {"what": r["what"].replace("1 stacked lines", "1 stacked line").replace("1 red lines", "1 red line").replace("after 1 frames", "after 1 frame")}
        if "ticks" in r:
            return [r["what"], r["with"], f"up to {number(r['largest speed'], 4)}", f"at most {number(r['largest difference'], 2)} apart", "yes" if r["same"] else "no"]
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
    table("formulas", ["Form", "Formula"], [[f["title"], f["formula"].replace(" x ", " × ").replace("^2", "²").replace("stretch^power", "stretch to the power of `power`")] for f in r["forms"]])
    hop = next(b for b in blocks() if b["id"] == "back-hop")
    (TABLES / "back-hop.txt").write_text(json.dumps({k: hop[k] for k in ("id", "badge", "rules", "demo")}, indent=1).replace('"', ""), encoding="utf8", newline="\n")
    figures.forms(r["forms"])
    sliders = [s for f in r["forms"] for s in f["sliders"]]
    return {"since version 1": r["since"], "sliders": len(sliders), "used by two or more games": sum(s["games"] > 1 for s in sliders), "used by one game": sum(s["games"] == 1 for s in sliders), "used by no named game": sum(s["games"] == 0 for s in sliders), "used by no block": sum(s["blocks"] == 0 for s in sliders)}


RUNS = {"cause": ("cause", cause.analyse, write_cause), "pairs": ("pairs", pairs.analyse, write_pairs), "maps": ("map", maps.analyse, write_maps)}


# Which steps of the log belong to which row of the table of runs, how the row differs from the others, and how many tries one search has (experiments/*.ts).
STEPS = [
    ("2 cause", "cause/", "Each trick switched off, unchanged, with its named cause made ordinary, with each rival, with all rivals, with a random slider", 1000),
    ("3 which tricks qualify", "pairs/round-1", "Each trick alone on the test course; then, for the chosen ones, more seeds", 1500),
    ("3 pairs, main run", "pairs/(pairs|hands)", "The chosen tricks alone, by the bot and by scripted hands, and every pair of them", 1500),
    ("3 strengths", "pairs/strengths", "Each chosen trick at strength 0.5 and 2; the second stands for a pair with itself", 1500),
    ("3 control: neutral", "pairs/neutral", "Four of the tricks at strength 0, each with eight partners", 1500),
    ("3 control: random keys", "pairs/random-inputs", "All pairs, but random key presses instead of a search", 200),
    ("3 sensitivity: as usual", "pairs/sensitivity-usual", "40 of the pairs with four of the seeds, to compare the next rows with", 1500),
    ("3 sensitivity: steps per second", "pairs/sensitivity-rate", "The same 40 pairs with 60 and 240 steps per second instead of 120", 1500),
    ("3 sensitivity: strength", "pairs/sensitivity-strength", "The same 40 pairs with both tricks at strength 0.5 and 1.5", 1500),
    ("3 sensitivity: search budget", "pairs/sensitivity-budget", "The same 40 pairs with a quarter of the tries and with four times as many", "375 or 6,000"),
    ("4 search", "map/", "Three ways of searching, each with the same random blocks for the same seed", 20000),
]


def write_runs(steps):
    """The table of all computer runs (reports/runs.md). Their times come from the log of the run (analysis/run_times.py)."""
    of = lambda pattern: [s for s in steps if re.match(rf"results/{pattern}", s["file"])]
    row = lambda name, about, tries, s: [name, about, f"{sum(x['to do'] for x in s):,}", f"{tries:,}" if isinstance(tries, int) else tries, f"{sum(x['minutes'] for x in s):.0f} min"]
    assert sum(len(of(pattern)) for _, pattern, _, _ in STEPS) == len(steps), "a step of the log belongs to no row, or to two"
    table("runs", ["Run", "What is different in it", "Searches", "Tries per search", "Time"], [row(name, about, tries, of(pattern)) for name, pattern, about, tries in STEPS])
    blind = sum(len(lines(f"first/pairs/random-inputs{part}.jsonl")) for part in ("", "-round-1", "-singles"))
    hands = sum(k.endswith("|0") for k in lines("first/cause/runs.jsonl")) + len(lines("first/pairs/hands.jsonl"))  # seed 0: one run with the scripted hands
    trial, drawn = read("pilot/pairs/eligible.json"), {b["block"] for b in read("first/pairs/chosen.json")["blocks"]}
    return {"searches": sum(s["to do"] for s in steps), "hours": sum(s["minutes"] for s in steps) / 60, "single runs by scripted hands": hands, "random keys": blind,
            "ideas in the trial": trial["tried"], "of them drawn later": sum(b["block"] in drawn for b in trial["blocks"])}


def side_by_side(first, again):
    """Experiments 2 to 4 on the frozen version, beside their repetition with corrected rows if there is one (it is postponed, see the preregistration)."""
    runs = [(title, r) for title, r in (("First run, frozen version", first), ("Repetition, corrected rows", again)) if any(n in r for n in RUNS)]
    scale = lambda n: lambda r: f"{number(r['scales'][n]['gap'], 2)} (p = {number(r['scales'][n]['shuffle p'], 2)} and {number(r['scales'][n]['cause-level p'], 2)})"
    against = lambda o: lambda r: (lambda d: f"{number(d['difference'])} ({' to '.join(number(x) for x in d['interval'])})")(r[f"qd: {maps.MINE} minus"][o])
    show = {
        "cause": [("Experiment 2: blocks for which the prediction held", lambda r: percent(r["passed"])), ("Experiment 2: fixing the cause removes the gain", lambda r: percent(r["cause removes the gain"]))],
        "pairs": [(f"Experiment 3: different minus same causes, {n}", scale(n)) for n in pairs.SCALES],
        "maps": [(f"Experiment 4: QD-score, MAP-Elites minus {o}", against(o)) for o in maps.OTHERS]}
    rows = [[label, *[f(r[n]) if n in r else "not run yet" for _, r in runs]] for n, about in show.items() for label, f in [*about, ("**Verdict**", lambda r: f"**{r['decision']}**")]]
    table("side-by-side", ["", *[title for title, _ in runs]], rows)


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
    if (changed := read("validation/changed-rows.json")) and "cause" in out["first"]:
        out["first"]["cause"]["afterwards"] = repeat.corrected(out["first"], changed, blocks())
        if "pairs" in out["first"]:
            out["first"]["pairs"]["afterwards"] = repeat.pairs_corrected(out["first"], changed, blocks())
            out["first"]["pairs"]["in experiment 2"] = repeat.judged(out["first"])
        two = {b["id"] for b in blocks() if len(set(b.get("demo", {}).get("control", {}).get("set", {})) - {"then"}) > 1}
        out["first"]["cause"]["control changes two sliders"] = sum("dropped" not in b and b["block"] in two for b in out["first"]["cause"]["blocks"])
        print("experiment 2, blocks", {k: percent(v) for k, v in out["first"]["cause"]["afterwards"].items()})
    if between := repeat.between(out["first"], out):
        out["between the runs"] = between
    if all(tries := [read(f"validation/{file}.json") for file in ("compare-first", "compare-frozen", "compare")]):
        out |= write_validation(*tries)
        out["validation draw"] = read("validation/draw.json")
        print("validation: " + ", ".join(f"{out[k]['same']} of {out[k]['compared']}" for k in ("validation first", "validation frozen", "validation")) + " the same (first try, frozen version, now)")
    if checked := write_source_check():
        out["source check"] = checked
        print(f"source check: {checked['findings']} differences in {checked['blocks']} blocks")
    if steps := read("first/times.json"):
        out["runs"] = write_runs(steps)
    if bench := read("bench.json"):  # what a search needs; the step from one to five at a time tells what each further one takes
        each = (bench["five"]["megabytes"] - bench["one"]["megabytes"]) / 4
        out["bench"] = {**bench, "gigabytes for fifteen": round((bench["one"]["megabytes"] + 14 * each) / 1000, 1)}
    if repairs := read("validation/simulation-repairs.json"):  # what repairing the simulation did to single tricks
        out["simulation repairs"] = {"demonstrations": repairs["demonstrations"], "changed": len(repairs["changed"]), "by over one percent": sum(c["by over one percent"] for c in repairs["changed"].values()), **{r: repairs[r] for r in ("second round", "third round", "fourth round", "fifth round", "sixth round", "seventh round") if r in repairs}, "out of range": sum(not c["still in the expected range"] for c in repairs["changed"].values())}
    for key, file in (("public", "public"), ("public first", "public-first")):
        if rows := read(f"validation/{file}.json"):
            out[key] = write_public(rows, file)
            print(f"{key}: {out[key]['same']} of {out[key]['compared']} the same")
    if "public first" in out:
        was, now = ({r["what"]: r["same"] for r in read(f"validation/{file}.json")} for file in ("public-first", "public"))
        out["public in both lists"] = {"compared": len(both := was.keys() & now.keys()), "first": sum(was[r] for r in both), "same": sum(now[r] for r in both)}
    if again := pairs.labels_again("first/pairs"):
        out["labels"] = again
        table("labels", ["Cause by the author", "Same label by the blind labeller"], [[f"`{c}`", percent(s)] for c, s in again["by cause"].items()])
    if frame := read("generality/frame.json"):
        out["frame"] = {"entries": len(frame["entries"]), "games": len({e["game"].removesuffix(" DX").removesuffix(" (Switch)") for e in frame["entries"]}), "removed games": len(frame["removed"])}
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
