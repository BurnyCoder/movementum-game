"""Figures of the paper and the README. Each function takes the finished numbers of one analysis and draws them; it computes nothing new."""
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from data import RESULTS

OUT = RESULTS / "figures"  # beside the results, so that figures of invented data can never land among real ones
BLUE, ORANGE, GREEN, INK, SOFT, GRID = "#2a78d6", "#eb6834", "#1baf7a", "#0b0b0b", "#52514e", "#e1e0d9"
BLUES = matplotlib.colors.LinearSegmentedColormap.from_list("blues", ["#cde2fb", "#256abf", "#0d366b"])
DIVERGING = matplotlib.colors.LinearSegmentedColormap.from_list("diverging", ["#c4501f", "#f3b89f", "#f0efec", "#9ec5f4", "#1c5cab"])
plt.rcParams.update({
    "font.size": 9, "axes.titlesize": 10, "axes.titleweight": "bold", "axes.titlelocation": "left", "axes.edgecolor": GRID, "axes.labelcolor": SOFT, "text.color": INK, "xtick.color": SOFT, "ytick.color": SOFT,
    "axes.spines.top": False, "axes.spines.right": False, "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.6, "axes.axisbelow": True, "figure.dpi": 100, "savefig.dpi": 200, "svg.fonttype": "none", "svg.hashsalt": "movementum",
})


def save(fig, name):
    OUT.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT / f"{name}.png", bbox_inches="tight", facecolor="white")
    fig.savefig(OUT / f"{name}.pdf", bbox_inches="tight", metadata={"CreationDate": None})
    plt.close(fig)


def shares(ax, rows, limit=None, note=None):
    """Horizontal shares with their 95% intervals. rows: (label, share dictionary)."""
    rows = [(label, s) for label, s in rows if s["n"]]
    for y, (label, s) in enumerate(reversed(rows)):
        ax.plot([100 * s["low"], 100 * s["high"]], [y, y], color=BLUE, lw=2, alpha=0.45, solid_capstyle="round")
        ax.plot(100 * s["share"], y, "o", color=BLUE, ms=8, mec="white", mew=1.5, clip_on=False)
        ax.text(102, y, f"{s['k']} of {s['n']}", va="center", color=INK, fontsize=8.5)
    ax.set_yticks(range(len(rows)), [label for label, _ in reversed(rows)])
    ax.set_xlim(0, 100)
    ax.set_ylim(-0.6, len(rows) - 0.4)
    ax.grid(axis="y", visible=False)
    if limit:
        ax.axvline(limit, color=INK, lw=1, ls=(0, (4, 3)))
        ax.text(limit, len(rows) - 0.42, note, ha="center", va="bottom", fontsize=8, color=SOFT)


def generality(r):
    fig, ax = plt.subplots(figsize=(6.4, 1.9))
    shares(ax, [("Twelve forms", r["fits"]), ("Only the form \"kick\"", r["only kicks"]), ("Decoys (wrong cause)", r["decoys that fit"])], 80, "needed: 80%")
    ax.set_xlabel("Drawn glitches that could be written as rows, %")
    save(fig, "generality")


def cause(r, name="cause"):
    tested = [b for b in r["blocks"] if "dropped" not in b]
    kinds = [("Predicted cause fixed", lambda c: c == "cause"), ("One rival fixed", lambda c: c.startswith("rival")), ("Random slider\nof the block", lambda c: c == "random"), ("All rivals fixed", lambda c: c == "all rivals")]
    fig, (left, right) = plt.subplots(1, 2, figsize=(9.4, 3.9), gridspec_kw={"width_ratios": [1.25, 1], "wspace": 0.62})
    rng = np.random.default_rng(0)
    for y, (_, test) in enumerate(reversed(kinds)):
        x = np.clip([100 * v for b in tested for c, v in b["left"].items() if test(c)], -20, 140)
        left.plot(x, y + rng.uniform(-0.28, 0.28, len(x)), "o", color=BLUE, ms=4, alpha=0.45, mew=0)
        left.plot([np.median(x)] * 2, [y - 0.36, y + 0.36], color=INK, lw=2)
    left.set_yticks(range(len(kinds)), [k for k, _ in reversed(kinds)])
    left.axvline(10, color=SOFT, lw=1, ls=(0, (4, 3)))
    left.axvline(50, color=SOFT, lw=1, ls=(0, (4, 3)))
    left.set_xlim(-25, 145)
    left.grid(axis="y", visible=False)
    left.set_xlabel("Gain that is left, % (values beyond the axis sit at its ends; black: median)")
    left.set_title("What is left of a trick")
    shares(right, [("All tested blocks", r["passed"]), ("Fix changes how it works", r["the fix changes how the push works"]), ("Fix takes the push away", r["the fix takes the whole push away"])] + [(c[0].upper() + c[1:], s) for c, s in r["by cause"].items()], 80, "needed: 80%")
    right.set_xlabel("Blocks for which the predicted cause holds, %")
    right.set_title("Predictions that held", pad=16)
    save(fig, name)


