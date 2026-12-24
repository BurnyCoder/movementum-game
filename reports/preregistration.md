# Preregistration

Written on 2026-12-24, before any of the experiments below was run. It fixes the questions, the measures, the tests, and what would prove us wrong. The background is in [literature-review.md](literature-review.md) and [standardized-methods-review.md](standardized-methods-review.md); "methods review" below means the second one.

**In plain words.** Movementum says that very different speed tricks from games are special cases of twelve general rules. We ask four questions. Can the rules describe tricks they were not made for? Is the reason we give for each trick the real reason inside our simulation? Do tricks with different reasons combine better than tricks with the same reason? Does a map-based search find more kinds of fast movement than plain guessing?

**Words used here.** A *block* is one trick: a few *rules*, each one of the twelve *forms* with slider values. *Neutral* is the slider value that does nothing. The *bot* is a program that searches for good key presses and mouse turns. A *run* is one attempt of 5 simulated seconds. The *frozen version* is the Git tag `forms-frozen`; it is set before experiments 1 to 4 start, and the forms and their sliders do not change after it.

## What we already know

These facts were known when this was written. They are not results of the experiments.

- An earlier version of the framework would have described 1 of 26 tricks without changes ([fit-test-of-earlier-version.json](../research/fit-test-of-earlier-version.json)).
- In the last web search, the searchers judged that 58 of 93 finds (62%) fit the forms without a change. General additions were then made for the other 35, so those 93 cannot be used as a test any more.
- 49 number checks on an early engine all gave the expected values. Most expected values came from the same research as the rules, so this shows that the forms can *express* the tricks and nothing more.
- 2,500 pairs of rows were run on that early engine, only to see whether numbers stay finite. We looked at crashes and limits, not at whether pairs combine well.
- **Every block ships with a demo and a control.** The control sets the predicted cause to its ordinary value and must remove the effect, otherwise the block is not accepted. So one part of experiment 2, "the predicted fix removes the gain with the scripted demo hands", is known in advance and is not evidence. The rival fixes, the runs with all rivals fixed, and the repeated search after each fix have not been run.
- One run of 5 seconds takes about 20 ms on one processor core. Budgets below follow from that.

## Validation (no hypothesis)

Before the experiments we check the simulation against sources that do not depend on our rows.

