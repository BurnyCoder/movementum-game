"""
Puts numbers and tables from the results into texts, so that nobody copies them by hand. Called by main.py.

Markdown and web pages (README.md, reports/**/*.md, docs/*.md, reports/images/*.html): the text between the marks is replaced.
    <!-- val cause.passed.text -->54 of 83<!-- /val -->        one value, by its path in results/summary.json
    <!-- table cause -->...<!-- /table -->                     a table from results/tables/
LaTeX (reports/paper): numbers.tex defines \\val{cause.passed.text}; each table is also written as tables/<name>.tex.
"""
import re

from data import RESULTS, ROOT

PAPER = ROOT / "reports" / "paper"


def number(x, digits=3):
    """Three significant digits, without exponents for ordinary sizes, and with a real minus sign."""
    if x is None:
        return "–"
    if isinstance(x, (bool, str)):
        return str(x)
    if isinstance(x, int):
        return f"{x:,}".replace("-", "−")
    text = f"{x:.{digits}g}"
    if "e" in text and abs(x) >= 1:
        text = f"{x:,.0f}"
    return text.replace("-", "−")


def percent(s):
    return "none" if not s["n"] else f"{s['k']} of {s['n']} ({100 * s['share']:.0f}%, 95% interval {100 * s['low']:.0f} to {100 * s['high']:.0f}%)"


def flat(x, path=""):
    """summary.json as path -> text. A share also gets ".percent", and ".text" if it has an interval."""
    if isinstance(x, dict):
        out = {}
        if {"k", "n", "share"} <= x.keys():
            out |= ({f"{path}.text": percent(x)} if "low" in x else {}) | {f"{path}{end}.percent": f"{100 * x[k]:.0f}%" if x["n"] else "–" for end, k in (("", "share"), (".low", "low"), (".high", "high")) if k in x}
        if "agreement" in x and "kappa" in x:
            out[f"{path}.agreement.percent"] = f"{100 * x['agreement']:.0f}%"
        for k, v in x.items():
            out |= flat(v, f"{path}.{k}" if path else str(k))
        return out
    if isinstance(x, (list, tuple)):
        if len(x) == 2 and all(isinstance(v, (int, float)) for v in x):
            return {path: f"{number(x[0])} to {number(x[1])}"}
        return {f"{path}.count": number(len(x))}
    return {path: number(x)}


def tex(s):
    """Escapes text for LaTeX; `code` becomes typewriter and **text** bold."""
    s = re.sub(r"([%&#_$])", r"\\\1", str(s).replace("\\", r"\textbackslash{}"))
    s = re.sub(r"\*\*([^*]*)\*\*", r"\\textbf{\1}", s)
    s = re.sub(r"`([^`]*)`", r"\\texttt{\1}", s).replace("^", r"\^{}").replace("~", r"\~{}")
    return s.replace("−", "$-$").replace("≥", r"$\geq$").replace("×", r"$\times$").replace("–", "--")


def tex_table(head, rows):
    """Columns with long texts share the width of the page (L, defined in movementum.tex); numbers stand to the right."""
    line = lambda r: " & ".join(map(tex, r)) + r" \\"
    column = lambda i: "L" if any(len(str(r[i])) > 34 for r in rows) else "r" if rows and all(re.fullmatch(r"[−\d.,%]+", str(r[i])) for r in rows) else "l"
    spec = "".join(map(column, range(len(head))))
    begin, end = ("\\begin{tabularx}{\\linewidth}{%s}" % spec, "\\end{tabularx}") if "L" in spec else ("\\begin{tabular}{%s}" % spec, "\\end{tabular}")
    return "\n".join([begin, r"\toprule", line(head), r"\midrule", *map(line, rows), r"\bottomrule", end]) + "\n"


def fill(summary):
    values = flat(summary)
    if RESULTS != ROOT / "results":
        return  # invented data must not reach the texts
    lines = [f"\\expandafter\\def\\csname val@{k}\\endcsname{{{tex(v)}}}" for k, v in sorted(values.items()) if "\\" not in k and "#" not in k and "%" not in k]
    (PAPER / "numbers.tex").write_text("% Written by npm run analysis.\n" + "\n".join(lines) + "\n", encoding="utf8", newline="\n")
    missing = []
    for file in [ROOT / "README.md", *sorted((ROOT / "reports").rglob("*.md")), *sorted((ROOT / "docs").glob("*.md")), *sorted((ROOT / "reports" / "images").glob("*.html"))]:
        old = file.read_text(encoding="utf8")

        def value(m):
            if m[1] not in values:
                missing.append(f"{file.name}: {m[1]}")
                return m[0]
            return f"<!-- val {m[1]} -->{values[m[1]]}<!-- /val -->"

        def table(m):
            source = RESULTS / "tables" / f"{m[1]}.md"
            if not source.exists():
                missing.append(f"{file.name}: table {m[1]}")
                return m[0]
            return f"<!-- table {m[1]} -->\n\n{source.read_text(encoding='utf8')}\n<!-- /table -->"

        new = re.sub(r"<!-- val ([^>]+?) -->.*?<!-- /val -->", value, old)
        new = re.sub(r"<!-- table ([\w-]+) -->.*?<!-- /table -->", table, new, flags=re.S)
        if new != old:
            file.write_text(new, encoding="utf8", newline="\n")
            print("filled", file.relative_to(ROOT))
    if missing:
        raise SystemExit("No result for: " + ", ".join(missing))