def small(p):
    return "< 0.001" if p < 0.001 else f"= {p:.3f}"


def pairs(r, name="pairs"):
    causes, by = r["causes"], {b["block"]: b["cause"] for b in r["blocks"]}
    names = {"gains multiply": "Gains\nmultiply", "gains add": "Gains\nadd", "gains add in speed squared": "Squares of\nspeeds add"}
    table = np.array([[np.mean([p["gains multiply"] for p in r["pairs"] if {by[p["a"]], by[p["b"]]} == {x, y}]) for x in causes] for y in causes])
    fig, (left, right) = plt.subplots(1, 2, figsize=(8.8, 4.3), gridspec_kw={"width_ratios": [1.75, 1], "wspace": 0.42})
    top = np.abs(table).max()
    im = left.imshow(np.where(np.tri(len(causes), dtype=bool), table, np.nan), cmap=DIVERGING, vmin=-top, vmax=top, aspect="auto")
    for y in range(len(causes)):
        for x in range(y + 1):
            left.text(x, y, f"{table[y, x]:.2f}".replace("-", "−"), ha="center", va="center", fontsize=7, color="white" if abs(table[y, x]) > 0.75 * top else INK, fontweight="bold" if x == y else "normal")
    left.set_xticks(range(len(causes)), causes, rotation=40, ha="right")
    left.set_yticks(range(len(causes)), causes)
    left.grid(visible=False)
    left.spines[:].set_visible(False)
    left.set_title("Mean score by cause (bold: same)")
    fig.colorbar(im, ax=left, shrink=0.75, pad=0.02, label="0 = the gains multiply")
    for y, key in enumerate(reversed(names)):
        s = r["scales"][key]
        for what, lw, alpha in (("interval, whole causes", 2, 0.45), ("interval, blocks", 5, 0.25)):
            right.plot(s[what], [y, y], color=BLUE, lw=lw, alpha=alpha, solid_capstyle="round")
        right.plot(s["gap"], y, "o", color=BLUE, ms=8, mec="white", mew=1.5)
        right.text(s["gap"], y + 0.16, f"p {small(s['shuffle p'])}, p {small(s['cause-level p'])}", ha="center", fontsize=8, color=SOFT, bbox={"facecolor": "white", "edgecolor": "none", "pad": 1})
    right.axvline(0, color=INK, lw=1)
    right.set_yticks(range(len(names)), list(reversed(names.values())))
    right.set_ylim(-0.5, len(names) - 0.4)
    right.grid(axis="y", visible=False)
    right.set_xlabel("Score of different minus same causes\n(thin: 95% interval over causes,\nthick: over tricks)")
    right.set_title("Do different causes do better?")
    save(fig, name)


