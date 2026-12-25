# Standardized methods review

Accepted ways to do what this project does: build a deterministic simulation, test it, and run experiments on it.

Each topic has the same parts: the idea in plain words, the standard method with its source, how we should apply it, and pitfalls. Scholarly background is in [literature-review.md](literature-review.md), existing software in [state-of-the-art-review.md](state-of-the-art-review.md).

**Labels.** **[read]**: the text or page was opened and the passages used were read. **[abstract]**: only the abstract was seen. **[record]**: only the bibliographic record. **[snippet]**: only a search summary. Statements marked **Inference** or **Our calculation** are ours.

## Changes we recommend to the experiment design

These follow from the sections named in brackets.

1. **Pair experiment, significance [6].** Shuffling cause labels among blocks gives false alarms in up to about 22% of cases, not 5%, if particular pairs of causes interact in their own way. Require a second test at the level of the eight causes as well.
2. **Pair experiment, meaning [5].** Two copies of *one* trick already score below zero when its gain has diminishing returns. Add pairs of each block with itself, and a strength curve per block, or "same cause combines worse" cannot be told from ordinary curvature.
3. **Generality test [7].** The rule "24 of 30" passes only 61% of the time when the true rate is exactly 80%. Report it as an observed count with an interval, not as proof of 80%.
4. **AI raters [7].** Two language models tend to make the same mistakes. Use different model families, have a person check a sample, and fix the tie-break rule in advance.
5. **Validation [3].** A second version written by another agent is not independent evidence. Add recorded runs and public re-implementations.
6. **Cause test [4].** Removing one cause at a time misses causes that only work together. Add the condition "all rivals fixed at once".
7. **Glitch finder [8].** Compare with random search on the same budget and report results over many seeds.
8. **Determinism [1].** The banned list must include `Math.pow`, `**` and `Math.hypot`; `Math.sqrt` is allowed. The lint rule in `eslint.config.js` already does this with an allow-list.

---

## 1. Deterministic simulation and replays

**In plain words.** If the same inputs always give the same run, a replay can be a short list of key presses, and a record can be checked by playing it again. **Precisely.** The simulation is a pure function from (state, input) to state, and it must return identical bits on every machine.

### Standard method

