# Experiments

**In plain words:** Movementum describes movement tricks of many games with twelve general rules that have sliders. We asked four questions about it, wrote down in advance how we would answer them and what would count as failure, and then ran the tests.

| | Question | Needed | Observed | Answer |
|---|---|---|---|---|
| [1](1-generality/experiment.md) | Do the rules fit glitches they were not made for? | 24 of 30 random glitches | <!-- val generality.fits.k -->6<!-- /val --> of 30 | **<!-- val generality.decision -->not supported<!-- /val -->** |
| [2](2-cause/experiment.md) | Is the cause we name for each trick the real one in the simulation? | 80% of the tested tricks | <!-- val first.cause.passed.text -->33 of 87 (38%, 95% interval 28 to 49%)<!-- /val --> | **<!-- val first.cause.decision -->not supported<!-- /val -->** |
| [3](3-pairs/experiment.md) | Do tricks with different causes combine better than tricks with the same cause? | all six tests with *p* < 0.05 | no test passed; relative to each trick alone, different causes were <!-- val first.pairs.scales.gains multiply.gap as a factor -->0.898<!-- /val --> times as fast as same causes (95% interval <!-- val first.pairs.scales.gains multiply.interval as factors -->0.45 to 1.92<!-- /val -->) | **<!-- val first.pairs.decision -->not supported<!-- /val -->** |
| [4](4-search/experiment.md) | Does a search that keeps many kinds of solutions find more than random search and hill climbing? | both intervals above zero | <!-- val first.maps.qd: map-elites minus.random.difference -->146<!-- /val --> and <!-- val first.maps.qd: map-elites minus.hill climbing.difference -->179<!-- /val --> points more; both intervals above zero | **<!-- val first.maps.decision -->supported<!-- /val -->** |

Before that, a [comparison with other programs](0-validation/experiment.md) checked whether the simulation gets known tricks right: <!-- val validation first.same -->12<!-- /val --> of <!-- val validation first.compared -->29<!-- /val --> agreed within 1% at the first try, <!-- val validation frozen.same -->23<!-- /val --> after corrections, and <!-- val validation.same -->20<!-- /val --> of <!-- val validation.compared -->27<!-- /val --> with the present rules.

**What this adds up to.** One of four predictions held. We do not sum them up as "the framework was confirmed" or "refuted", because each asks something else:

- The rules are a good *language* for the tricks that we chose ourselves. They are no general account of glitches (1).
- Naming *one* cause per trick is too simple. The named cause usually matters, but in most tricks not alone (2). It also did not tell us how well two tricks combine (3). Experiment 3 could only have found a large difference, so this last point is weak.
- Keeping the best run of every kind finds more kinds of fast movement than two simpler searches, but no faster single runs than hill climbing (4).

What we learned on the way: [learnings.md](learnings.md).

## How it was done, and why this way

- **Plan first.** Questions, measures, tests and failure rules are in the [preregistration](../preregistration.md), published before the first run ([why this matters](https://doi.org/10.1073/pnas.1708274114)). What was done differently is listed there.
- **Freeze.** The forms, tricks and programs were frozen as the version `forms-frozen`. All experiments ran on it. Later we found errors in the rules of many tricks and faults in the simulation, and corrected them ([tricks](../reviews/2026-12-25-source-check.md), [simulation](../reviews/2026-12-25-audit-of-the-game.md)). The plan asks for a repetition of experiments 2 to 4 with the corrected version. **It is postponed**, so their results here belong to the frozen version, faults included.
- **Draws that nobody can steer.** Everything that was drawn for the four experiments (glitches, tricks, partners, pairs, a random slider) follows from one value of the public [drand](https://drand.love/) beacon, published after the freeze. The searches and the statistics use fixed start numbers.
- **Interventions, not correlations.** Experiment 2 changes one slider and measures again. So it supports a claim about causes, but only inside our simulation.
- **Raw data and one command.** Every run is stored in [results/](../../results/). `npm run analysis` makes all numbers, tables and figures from them, also the ones on this page.

## Words

| Word | In everyday terms | Precisely |
|---|---|---|
| Form | a general rule with sliders | one of twelve functions that change the state of a body |
| Row | one setting of a rule | a form with a value for each slider that is not neutral |
| Block | a trick you can switch on | a named list of rows, with sources, a demonstration and a control |
| Control | the trick with its cause switched off | the same block with the setting named as its cause at the ordinary value (in a few blocks several settings, or the whole block off) |
| Bot | a program that plays | random search and hill climbing over key patterns and view rules |
| Seed | a number that starts the dice | repeated searches with different seeds show how much luck matters |
| 95% interval | the range that fits the data | Clopper–Pearson for counts, bootstrap for the others |
| *p* | how often chance alone gives such a result | probability of a result at least as large if there were no real difference |