def together(r, name="pairs-together"):
    """How much faster or slower a pair is than its better trick alone. Shares, because the three groups differ in size."""
    labels = ["below 0.5", "0.5 to 0.8", "0.8 to 0.95", "0.95 to 1.05\n(about the same)", "1.05 to 1.25", "1.25 to 2", "above 2"]
    fig, ax = plt.subplots(figsize=(8, 3.2))
    for k, (key, label, colour) in enumerate((("different causes", "Different causes", BLUE), ("same cause", "Same cause", ORANGE), ("one trick switched off", "Control: one trick switched off", "#a5a49c"))):
        n = sum(r[key]["classes"])
        at, high = np.arange(len(labels)) + 0.28 * (k - 1), [100 * c / n for c in r[key]["classes"]]
        ax.bar(at, high, 0.25, color=colour, label=f"{label} ({n} pairs)")
        for x, y in zip(at, high):
            ax.text(x, y + 0.8, f"{y:.0f}", ha="center", fontsize=7, color=SOFT)
    ax.set_xticks(range(len(labels)), labels)
    ax.grid(axis="x", visible=False)
    ax.set_xlabel("Speed of both tricks together, divided by the speed of the better one alone")
    ax.set_ylabel("Share of the pairs, %")
    ax.set_ylim(0, 48)
    ax.set_title("A second trick seldom makes you much faster", pad=26)
    ax.legend(frameon=False, loc="lower left", bbox_to_anchor=(-0.01, 1), ncols=3, borderaxespad=0.2, fontsize=8.5)
    save(fig, name)


def maps(r, name="maps"):
    colours = {"map-elites": BLUE, "random": ORANGE, "hill climbing": GREEN}
    names = {"map-elites": "MAP-Elites", "random": "Random search", "hill climbing": "Hill climbing"}
    fig, (left, right) = plt.subplots(1, 2, figsize=(9.4, 3.4), gridspec_kw={"width_ratios": [1.5, 1], "wspace": 0.45})
    for method, colour in colours.items():
        at, low, mid, high = np.array(r["curves"][method]).T
        left.fill_between(at, low, high, color=colour, alpha=0.15, lw=0)
        left.plot(at, mid, color=colour, lw=2, label=names[method])
        y = list(reversed(colours)).index(method)
        final = r["finals"][method]
        right.plot(final, y + np.random.default_rng(0).uniform(-0.2, 0.2, len(final)), "o", color=colour, ms=5, alpha=0.6, mew=0)
        right.plot([np.median(final)] * 2, [y - 0.32, y + 0.32], color=INK, lw=2)
    left.set_xlabel("Runs")
    left.xaxis.set_major_locator(matplotlib.ticker.MaxNLocator(5))
    left.xaxis.set_major_formatter("{x:,.0f}")
    left.set_ylabel("QD-score")
    left.set_ylim(bottom=0)
    left.legend(frameon=False, loc="lower right")
    left.set_title("Found so far (median, band: quartiles)")
    right.set_yticks(range(3), [names[m] for m in reversed(colours)])
    right.grid(axis="y", visible=False)
    right.set_xlabel("QD-score at the end, one dot per seed")
    right.set_title("End of the search")
    save(fig, name)


def validation(rows, first):
    """Difference now (filled) and at the first try (ring), per block."""
    done, was = sorted((r for r in rows if r["second"] is not None), key=lambda r: -r["off"]), {r["id"]: r["off"] for r in first if r["second"] is not None}
    fig, ax = plt.subplots(figsize=(6.6, 0.6 + 0.19 * len(done)))
    place = lambda off: min(100, max(1e-4, 100 * off))
    for y, r in enumerate(done):
        if r["id"] in was:
            ax.plot([place(was[r["id"]]), place(r["off"])], [y, y], color=GRID, lw=1.5, zorder=1)
            ax.plot(place(was[r["id"]]), y, "o", mfc="none", mec=SOFT, ms=6, mew=1, zorder=2, label="first try" if y == 0 else None)
        ax.plot(place(r["off"]), y, "o", color=BLUE if r["same"] else ORANGE, ms=6, mec="white", mew=1, zorder=3)
        if r["off"] > 1:  # the separate version gives 0, so there is no percentage
            ax.text(60, y, f"{r['ours']:.0f} m/s against {r['second']:.0f}", ha="right", va="center", fontsize=7, color=SOFT)
    ax.axvline(1, color=INK, lw=1, ls=(0, (4, 3)))
    ax.set_xscale("log")
    ax.set_xticks([1e-4, 1e-3, 1e-2, 0.1, 1, 10, 100], ["0.0001 or less", "0.001", "0.01", "0.1", "1", "10", "100 or more"], fontsize=7.5)
    ax.set_yticks(range(len(done)), [r["id"] for r in done], fontsize=7)
    ax.plot([], [], "o", color=BLUE, ms=6, label="now, within 1%")
    ax.plot([], [], "o", color=ORANGE, ms=6, label="now, not within 1%")
    ax.legend(loc="lower center", bbox_to_anchor=(0.4, 1), ncols=3, frameon=False, fontsize=7.5)
    ax.set_xlabel("Difference between our rows and the separate version, % (dashed: the allowed 1%)")
    save(fig, "validation")