| Practice | Source |
|---|---|
| Advance the simulation in fixed steps. Collect real time in an accumulator, run as many steps as fit, and interpolate only for drawing. Limit the number of steps per frame, or a slow computer falls ever further behind. | [Fiedler, "Fix Your Timestep!"](https://gafferongames.com/post/fix_your_timestep/) **[read]** |
| Rely only on operations with exactly specified rounding. IEEE 754 fixes `+ − × ÷ √`. Sine, exponential and similar functions vary between libraries. Comparing with a tolerance does not help, because a difference in the last bit can grow. | [Dawson, "Floating-Point Determinism"](https://randomascii.wordpress.com/2013/07/16/floating-point-determinism/) **[read]** |
| Supply your own sine, cosine and arctangent. Hash the final state and compare it across platforms at every change. | [Box2D, "Determinism"](https://box2d.org/posts/2024/08/determinism/) **[read]** |
| Save the state, step, rewind, step again and compare. This finds state that is missing from the save. | [Jolt Physics documentation](https://jrouwe.github.io/JoltPhysics/index.html) **[read]** |

### Which JavaScript functions are reproducible

Read directly from the [ECMAScript specification, `Math` section](https://tc39.es/ecma262/multipage/numbers-and-dates.html) and its [definition of `**`](https://tc39.es/ecma262/multipage/ecmascript-data-types-and-values.html) **[read]**. "Implementation-approximated" is the specification's term for a result that may differ between engines.

| Group | Functions |
|---|---|
| **Exact: may be used** | `+ - * /`, `Math.sqrt`, `abs`, `ceil`, `floor`, `round`, `trunc`, `sign`, `min`, `max`, `fround`, `f16round`, `imul`, `clz32`, `sumPrecise` |
| **Implementation-approximated: ban** | `**`, `Math.pow`, `Math.hypot`, `cbrt`, `exp`, `expm1`, `log`, `log1p`, `log2`, `log10`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh` |
| **Implementation-defined: ban** | `Math.random` |

The specification recommends one maths library for the second group but does not require it. The difference is real: Mozilla's tracker records cases where engines disagree ([1](https://bugzilla.mozilla.org/show_bug.cgi?id=1798789), [2](https://bugzilla.mozilla.org/show_bug.cgi?id=1775254)) **[snippet]**. **Our check:** in Node 24.22.1, `10 ** 23 === 1e23` is `false`.

### How we apply it

- Keep the 120 Hz fixed step and the accumulator. Interpolate for drawing only.
- Make the lint rule an allow-list, as planned, with the first row above. An allow-list also catches functions added to the language later.
- Write `Math.sqrt(x*x + y*y)` instead of `Math.hypot`. Base `dmath.ts` on published algorithms, and check whether [stdlib](https://github.com/stdlib-js/stdlib) (Apache-2.0) already has a suitable version.
- Hash the state every N ticks, not only at the end, so that the first differing tick is known.
- Add the save–step–rewind–step check as a property test over random stacks.
- Store in each replay the version, tick length, stack, all slider values, seed and inputs. Never store positions as the source of truth.

### Pitfalls

- **NaN and negative zero.** The bit pattern of NaN in a typed array is [up to the implementation](https://tc39.es/ecma262/multipage/structured-data.html) **[read]**. Convert NaN to one fixed value before hashing, treat it as an error in a run, and decide whether `-0` equals `0`.
- **Long decimal literals.** Digits after the 20th may be [handled differently](https://tc39.es/ecma262/multipage/abstract-operations.html) **[read]**. Keep literals to 17 significant digits.
- **Order.** Summation and collision order change the result. Sort by a stable identifier, never by insertion time.
- **Leaks from drawing.** three.js uses ordinary `Math` functions. Camera angles must enter the simulation as quantised input.
- **Clocks.** `Date.now` and `performance.now` must not be readable inside the simulation.
- **Intended frame-rate glitches.** A trick that depends on the tick is allowed, but its tick length must be a stored slider value, not a property of the player's screen.

---

## 2. Swept collision against convex brushes

**In plain words.** Instead of asking "am I inside the wall now?", the game asks "where along this step do I first touch it?". A fast body then cannot jump through a thin wall. **Precisely.** A *brush* is a convex solid given by planes. Sweeping a box against it equals tracing a point against the brush after moving each plane outward by the box's extent along the plane normal (a Minkowski sum).

### Standard method

- **Trace.** For each plane, compute the signed distances at the start and the end of the step. Keep the latest entry and the earliest exit. If entry comes before exit, there is a hit at the entry fraction. The [Quake III trace code](https://github.com/id-Software/Quake-III-Arena/blob/master/code/qcommon/cm_trace.c) **[read; GPL, so not copied]** does this and stops 0.125 units ([`cm_local.h`](https://github.com/id-Software/Quake-III-Arena/blob/master/code/qcommon/cm_local.h)) before the surface. Source uses [0.03125 units](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/public/coordsize.h) **[read]**.
- **Slide.** After a hit, remove the velocity component into the plane and continue with the remaining time. Source allows [four such steps and five planes per tick](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/gamemovement.cpp) **[read]**.
- **Background.** [Ericson, *Real-Time Collision Detection*](https://doi.org/10.1201/b14581) **[record]**; [error bounds for continuous collision](https://doi.org/10.1145/2601097.2601114) **[abstract]**.

### How we apply it

- Write the trace again from the description above and cite these files.
- Compare it in tests with a slow reference: many tiny steps of a simple overlap test. The two must agree within the stop distance.
- Expose the stop distance, the number of slide steps, the number of planes and "start inside" behaviour as slider values. Several documented glitches depend on them.

### Pitfalls

- **Missing bevel planes.** Moving planes outward leaves the box too large at sharp edges. Extra axis-aligned planes are needed; Quake adds them when the map is built ([discussion](https://gamedev.net/forums/topic/433181-beveling-a-bsp-for-dynamic-plane-shifting/) **[snippet]**).
- **Starting inside a brush** must have a defined result, or stuck launches become undefined behaviour instead of a feature.
- **Seams** between coplanar brushes can report false hits. Decide per ruleset whether that is a bug or the point.
- **Rotating boxes** are not covered by this trace. The plan's car bodies need another test.

---

## 3. Testing player movement

**In plain words.** We need to know that each rule does what its source says. Hand-picked examples catch known mistakes. Random tests and outside references catch the others.

### Standard methods

| Method | Meaning | Source |
|---|---|---|
| **Property-based testing** | State a rule that must always hold. The tool generates inputs, and shrinks a failing input to a small one. | [QuickCheck](https://doi.org/10.1145/351240.351266) **[abstract]**; [fast-check](https://fast-check.dev/docs/introduction/why-property-based/) **[read]** |
| **Metamorphic testing** | When the right answer is unknown, test relations between answers. For example, turning the world by 90° must turn the path by 90°. | [Survey by Segura and others](https://doi.org/10.1109/tse.2016.2532875) **[abstract]**. [PhyFu](https://arxiv.org/abs/2307.10818) **[read]** tests physics engines in a related way, with physical laws as the check. |
| **Differential testing** | Give two implementations the same input and compare. | Best known from compilers: [Yang and others](https://doi.org/10.1145/1993498.1993532) **[abstract]** |
| **Replaying recorded runs** | Feed recorded inputs and compare with the recorded result. | [Kinoko](https://github.com/vabold/Kinoko) and [ForeverValidator](https://github.com/Skycrafter-dev/ForeverValidator) **[read]** |

### How we apply it

- **Properties worth writing:** a neutral row changes nothing; an empty stack gives the same path as no stack; rotation and mirror symmetry; no path passes through a closed wall unless a row allows it; friction alone never raises speed; save and load change nothing; the closed-form strafing speed (literature review, section 1) is met.
- **References, best first:** (1) recorded runs of the real game; (2) public re-implementations; (3) closed-form results; (4) a second version written from the source.
- Use fixed seeds in continuous integration and new seeds in a nightly run. Save every counterexample as a normal test.

### Pitfalls

- **Independently written versions fail together.** [Knight and Leveson](https://doi.org/10.1109/tse.1986.6312924) **[abstract]** had many versions of one program written separately and rejected the assumption that their failures are independent. Our planned check has the same weakness, and more so: the same kind of AI model may misread the same source line in the same way. Call it a *consistency check*, not validation, unless a reference of type 1–3 agrees.
- Exact rotation symmetry holds in floating point only for turns of 90°.
- A tolerance chosen after seeing the error is not a test. Fix it first.

---

## 4. Finding the cause: ablation and sensitivity analysis

**In plain words.** *Ablation* removes one part and looks at what is lost. *Sensitivity analysis* asks how much the result moves when the settings move. **Precisely.** Ablation is an intervention, so it supports a causal claim, but only about the system you intervened in.

### Standard methods

- **Delta debugging** narrows the difference between a failing and a passing run to a minimal set ([Zeller and Hildebrandt](https://doi.org/10.1109/32.988498) **[abstract]**), and can follow the cause through program states ([Zeller](https://doi.org/10.1145/587051.587053) **[abstract]**). It is the established relative of our cause test.
- **Global sensitivity analysis** varies all inputs together. [Saltelli and others](https://doi.org/10.1016/j.envsoft.2019.01.012) **[abstract]** found that many published analyses vary one factor at a time, which is inadequate for non-linear models. The textbook is [Saltelli and others, primer](https://doi.org/10.1002/9780470725184) **[record]**.
- **Morris screening** takes one-at-a-time steps from many random starting points, and is cheap when a run is expensive ([Morris](https://doi.org/10.1080/00401706.1991.10484804) **[abstract]**).

### How we apply it

- Keep the design of one predicted cause and two rivals. Add two conditions: *both rivals fixed, cause left in* (the gain must stay) and *everything fixed* (the gain must vanish).
- Fix the measure: remaining gain = (fixed run − baseline) ÷ (full run − baseline). Exclude blocks whose full gain is close to zero, using a threshold set in advance.
- **Search again after each fix.** If the bot replays old inputs, a loss may only show that the inputs no longer fit.
- For tick rate, strength and budget, use a small full grid or Morris screening instead of moving one at a time.

### Pitfalls

- Two causes can each be sufficient, so removing either one changes nothing. Single ablation then finds no cause.
- Two causes can both be necessary, so a rival also removes the gain. Under the planned rule that block fails, although the prediction is half right. Report this outcome separately.
- The person who names the rivals can choose weak ones. Name them before any run and let the review challenge them.
- The result concerns our simulation. The plan already says so; keep that sentence in the abstract.

---

## 5. Do two tricks combine better than expected?

**In plain words.** "Better together" needs a definition of *expected*. If one trick doubles your speed and another triples it, do we expect ×6, or +1 and +2? The answer can change the conclusion. **Precisely.** Interaction is departure from a stated null model, and it depends on the scale.

### Standard methods

| Null model | Expected result | Source |
|---|---|---|
| **Additive** | `S_ab − S_a − S_b + S_0 = 0` | [VanderWeele and Knol, tutorial](https://doi.org/10.1515/em-2013-0005) **[abstract]** |
| **Multiplicative** | `log(S_ab·S_0/(S_a·S_b)) = 0` | Same |
| **Bliss independence** (drug studies) | Effects combine like independent probabilities: `E_a + E_b − E_a·E_b` | [Bliss](https://doi.org/10.1111/j.1744-7348.1939.tb06990.x) **[record]**; [Foucquier and Guedj](https://doi.org/10.1002/prp2.149) **[read]** |
| **Loewe additivity** (drug studies) | A drug combined with itself shows no interaction, by definition | Same review; [Tang and others](https://doi.org/10.3389/fphar.2015.00181) **[read]** |

- Guidance in epidemiology is to report both scales with intervals ([Knol and VanderWeele](https://doi.org/10.1093/ije/dyr218) **[read]**). The plan does this.
- Interactions whose lines do not cross can be removed by a change of scale ([Loftus](https://doi.org/10.3758/bf03197461) **[abstract]**; [Wagenmakers and others](https://doi.org/10.3758/s13421-011-0158-0) **[abstract]**). [Rohrer and Arslan](https://doi.org/10.1177/25152459211007368) **[abstract]** add that floors and ceilings create the same problem.

Our multiplicative score is an analogy to Bliss, not the same formula, because speeds are not probabilities. Say "multiplicative null model" and mention Bliss only as a relative.

### The main threat: a trick combined with itself

Foucquier and Guedj describe the *sham combination*: one drug split into two tubes can look as if it interacts with itself when its dose–effect curve is not a straight line. The same happens here.

**Our calculation.** Two copies of one trick are treated as double strength, with `S_0 = 1`:

| Strength–speed curve | Multiplicative score | Additive score |
|---|---|---|
| Strafing law, `S = √(1 + k·d)`, k = 1 | −0.144 | −0.096 |
| Strafing law, k = 3 | −0.413 | −0.354 |
| Saturating, `S = 1 + g·d/(1 + d)`, g = 1 | −0.300 | −0.333 |
| Exponential, `S = exp(0.5·d)` | 0 | +0.421 |

The first three are negative **on both scales**, with no interaction at all, because each curve has diminishing returns. If tricks with the same cause simply act like more of the same trick, the hypothesis would be confirmed by curvature alone. That may still be a useful finding, but it is a different claim.

### How we apply it

- **Add 32 sham pairs**, each block with a copy of itself, using the same search budget. Where a second copy is not meaningful, double the strength.
- **Measure each block's curve** at strengths 0, 0.5, 1 and 2.
- Report three averages: sham, same cause, different cause. If *same cause ≈ sham*, tricks with one cause are interchangeable. If *same cause* is clearly below *sham*, they interfere with each other.
- State the claim on both scales and define "disagree" in advance. If both one-sided tests must pass at 5%, the combined test still has a false-alarm rate of at most 5% and needs no correction ([Berger, intersection–union test](https://doi.org/10.1080/00401706.1982.10487790) **[abstract]**).

### Pitfalls

- **Floor and ceiling.** Speeds are floored at 1 m/s and capped by the safety limit. Capped pairs are biased towards "combine badly", and different-cause pairs may be fast more often. Repeat the analysis without capped pairs, as a sensitivity check named in advance.
- **Two speed-ups can disagree by arithmetic.** When both tricks help, the multiplicative expectation is higher than the additive one by `(S_a − S_0)(S_b − S_0)/S_0`. A pair between the two expectations is above zero on one scale and below on the other.
- **Unequal search.** Pairs start from the best solo runs, so they get more total search than solo runs. Give solo runs and sham pairs the same total budget.
- **Confounding.** Blocks with one cause often share a form, a game and a slider. Tabulate this overlap, and report same-form/different-cause pairs separately.
- **Outliers.** The additive score is dominated by fast pairs. Name a robust version, such as the median, as secondary.

---

## 6. Statistics for pairs that share members

**In plain words.** The 496 pairs come from only 32 tricks. Each trick appears in 31 pairs, so one odd trick affects 31 numbers. Treating the pairs as 496 separate facts would make us too sure. **Precisely.** Dyadic data are dependent whenever two pairs share a member.

### Standard methods

| Method | What it does | Source |
|---|---|---|
| **QAP permutation test** | Shuffles the *objects*, not the pairs, which keeps the dependence intact | [Krackhardt](https://doi.org/10.1016/0378-8733(88)90004-4) **[abstract]**; [Dekker and others](https://doi.org/10.1007/s11336-007-9016-1) **[abstract]** |
| **Vertex bootstrap** | Resamples objects and rebuilds the pairs | [Snijders and Borgatti](https://www.stats.ox.ac.uk/~snijders/Snijders_Borgatti.pdf) **[read in part]** |
| **Dyadic-robust standard errors** | Corrects for shared members in regression | [Aronow, Samii and Assenova](https://arxiv.org/abs/1312.3398) **[read]** |
| **Cluster bootstrap** | Resamples whole groups | [Cameron, Gelbach and Miller](https://doi.org/10.1162/rest.90.3.414) **[record]**; [Owen, crossed data](https://arxiv.org/abs/0712.1111) **[read]** |
| **Exact p-value from random shuffles** | `p = (b + 1)/(m + 1)`, never zero | [Phipson and Smyth](https://arxiv.org/abs/1603.05766) **[read]** |

The plan shuffles labels among blocks, which is the QAP idea and is the right family of test.

### A problem with the planned test

A permutation test checks the hypothesis that *labels do not matter at all*. The plan wants to test that *the average gap is zero*. These differ if particular pairs of causes have their own interactions. Related limits of permutation tests on dependent matrices are described by [Guillot and Rousset](https://doi.org/10.1111/2041-210x.12018) **[abstract]**.

**Our calculation** (code in the appendix). Simulated scores had a block effect (SD 1), noise per pair (SD 1) and an effect for each pair of causes (SD *h*). The first row group has no true average gap. The *cause-level test* removes the additive block effects, takes one "different minus same" contrast per cause and applies a one-sided t test with 7 degrees of freedom.

| True gap (in noise SD) | *h* | Planned shuffle | Cause-level test | Both required |
|---|---|---|---|---|
| **0 (false alarms, target 0.05)** | 0 | 0.055 | 0.062 | 0.040 |
| | 0.5 | **0.135** | 0.048 | 0.045 |
| | 1.0 | **0.221** | 0.046 | 0.046 |
| **0.4 (power)** | 0 | 0.828 | 0.772 | 0.751 |
| | 0.5 | 0.701 | 0.434 | 0.432 |
| **0.6 (power)** | 0 | 0.991 | 0.976 | 0.974 |
| | 0.5 | 0.892 | 0.708 | 0.707 |
| **1.0 (power)** | 0 | 1.000 | 1.000 | 1.000 |
| | 0.5 | 0.997 | 0.983 | 0.983 |

Rows with no gap used 2,000 simulated experiments, the others 1,000. The Monte Carlo standard error is at most 0.01 for the first group and 0.016 for the others.

### How we apply it

- **Require both tests.** The false-alarm rate then stays near 5% in all three cases. The price is lower power when causes vary.
- **Interval.** The plan says "resampling blocks" but not how. In a smaller simulation (200 experiments per case), we compared the coverage of nominal 95% intervals at *h* = 0, 0.5 and 1. Resampling blocks *within* causes covered the truth in 100%, 97% and only 75% of cases. Resampling all 32 blocks gave 100%, 100% and 95%: safe, but wide. Resampling whole causes gave 93%, 94% and 93%. Use whole causes, or all 32 blocks, and never within causes only.
- **Pairs of a block with its own copy** arise when a block is drawn twice. They have no score. Drop them, and say so.
- **Seeds are not extra blocks.** Take the median over the 20 seeds first, then analyse 496 numbers.
- Use 9,999 shuffles with a fixed seed.

### Pitfalls

- Eight causes are few. The conclusion covers these eight, and only weakly "causes in general".
- Our simulation assumes normal, additive effects. Real scores will have ceilings and long tails. Re-run it with pilot data from blocks that are *not* among the 32.
- Do not shuffle the 496 pair scores directly. That ignores the shared members.

---

## 7. Building and testing the classification

**In plain words.** We claim that twelve general forms are enough. The fair test uses glitches we have not seen, judged by people or models that did not design the forms, with a pass mark fixed in advance.

### Standard methods

- **Taxonomy building** alternates between examples and concepts until fixed ending conditions hold, for example that no new category was needed in the last round ([Nickerson and others](https://doi.org/10.1057/ejis.2012.26) **[abstract; ending conditions seen in a snippet]**). In software engineering most taxonomies are validated only by illustration ([Usman and others](https://doi.org/10.1016/j.infsof.2017.01.006) **[abstract]**). A held-out test is stronger than usual practice.
- **Agreement between raters.** Report raw agreement and a chance-corrected value such as Cohen's kappa. Kappa becomes misleadingly low when almost all items fall into one category ([Hallgren](https://doi.org/10.20982/tqmp.08.1.p023) **[read]**; [Feinstein and Cicchetti](https://doi.org/10.1016/0895-4356(90)90158-l) **[abstract]**). Krippendorff's alpha handles more raters and missing data ([Hayes and Krippendorff](https://doi.org/10.1080/19312450709336664) **[abstract]**).
- **Interval for a proportion.** Do not use the simple normal one. For small samples [Brown, Cai and DasGupta](https://doi.org/10.1214/ss/1009213286) **[abstract]** recommend the interval of Wilson or that of Jeffreys. We use the one of [Clopper and Pearson](https://doi.org/10.1093/biomet/26.4.404) all the same: it is wider, but it is the one that covers the true share at least 95% of the time, whatever that share is.

### What "24 of 30" can show

**Our calculation**, exact binomial:

| True share of glitches that fit | Chance of passing |
|---|---|
| 50% | 0.1% |
| 62% (last web search) | 2.9% |
| 70% | 16.0% |
| 80% | **60.7%** |
| 90% | 97.4% |

| Observed | 95% Clopper–Pearson interval |
|---|---|
| 24/30 | 61% to 92% |
| 27/30 | 73% to 98% |
| 29/30 | 83% to 99.9% |
| 58/93 (last web search) | 52% to 72% |

Passing with exactly 24 therefore shows that the true share is probably above about 61%. It does not show that it is at least 80%; that would need 29 of 30. The last search result also predicts that this test is likely to fail unless the forms have improved since then.

### How we apply it

- Keep 24 of 30 as the decision rule if wanted, but word the claim as "at least 24 of 30 observed" with the interval, and print the first table above in the preregistration. If the budget allows, raise the number of glitches.
- **Raters.** Two models with correlated errors are close to one rater. In one study, language models gave the same answer 60% of the time when both were wrong ([Kim and others](https://arxiv.org/abs/2506.07962) **[read]**). Use models from different providers, rate separately, record both ratings before any discussion, and let a person check at least ten items without seeing the ratings.
- **Failures count.** An item where a rater cannot find enough information is not dropped. Decide in advance whether it counts as a failure or is replaced, and report how many there were.
- **Independent list.** The Mario glitch study used wiki lists that anyone can read. A similar public list, saved with its date before the draw, is suitable.
- **Independent cause names.** Also map our eight causes to the vocabulary of [the Mario glitch study](https://arxiv.org/abs/2404.14870) **[read]** and report where they do not match.

### Pitfalls

- A public wiki over-represents popular games and named tricks.
- The raters' models may have seen our repository or the same wiki pages. Draw the items after the forms are frozen, and record the model versions.
- "Reproduces the described gain" needs a number. Fix the tolerance, and what to do when the source gives no number.

---

## 8. Searching for new glitches with MAP-Elites

**In plain words.** The search keeps a map of different kinds of movement and stores the fastest example of each kind. **Precisely.** A *descriptor* places a solution in a cell. A new solution replaces the old one only if its score is higher.

### Standard method

- The algorithm of [Mouret and Clune](https://arxiv.org/abs/1504.04909) **[read]**: start with random solutions, then repeatedly change a stored one and try to place it.
- Report **coverage** (share of cells filled), **best score** and **QD-score** (sum of the scores of all filled cells, [Pugh and others](https://doi.org/10.3389/frobt.2016.00040) **[read]**).
- Compare algorithms over many independent seeds and show intervals. For few runs, the interquartile mean with a stratified bootstrap is recommended ([Agarwal and others](https://arxiv.org/abs/2108.13264) **[read in part]**; test choice in [Colas and others](https://arxiv.org/abs/1904.06979) **[abstract]**).

### How we apply it

- **Baselines on the same number of simulated ticks:** pure random search, and plain hill climbing without the map. Random exploration has beaten a learned method in one 3D game study ([Go-Explore 3D](https://arxiv.org/abs/2209.00570) **[read]**).
- Fix the descriptors before the run, for example share of time in the air and path curvature.
- Scores must be positive for the QD-score to make sense. State the offset.
- Validate our code against [pyribs](https://github.com/icaros-usc/pyribs) on a standard test function.
- Re-simulate every reported find at half and double the tick rate. A find that exists at one tick rate only is a Clock effect and must be labelled so.
- "New" requires a search of existing games and must be judged separately from the score.

### Pitfalls

- Changing the grid changes coverage and QD-score. Compare only on one grid.
- A search over open slider values will find trivial wins, such as a very large kick. Limit values to ranges found in real rows, or charge a cost for extreme ones.
- The best of many tries is biased upwards. Report the score from a fresh evaluation if anything in the run is random.

---

## 9. Preregistration

**In plain words.** Write down what you will test and what would prove you wrong before you see results. **Precisely.** This separates confirmatory from exploratory analysis.

### Standard method

- [Nosek and others, "The Preregistration Revolution"](https://pmc.ncbi.nlm.nih.gov/articles/PMC5856500/) **[read]**: define questions and analysis before observing outcomes. If something changes, report the change and the reason. Decision trees can cover foreseeable problems, and earlier knowledge of the data must be stated.
- [Lakens](https://doi.org/10.1525/collabra.117094) **[abstract]** on when and how to deviate, and [Willroth and Atherton](https://doi.org/10.1177/25152459231213802) **[abstract]** on how to report deviations.
- For simulation studies, the **ADEMP** plan: aims, data-generating mechanisms, estimands, methods, performance measures ([Morris and others](https://doi.org/10.1002/sim.8086) **[abstract]**), with a [preregistration template](https://doi.org/10.1037/met0000695) **[abstract]**. It is written for studies of statistical methods, but its headings suit our experiments well.

### How we apply it

- For each hypothesis state: the quantity estimated, the unit of analysis, the test, the threshold, what counts as failure, what counts as inconclusive, and what is excluded.
- State what is already known: the 62% fit in the last search, the 1 of 26 of the earlier version, and every pilot run.
- Pilot on blocks, seeds and courses that are not used in the main experiment.
- Add a table of deviations, with date, reason and expected effect on the result.
- **Time stamp.** Dates in Git commits can be set by the author. Deposit the file in an archive that records its own date, such as [OSF](https://osf.io/) or [Zenodo](https://zenodo.org/), as well as tagging it. This needs an account decision by the project owner.

### Pitfalls

- Tuning before the "frozen" version is allowed, but every change after step 1 must be listed, as the plan says.
- The bot-skill rule replaces weak blocks from a reserve list. Fix the order of that list, and report every replacement.
- Three hypotheses with separate conclusions need no joint correction if each is reported on its own. Do not summarise them as "the framework was confirmed" when only one passed.

---

## 10. Motion sickness and accessibility in first-person games

**In plain words.** When the eyes see motion that the body does not feel, some people get sick. Fast first-person movement is a risky case.

### Standard method

- [Xbox Accessibility Guideline 117](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-117-visual-distractions-motion) **[read]**: avoid camera shake, camera bob, motion blur and weapon sway, or let players turn them off. Offer settings for field of view and camera sensitivity. Allow automatic camera movement to be switched off. Offer a choice of first or third person.
- **Flashing:** no more than three flashes in any second ([WCAG 2.3.1, level A](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) **[read]**).
- **Interface animation** triggered by the user can be switched off unless essential ([WCAG 2.3.3, level AAA](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) **[read]**). Use the browser setting [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion).

### Evidence

- In one study of 40 students, 42% to 56% reported motion sickness while playing a console game for up to 50 minutes ([Stoffregen and others](https://doi.org/10.1518/001872008x250755) **[abstract]**). An earlier study found it with head-mounted displays, more often while standing ([Merhi and others](https://doi.org/10.1518/001872007x230262) **[abstract]**).
- People who *drove* a virtual car were less likely to report sickness than people who watched a recording of the same drive ([Dong and others](https://doi.org/10.1037/a0024097) **[abstract]**).
- The usual questionnaire is the [Simulator Sickness Questionnaire](https://doi.org/10.1207/s15327108ijap0303_3) **[record]**. Reducing the field of view during motion has been studied in virtual reality ([Teixeira and Palmisano](https://doi.org/10.1007/s10055-020-00466-2) **[abstract]**).

### How we apply it

- Keep shake, blur and speed-based field of view off by default, as planned. Add: field-of-view slider, camera sensitivity, third person for every body, and a pause at any time. A fixed reference on screen, such as a dot, is a common suggestion for which we did not check a source.
- **Watching may be worse than playing (Inference from the driving study).** Ghost, replay and demo cameras should start in third person with smooth motion.
- **Camera roll** on walls, loops and gravity changes should have a "keep horizon level" option. This is our inference and is not taken from the guideline.
- Read `prefers-reduced-motion` at first start and set the defaults from it.

### Pitfalls

- Reported rates vary with game, screen, posture and duration. Do not promise that the settings prevent sickness.
- Effects at high speed, such as lines and flashes, can break the three-flash limit even when shake is off.

---

## Appendix: code for the table in section 6

Python 3 with NumPy. It prints every number in that table, and the rows for *h* = 1 that were left out. The interval coverage figures come from a separate, smaller run and are only indicative.

```python
import numpy as np
rng = np.random.default_rng(7)
B, C = 32, 8                                   # blocks, causes (4 blocks each)
lab = np.repeat(np.arange(C), 4)
I, J = np.triu_indices(B, 1)                   # the 496 pairs
same = lab[I] == lab[J]                        # 48 same-cause pairs

def scores(h, gap):
    """Block effects + cause-pair effects (SD h) + noise (SD 1) - gap for same-cause pairs."""
    u = rng.normal(0, 1, B)
    c = np.triu(rng.normal(0, h, (C, C))); c = c + np.triu(c, 1).T
    return u[I] + u[J] + c[lab[I], lab[J]] + rng.normal(0, 1, len(I)) - gap * same

P = [rng.permutation(lab) for _ in range(499)]
K = np.array([p[I] == p[J] for p in P])        # same-cause pairs after each shuffle
diff = lambda s, k: s[~k].mean() - s[k].mean()

def shuffle_test(s):                           # planned test, one-sided, p = (b+1)/(m+1)
    null = (s.sum() - K @ s) / 448 - (K @ s) / 48
    return (1 + (null >= diff(s, same)).sum()) / 500 <= 0.05

X = np.zeros((len(I), B)); X[np.arange(len(I)), I] = X[np.arange(len(I)), J] = 1
Q = np.eye(len(I)) - X @ np.linalg.pinv(X)     # removes one additive effect per block

def cause_test(s):                             # one contrast per cause, t test, 7 degrees of freedom
    r = Q @ s
    d = []
    for c in range(C):
        a, b = lab[I] == c, lab[J] == c
        d.append(r[a ^ b].mean() - r[a & b].mean())
    d = np.array(d)
    return d.mean() / (d.std(ddof=1) / np.sqrt(C)) > 1.895

for gap, runs in ((0.0, 2000), (0.4, 1000), (0.6, 1000), (1.0, 1000)):
    for h in (0.0, 0.5, 1.0):
        t = np.array([(shuffle_test(s), cause_test(s)) for s in (scores(h, gap) for _ in range(runs))])
        print(f"gap {gap} h {h}: shuffle {t[:,0].mean():.3f}  "
              f"cause-level {t[:,1].mean():.3f}  both {t.all(1).mean():.3f}")
```

## Limits of this review

- One AI agent wrote it. No statistician or accessibility specialist has checked it.
- Many sources were seen only as abstracts, because publishers block automated access. The recommendations on interactions, ablation and preregistration should be checked against the full texts before the paper cites them.
- The simulations rest on simple assumptions: normal effects, a balanced design, no ceilings. They show that a problem *can* occur, not how large it will be in our data.
- The cause-level test is a simple construction of ours from standard parts (least squares and a t test). We found no source that uses it in exactly this form.
- Every link was requested on the date below. All DOIs are registered, but many publisher pages and one forum page refused the automated request, so their content was not confirmed that way.
- Specifications, guidelines and software change. The JavaScript lists were read on the date below.

2026-12-24