1. **Second version.** For at least 20 blocks with the badge "source code", an agent that has not seen the rows writes a small test-only version of the original rule from the published source. Both get the same start and the same inputs. Tolerance: 1% of the final speed, or 1% of the largest height for tricks that gain height. An AI-written second version can share our mistakes, so this is weak evidence.
2. **Public re-implementations.** Where a public package simulates the original rule, we compare with it. Planned: elytra gliding against [prismarine-physics](https://github.com/PrismarineJS/prismarine-physics) and stacked lines against [lr-core](https://github.com/conundrumer/lr-core).
3. **Same result everywhere.** The same replays must give the same fingerprint in Node, Chromium, Firefox and WebKit.

All mismatches are reported, also those that we then fix.

## Experiment 1: do the forms fit tricks they were not made for?

**Hypothesis 1.** At least 80% of glitches drawn from public lists can be written as rows of the frozen forms.

- **Sampling frame.** All entries of the glitch lists in the [Super Mario Wiki category "Glitches"](https://www.mariowiki.com/Category:Glitches), the glitch pages in the [ZeldaSpeedruns](https://www.zeldaspeedruns.com/) sitemap, and the technique pages of the [SourceRuns wiki](https://wiki.sourceruns.org/). Games that appear in `research/` are removed. A copy of the list of titles is saved with its date before the draw. We have looked at the index pages only, not at the entries.
- **Draw.** The titles are sorted and put in random order with the SHA-256 value of the `forms-frozen` commit as seed. Going down the list, an entry counts if its text says that the player moves faster, farther, higher or to a place that is normally closed. The first 30 such entries are the sample. An entry about a movement gain whose text does not say how it is done stays in and counts as *not fitting*.
- **Raters.** Two AI raters of different model families, neither of which wrote forms or rows, work separately. Each writes rows for every sampled entry and runs them. Both ratings are stored before they see each other's. The project owner is invited to check ten entries; if that does not happen, the report says so.
- **An entry fits** if rows reproduce the described gain without new code, without a new slider and without typing in the final speed. If the source gives a number, the result must be within 20% of it. If not, the gain must have the described direction, be at least 10% over the same run without the rows, and vanish when the described cause is removed. If the raters disagree, the entry does not fit.
- **Result.** The number of fitting entries out of 30 with a 95% Clopper–Pearson interval, raw agreement and Cohen's kappa. **The hypothesis fails if fewer than 24 of 30 fit.**
- **What this can show.** With a true share of exactly 80%, the test passes only 61% of the time; with 62%, 3% of the time; with 90%, 97%. Twenty-four of 30 gives an interval from 61% to 92%, so a pass will be worded as "24 of 30 observed", never as "80% proven". Our own guess is that this test is more likely to fail than to pass.

## Experiment 2: is the predicted cause the real one?

**Hypothesis 2.** For at least 80% of the tested blocks, the predicted cause is needed for the gain and neither rival explanation is.

- **Blocks.** All blocks in the frozen version that have the badge "source code", a named `cause`, a control and two `rivals`, and whose gain is large enough to measure: at least 1 m/s (or 0.5 m for height and distance) and at least 10% over the same run without the block. The number that drop out is reported.
- **Rivals.** The author of each block wrote two other explanations, each as one changed slider, without running them. An agent that wrote no rows then checks the list for weak rivals and may add a third one. Both lists are stored in the frozen version, before any rival is run.
- **Conditions per block:** without the block; full block; predicted cause fixed; each rival fixed; all rivals fixed; everything fixed. "Fixed" means set to the ordinary value named in the data file.
- **Hands.** Every condition is played by the scripted demo hands and by the bot, which searches again from scratch in that condition (1,000 runs, 5 seeds). The best result counts, so a gain is not declared gone only because old inputs no longer fit.
- **Measure.** Remaining gain = (fixed − without) ÷ (full − without). A fix *removes* the gain if less than 10% is left.
- **A block fails** if the predicted fix does not remove the gain, or if a rival fix does. Blocks where cause and a rival are both necessary fail too, and are counted separately. **The hypothesis fails if more than 20% of the tested blocks fail.** We also report how often the gain stays with all rivals fixed.
- **Scope.** This is an intervention, so it supports a causal claim, but only about our simulation and not about the original games.

## Experiment 3: do different causes combine better?

**Hypothesis 3.** Two tricks with different causes speed you up more, relative to what each does alone, than two tricks with the same cause.

- **Blocks.** Eight causes, four blocks each: `one-way limit`, `missing limit`, `skipped loss`, `misdirected correction`, `repeated bonus`, `height into speed`, `uncapped push`, `stale or coarse number`. This makes 48 same-cause and 448 different-cause pairs.
- **Which four.** Decided by a rule, not by us. A block is eligible if it names a cause, works on the default body, does not replace an exclusive part (body, base rules, tick rate), and does not reach the safety limit alone. Eligible blocks are sorted by the SHA-256 value of their id. Going down the list, a block is taken if its cause still needs blocks, no variant of the same trick was taken, and it sets no ground, hit or clock slider that a taken block also sets. The following blocks form the reserve list in the same order. If a cause has fewer than four eligible blocks, that cause is dropped and the numbers above change accordingly; this is reported.
- **Bot check.** Before any pair is run, a block is replaced by the next reserve if the bot reaches less than 80% of the speed of the block's own scripted hands on the course.
- **Course and start.** One course for all: flat ground, a wide corridor, ramps down and up, low ceilings, ice, stairs and a moving floor, repeated every 60 m. Start at 5 m/s, 120 ticks per second, 5 seconds.
- **Score of a run.** *S* is the highest speed that was held for a full second, counted as at least 1 m/s. In formula: the largest, over all one-second windows, of the smallest total speed in the window.
- **Search.** Each search has 1,500 runs and is repeated with 10 seeds, five in each stack order. Single blocks and the empty stack are searched twice in a row, the second time from the best run of the first. Pairs are searched once, starting from the best first-round runs of both blocks. So every score rests on 3,000 runs that lead to it. A block's or pair's value is the median over seeds.
- **Scores of a pair.** Multiplicative: `log(S_ab · S_0 / (S_a · S_b))`. Additive: `S_ab − S_a − S_b + S_0`. Zero means that the two gains multiply, or add. Neither formula is new; both are standard null models (methods review, section 5).
- **Self-pairs.** Each block is also paired with a copy of itself (32 pairs, same budget), and measured at strengths 0, 0.5, 1 and 2. A trick with diminishing returns scores below zero with itself although nothing interacts. If same-cause pairs score like self-pairs, the honest reading is "tricks with one cause are more of the same", not "they interfere".
- **Tests, on each scale.** *Gap* = mean score of different-cause pairs minus mean score of same-cause pairs.
  1. Shuffle test: the cause labels are shuffled among the 32 blocks 9,999 times; one-sided *p* = (b + 1) ÷ 10,000.
  2. Cause-level test: additive block effects are removed by least squares, one contrast is formed per cause, and a one-sided t test with 7 degrees of freedom is applied. Code is in the appendix of the methods review.
- **Decision.** Supported if the gap is above zero and all four tests give *p* < 0.05. Not supported if neither test passes on either scale. Everything else is **inconclusive**. A gap below zero is reported as a result against the hypothesis. Both tests are required because the shuffle test alone gave up to 22% false alarms in our simulation of the design.
- **Interval.** 95% from 10,000 bootstrap samples of whole causes; a second one from resampling all 32 blocks. Pairs of a block with itself that arise in resampling are dropped.
- **Named in advance as secondary:** medians instead of means; without pairs that hit the safety limit; same-form against different-form pairs, because blocks with one cause often share a form; the three averages (self, same cause, different cause).
- **Pairs that hit the safety limit** (10⁶ m/s) stay in, counted at the limit, and their number is reported.
- **Controls.** The empty stack; four neutral blocks (a real block with strength 0), whose scores must be 0 within the spread between seeds; random inputs instead of the bot.
- **Sensitivity.** On 40 pairs drawn at random, with 4 seeds: tick rate 60, 120 and 240; strength 0.5, 1 and 1.5; budget × 0.25, × 1 and × 4.

## Experiment 4: does a map-based search find more?

**Hypothesis 4.** With the same number of runs, MAP-Elites reaches a higher QD-score than random search and than hill climbing.

- **Method.** [MAP-Elites](https://arxiv.org/abs/1504.04909): keep the best solution per kind of movement, change stored ones, keep improvements. A solution is a set of slider values inside the range seen in real rows, plus the bot's inputs. The map has 12 × 12 cells: share of time in the air (0 to 1), and how much the path turns (0 to 360° per second).
- **Score** of a solution: *S* as in experiment 3, minus 1 m/s, so never negative. **QD-score**: sum over all filled cells. Solutions that hit the safety limit, or whose speed changes by more than 20% at half or double the tick rate, are not stored.
- **Budget.** 20,000 runs per method, 10 seeds each.
- **Test.** Median QD-score with a 95% bootstrap interval of the difference (10,000 samples over seeds). **The hypothesis fails unless both intervals lie above zero.** Coverage and best score are reported too.
- **Finds.** A find is called *new* only after a web search for the same cause. That judgement is separate from this test and is exploratory.

## The bot

A run is described by 8 segments. Each has a length (0.1 to 1.25 s), direction keys, a pattern for jump and for every other key that the active blocks listen to (off, held, tapped with a period), a view rule (turn at a fixed rate; alternate left and right with a period; look at an angle to your travel) and a pitch. Search: random runs for the first tenth of the budget, then the best run is changed in one to three places and replaced if the change is not worse; every tenth try is a fresh random run. The same code and settings are used for all conditions. Its source is part of the frozen version.

## Rules for the analysis

- Four hypotheses, four separate answers. They will not be summed up as "the framework was confirmed".
- No run is left out. A crash or a value that is not a number counts as a bug: it is fixed, listed below, and the whole experiment is repeated.
- Bot settings may be tuned before the frozen version, on blocks that are not among the 32 and on another course.
- Raw results go to `results/`, one file per experiment. All tables and figures are made from them by one command.
- Everything not described here is reported as exploratory.

| Heading of the ADEMP plan for simulation studies | Here |
|---|---|
| Aims | The four hypotheses |
| Data-generating mechanisms | The frozen simulation, blocks and course; random draws only for sampling, search and resampling |
| Estimands | Share of fitting entries; share of blocks with a confirmed cause; gap in mean pair score; difference in QD-score |
| Methods | Raters; fixing one slider; shuffle and cause-level test; bootstrap |
| Performance measures | Intervals as stated; false-alarm rates of the pair tests from the methods review |

## Differences from the plan that was approved

| Change | Reason |
|---|---|
| Two tests and two scales are required in experiment 3; self-pairs and strength curves added | Methods review, sections 5 and 6 |
| 10 seeds and 1,500 runs per search instead of 20 and 5,000 | One run takes about 20 ms; the planned size would need about 21 hours on 14 processor cores, this one about 4 |
| Equal search budget for single blocks and pairs | Otherwise pairs would get more search |
| The 32 blocks are chosen by a rule instead of being listed | Most rows are still being written, and a rule leaves us no choice |
| Condition "all rivals fixed" and a new search after each fix in experiment 2 | Methods review, section 4 |
| The control of each block is run while building | It keeps rows honest; the price is stated under "What we already know" |
| Experiment 4 added | The glitch finder needs a comparison with random search |

## Changes after this version

Every change is listed here with its date, its reason and its expected effect.

| Date | Change | Reason | Known results at that time |
|---|---|---|---|
| | | | |

## Limits

- AI agents wrote the forms, the rows, the bot, the raters' instructions and this document. Raters from one company can share blind spots.
- The sampling frame leans towards Nintendo games and Source engine games. Hypothesis 1 therefore speaks about such lists, not about all games.
- Eight causes are few. Hypothesis 3 speaks about these eight.
- The bot is not a skilled player. A trick that needs very fine timing may score low although a person could do better; the bot check only covers this in part.
- Git dates can be set by the author. An archive with its own date stamp, such as [OSF](https://osf.io/) or [Zenodo](https://zenodo.org/), needs the project owner's account.
- Fun is not measured.
