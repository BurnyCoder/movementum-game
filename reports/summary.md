# Summary

**What it is.** [Movementum](https://burnycoder.github.io/movementum-game/) is a game and a research project about moving fast. Players of many games know tricks such as bunny hopping, rocket jumping or the backwards long jump. Here they are not programmed one by one. Each is a list of values for twelve general rules, called *forms*. So every trick can be opened, bent with sliders and mixed with others.

**What is in it.** <!-- val project.blocks -->725<!-- /val --> blocks (tricks, ways of walking and <!-- val project.ideas -->59<!-- /val --> ideas of our own) with material from <!-- val project.games -->144<!-- /val --> games, a sandbox with a map editor, <!-- val project.courses -->17<!-- /val --> timed courses, <!-- val project.puzzles -->24<!-- /val --> puzzles, a practice room for each trick, live graphs and a search that looks for new glitches.

**What we wanted to know.** Are speed glitches of different games settings of a few common rules? The forms were made while looking at known tricks, so it proves little that those fit. We wrote down [four hypotheses](preregistration.md), and what would count as failure, before we tested them.

| Hypothesis | Needed | Observed | Verdict |
|---|---|---|---|
| 1. The forms fit glitches drawn at random from public lists | 24 of 30 | <!-- val generality.fits.text -->6 of 30 (20%, 95% interval 8 to 39%)<!-- /val --> | **<!-- val generality.decision -->not supported<!-- /val -->** |
| 2. The cause we name for a trick is the one that matters in the simulation | 80% of the tested tricks | <!-- val first.cause.passed.text -->33 of 87 (38%, 95% interval 28 to 49%)<!-- /val --> | **<!-- val first.cause.decision -->not supported<!-- /val -->** |
| 3. Tricks with different causes combine better than tricks with the same cause | a positive gap on three scales, six tests with *p* < 0.05 | no test passed; different causes were <!-- val first.pairs.scales.gains multiply.gap as a factor -->0.898<!-- /val --> times as fast as same causes, relative to each trick alone (95% interval <!-- val first.pairs.scales.gains multiply.interval as factors -->0.45 to 1.92<!-- /val -->) | **<!-- val first.pairs.decision -->not supported<!-- /val -->** |
| 4. A search that keeps the best run of every kind beats random search and hill climbing | both 95% intervals above zero | <!-- val first.maps.qd: map-elites minus.random.difference -->146<!-- /val --> and <!-- val first.maps.qd: map-elites minus.hill climbing.difference -->179<!-- /val --> points more | **<!-- val first.maps.decision -->supported<!-- /val -->** |

**What it means.**

- The forms are a workable language for the tricks that we chose ourselves. They are no general account of glitches: most of the glitches drawn at random did not fit, often because no source says what the game does wrong.
- Asking for *the* cause of a glitch is often the wrong question. The setting we named was usually part of the answer, and in most tricks not all of it. In <!-- val first.cause.the bot brought the gain back -->10<!-- /val --> tricks the repaired rule stopped the known way of playing, but a simple search program kept more of the speed in another way, in <!-- val first.cause.the bot brought nearly all of it back -->3<!-- /val --> of them nearly all. Whoever repairs a glitch should search for new ways and not only try the old one.
- Whether two tricks gain speed for the same reason did not tell us how well they combine. The test could only have found a large difference. What we noticed afterwards: a second trick seldom helps much. <!-- val first.pairs.together.all pairs.a quarter faster.k -->62<!-- /val --> of <!-- val first.pairs.together.all pairs.a quarter faster.n -->496<!-- /val --> pairs were at least a quarter faster than the better trick alone, <!-- val first.pairs.together.all pairs.a fifth slower.k -->95<!-- /val --> at least a fifth slower.
- If you want many different ways to move, keep the best of every kind. If you want only the fastest, simple hill climbing did as well.

**What to be careful about.**

- **Experiments 2 to 4 tested a version with errors.** Later we compared all <!-- val source check.blocks -->367<!-- /val --> tricks that come from source code with their sources and had fresh reviewers attack the simulation. Many errors were found and corrected in the game. The experiments should be repeated with the corrected version; the project owner has postponed that. What it would give is unknown.
- AI agents wrote the rules, the experiments and the texts, and other AI agents rated and reviewed them. No person has checked the ratings.
- The experiments show causes in our simulation, not in the original games.
- The public lists of experiment 1 describe almost only Nintendo games. The program that plays is no skilled player. Fun was not measured.

More: [paper](paper.pdf) · [all experiments](experiments/experiments.md) · [learnings](experiments/learnings.md) · [reviews](reviews/) · [how to repeat the experiments](../docs/repeat-experiments.md)