def examples(tricks):
    """Speed over time of famous tricks: the shipped demo, and the same keys with the cause set to its ordinary value."""
    fig, axes = plt.subplots(3, 4, figsize=(10.5, 6.6), layout="constrained")
    for ax, t in zip(axes.flat, tricks):
        for key, color, label in (("without", ORANGE, "cause set to its ordinary value"), ("with", BLUE, "with the trick")):
            x, y = zip(*t[key])
            y = np.abs(y)  # superswim and other backward glitches store a negative speed
            ax.plot(x, y, color=color, lw=2, label=label)
        ax.text(0, 1.0, f"{t['game'].replace('The Legend of ', '')} · {t['badge']}", transform=ax.transAxes, fontsize=7, color=SOFT, va="bottom")
        ax.set_title(t["name"].split(" (")[0].split(",")[0], fontsize=9, pad=13)
        ax.set_ylim(0, None)
        ax.tick_params(labelsize=7.5)
    for ax in axes[-1]:
        ax.set_xlabel("seconds", fontsize=8)
    for ax in axes[:, 0]:
        ax.set_ylabel("horizontal speed, m/s", fontsize=8)
    fig.legend(*axes.flat[0].get_legend_handles_labels(), loc="outside lower center", ncols=2, frameon=False)
    save(fig, "examples")


def turn(rows):
    """One slider of one rule, from the speed cap (0 degrees) to the glitch (180 degrees). Speed after each of four hops that start at 400 u/s."""
    fig, ax = plt.subplots(figsize=(6.2, 3.6), layout="constrained")
    x = [r["degrees"] for r in rows]
    for hop, shade in zip(range(4), (0.15, 0.4, 0.7, 1.0)):
        y = [r["u/s after each hop"][hop] for r in rows]
        ax.plot(x, y, color=BLUES(shade), lw=2)
        ax.text(183, y[-1], f"hop {hop + 1}", va="center", fontsize=8.5, color=INK)
    ax.axhline(400, color=INK, lw=1, ls=(0, (4, 3)))
    ax.text(2, 430, "speed before the first hop", fontsize=8, color=SOFT, va="bottom")
    ax.set_xticks(range(0, 181, 30), ["0°\nspeed cap", "30°", "60°", "90°", "120°", "150°", "180°\nback hop"])
    ax.set_xlim(0, 200)
    ax.set_ylim(0, None)
    ax.set_ylabel("horizontal speed, u/s")
    ax.set_xlabel("direction in which speed above the limit is pushed, measured from your travel")
    save(fig, "turn")


def forms(rows):
    """In how many blocks and in how many games each form is used."""
    rows = sorted(rows, key=lambda f: f["blocks"])
    fig, axes = plt.subplots(1, 2, figsize=(7.6, 3.8), layout="constrained", sharey=True)
    for ax, key, title in zip(axes, ("blocks", "games"), ("Blocks that use the form", "Games among them")):
        ax.barh(range(len(rows)), [f[key] for f in rows], color=BLUE, height=0.62)
        for y, f in enumerate(rows):
            ax.text(f[key], y, f" {f[key]}", va="center", fontsize=8.5, color=INK)
        ax.set_title(title)
        ax.grid(axis="y", visible=False)
        ax.set_xlim(0, max(f[key] for f in rows) * 1.12)
    axes[0].set_yticks(range(len(rows)), [f["title"] for f in rows])
    save(fig, "forms")
