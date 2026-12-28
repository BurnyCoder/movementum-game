# Learnings

What we tried, what went wrong, why, and what we would do again. Learnings of single experiments: [comparison](0-validation/learnings.md), [1](1-generality/learnings.md), [2](2-cause/learnings.md), [3](3-pairs/learnings.md), [4](4-search/learnings.md).

## From the literature

- **The core of bunny hopping has been solved; the general form has not.** The mathematics of strafing in Half-Life is [worked out in detail](https://www.jwchong.com/hl/strafing.html). We used it and spent our effort on what ties different tricks together.
- **"Interaction" depends on the scale.** Two gains can look independent when added and dependent when multiplied ([Loftus 1978](https://doi.org/10.3758/bf03197461)). That is why experiment 3 uses three scales and calls anything mixed inconclusive.
- **Pairs are not independent samples.** 496 pairs of 32 tricks are not 496 observations. We simulated the test before using it and found that a shuffle test alone raises up to 22% false alarms in some worlds. A second test was added.
- **A bot finds what you reward.** Searches in simulations often find faults of the simulation ([Lehman et al. 2018](https://arxiv.org/abs/1803.03453)). So the glitch finder checks each find at half and double the tick rate.

## From building the framework

- **"Everything is data" has to be enforced.** The simulation gets every rule without its name, and a check searches the code for names of games and tricks. Before that, several sliders were special cases in disguise, such as "× 127.5" for one glitch.
- **A default that seems harmless can switch off every other trick.** Our first walking rules capped all speed in the air. Every trick then had to turn the cap off. Now the cap limits only air steering.
- **Order is a setting too.** Many glitches exist only because one rule runs before another, for example friction after the jump instead of before.
- **Faults of the solver look like glitches.** Two walls touched in one tick stopped the body dead, and seams between pieces acted as edges. We found both only because an idea behaved oddly.
- **Double names cost hours.** A slider called `strength` existed twice, and a rocket jump went 1,954 m high. A test now forbids such names.

## From testing

- **Every trick needs a control.** A trick that works proves little. The same trick with its cause set to an ordinary value must *not* work. This found tricks that gained speed from the walking rules instead.
- **An outside comparison finds what our own tests cannot.** See the [comparison](0-validation/learnings.md).
- **Bit-identical runs pay off.** Every replay is checked in three browser engines. Without this, records, shared runs and repeated experiments would not hold.
- **Repairs bring in new faults.** Seven times fresh reviewers looked for faults in the simulation, and seven times they found more than ten. In most rounds some came from the repairs before. Every repaired fault got a test that failed first. In the first round two demonstrations turned out to rely on a fault and had to be corrected; after that all demonstrations kept their numbers, yet that did not prevent the next faults. Most faults sat where unusual settings meet, and the demonstrations seldom combine such settings. What helped most was comparing thousands of random mixes before and after a repair.
- **Change text only where it is read.** Mixing two tricks renames their units. That was done by looking for the letters, so a unit called `up` also changed the direction `up`. An automated review of our code found it; our own tests could not, because no shipped trick has such a unit. A test now turns every word of the trick data into the name of a unit and checks that nothing else changes.
- **Two programs for one question drift apart.** A stack decides which rules of its blocks act and how strongly. Pressing a stack into one block decided that again, with less care: 34 of about 21,700 mixes of two shipped tricks moved differently from their stack. Both now ask the same function, and none of 21,749 mixes differs. No experiment used pressed or morphed blocks, so no result changes.
- **Test charts with untidy data.** Our invented data had the tricks sorted by cause, the real data did not. The chart of all pairs looked right for days and was wrong on the first real result.
- **A search bot is a good puzzle tester.** It found seven shortcuts in four puzzles. A miss still proves nothing.

## From running experiments

- **Let someone else read the program before the freeze.** The review found that a crashed run would have been skipped without a word, and that a trick could have passed because of it.
- **Test the statistics on invented data with a known answer.** That showed errors before real data could tempt us.
- **Freeze, then draw at random with a public number.** Nobody, including us, could choose the glitches of experiment 1. 20% of them fit. Among glitches that we had gone looking for, the searchers had judged that 62% fit, though nobody had written those rows down and run them.
- **Say what must not be opened.** Both raters of experiment 1 read a file that revealed that decoys exist.
- **Measure the running time early.** The first plan of experiment 3 would have taken about 21 hours. Smaller searches brought it down to about 5. We then removed waste from the program and hoped for 3. The log says that it took about 5 after all.
- **Count the rare group.** Experiment 3 compared <!-- val first.pairs.different-cause pairs -->448<!-- /val --> pairs with <!-- val first.pairs.same-cause pairs -->48<!-- /val -->. The smaller number decides how wide the interval is. A plan with more tricks per cause, and so more pairs that share one, would have told us more.
- **Look at the median of a control too.** One control of experiment 3 passed because a single extreme value balanced many small deviations.
- **Let someone else recompute the last result, too.** Fresh reviewers got all our numbers for experiment 3 from the raw data. But they found a conclusion that did not follow from them: we had taken a rise of an average for "a better player gets more out of mixes", when one trick had only been measured slower.
- **Labels are judgements.** A second, blind labeller agreed with our cause in two thirds of the cases. Any claim that rests on "the cause" of a trick inherits this doubt.
