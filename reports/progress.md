# Progress

Newest entry first. Times are in UTC.

## 2026-12-28, 19:30

**In plain words:** all four experiments are done and written up. Still missing are the repetition of experiments 2 to 4, which the project owner has postponed, and some smaller things that the [plan](plan.md) lists as not built. The last open result is in, and it is another no: tricks that gain speed for *different* reasons did not combine better than tricks that gain it for the same reason. The numbers scatter so much that only a large difference could have been found.

| Step | State |
|---|---|
| [Experiment 1](experiments/1-generality/experiment.md) | **<!-- val generality.decision -->not supported<!-- /val -->**, <!-- val generality.fits.k -->6<!-- /val --> of 30 |
| [Experiment 2](experiments/2-cause/experiment.md) | **<!-- val first.cause.decision -->not supported<!-- /val -->**, <!-- val first.cause.passed.k -->33<!-- /val --> of <!-- val first.cause.passed.n -->87<!-- /val --> (<!-- val first.cause.passed.percent -->38%<!-- /val -->) |
| [Experiment 3](experiments/3-pairs/experiment.md) | **<!-- val first.pairs.decision -->not supported<!-- /val -->**; different causes were <!-- val first.pairs.scales.gains multiply.gap as a factor -->0.898<!-- /val --> times as fast as same causes, and <!-- val first.pairs.scales.gains multiply.interval as factors -->0.45 to 1.92<!-- /val --> times fits the data |
| [Experiment 4](experiments/4-search/experiment.md) | **<!-- val first.maps.decision -->supported<!-- /val -->** |
| [Faults in the simulation](reviews/2026-12-25-audit-of-the-game.md) | seven rounds of repairs done, published as `forms-corrected-2`; we stopped looking there, so some may be left |
| [All runs](runs.md) | listed with their times and what they need |
| Paper, README, posters, results page | complete and online; all texts were checked once more by [fresh reviewers](reviews/2026-12-28-final-audit.md), and what they found is corrected |
| Repetition of experiments 2 to 4 | **postponed**; about 6 hours of computing when it is taken up again ([how](../docs/repeat-experiments.md)) |

**What went wrong since the last entry**
- The computer restarted while the two reviewers of the sixth round were at work. Their scripts and measurements were in files, so only the end of both reviews was lost.
- The sixth round of repairs brought in two serious faults: some tricks doubled your speed in every step at double strength, and tricks that players save ran at the wrong pace. The seventh round found and repaired them.
- The chart of all pairs on the results page was in the wrong order. We saw it only with the real data.
- A test with a fresh copy of the project showed that the trial run and some scripts, which our texts link to, had never been published. They are now, and a fresh copy computes every number, table and figure again without a difference.
- The last audit found a wrong conclusion in our report on experiment 3, a promised statement that we had forgotten, and a broken chart on the results page. No verdict and no planned number changed.

## 2026-12-25, 10:50

**In plain words:** all four experiments have run once. Two ideas failed, one passed, and nobody has looked at the fourth result yet. The project owner has **postponed the repetition** of experiments 2 to 4 with the corrected tricks. We finish the game, the paper and the README with the results of the first run, and say everywhere that they belong to a version with errors.

| Step | State |
|---|---|
| [Experiment 1](experiments/1-generality/experiment.md) | **not supported**, 6 of 30 |
| [Experiment 2](experiments/2-cause/experiment.md) | **not supported**, 33 of 87 (38%) |
| [Experiment 3](experiments/3-pairs/experiment.md) | has run; is evaluated once the repaired version is published, so that its result cannot influence the repairs |
| [Experiment 4](experiments/4-search/experiment.md) | **supported** |
| All 367 source-code tricks corrected after the comparison with their sources | done |
| [Faults in the simulation and the interface](reviews/2026-12-25-audit-of-the-game.md) | three rounds of repairs done; the fourth is under way |
| Repetition of experiments 2 to 4 | **postponed** by the project owner; about 6 hours of computing when it is taken up again ([how](../docs/repeat-experiments.md)) |
| Paper, README, posters, results page | texts changed to one run; experiment 3 is missing |

**What went wrong since the last entry**
- Every round of repairs of the simulation brought in new faults, which only the next reviewers found. One old fault could make the game hang for ever: a wall that gives back more speed than it takes.

## 2026-12-25, 05:45

**In plain words:** two of our four ideas have failed the test, one has passed, and the last one is still running. An audit also found a wrong number in one of our main examples. So we compared every trick that claims to follow published code with that code, and are correcting what differs. Then experiments 2 to 4 run again, as our plan demands.

| Step | State |
|---|---|
| [Experiment 1](experiments/1-generality/experiment.md): do the rules fit random glitches? | **not supported**, 6 of 30, 24 were needed |
| Experiment 2: is the named cause the real one? | first run done: **not supported**, 33 of 87 (38%), 80% were needed |
| Experiment 3: do different causes combine better? | first run going, about 1.5 hours left |
| Experiment 4: which search finds more? | first run done: **supported** |
| Audits of all [claims](reviews/2026-12-25-audit-of-claims.md) and [sources](reviews/2026-12-25-audit-of-sources.md) | done, findings corrected |
| All 367 tricks with the badge "source code" compared with their source | done: [378 differences](../results/validation/source-check/) in 224 tricks, most of them small |
| Correcting these tricks | 3 of 9 families done |
| Repetition of experiments 2 to 4 with the corrected tricks | next; about 4 to 5 hours of computing |
| Paper, README, posters, results page | text for the finished experiments written, the rest waits for the repetition |

**What went wrong since the last entry**
- The speed limit of the back hop was 209 units per second instead of 285. The number came from our notes, and no check had compared it with the source.
- Experiment 3 started more than an hour late, because the script that should have started it was waiting for a file that never came.

## 2026-12-25, 03:00

**In plain words:** the rules are frozen and the experiments are running. The first answer is in, and it is a no: of 30 glitches drawn at random from public lists, only 6 could be written with our rules, and we had asked for 24. Often the list says what to do but not why it works.

| Step | State |
|---|---|
| Version for the experiments frozen, random number drawn afterwards | done |
| [Experiment 1](experiments/1-generality/experiment.md): do the rules fit random glitches? | done: **not supported**, 6 of 30 |
| Experiment 2: is the named cause the real one? | running, about half done |
| Experiment 3: do different causes combine better? | first step done: 283 of 543 blocks are fast enough, and a blind second labeller agreed with the cause of 188. The search of all pairs starts by itself, about 2.5 hours |
| Experiment 4: which search finds more? | starts after experiment 2, about half an hour |
| Paper, results page, poster, new README | drafted, waiting for the results |
| Independent checks of claims and sources | running |

**What went wrong since the last entry**
- Both raters of experiment 1 read a program file that says that decoys exist. We had not told them to leave it closed. This and five smaller differences are listed in the [preregistration](preregistration.md).
- Four of the 40 cards differ from their source in a way that could have changed a verdict. Even if all of them had counted as fitting, the result would be the same.

## 2026-12-25, 01:20

**In plain words:** before the real experiments we compared 45 runs with rules that other people published or that a second writer wrote from the same source. That uncovered mistakes in our tricks and two in the simulation. They are fixed. The experiment programs were reviewed too, and every finding is dealt with. No experiment has been run yet.

| Step | State |
|---|---|
| Second versions of 29 tricks, written by agents that did not see our rules | done: 12 agreed within 1% at the first try, 23 after corrections on both sides |
| Comparison with two public packages (Minecraft gliding, Line Rider) | done: 8 of 13 runs agreed at the first try, 15 of 16 now |
| [Review of the experiment programs](reviews/2026-12-25-experiment-code.md) | done, all 12 findings fixed |
| Rival explanations of 24 corrected tricks judged again | done |
| Preregistration | version 4 |
| New demo runs for 15 levels, because the corrected tricks move differently | done; all 42 levels that need a run have one |
| Experiments | next, after this version is frozen |
| Paper, poster, final README and audit | open |

**What went wrong since the last entry**
- Fuses of grenades and rockets burned one step too short.
- Zones came one step late if you started inside them.
- A crash during an experiment would have been skipped silently, and a trick could have passed because of it. The programs now stop instead.
- The bot tapped keys at a rhythm counted in steps. A check at another step rate would have changed the rhythm as well.
- One second version was wrong because our task sheet described a start that the original game does not allow. The sheet was corrected, not the trick.

## 2026-12-24, 23:50

**In plain words:** every puzzle now really needs its trick, 44 more tricks are in, and the simulation is faster. The programs for the experiments are written and tested with invented data. No experiment has been run yet.

| Step | State |
|---|---|
| Tricks: 725 blocks, 44 more than at the last entry | done |
| Puzzle shortcuts: the solver tried 102 wrong choices of blocks | done, none works |
| First run, courses, puzzles, editor, glitch finder | done |
| Experiment programs and statistics | written; checked on invented data with a known answer |
| Review of the rival explanations by agents that wrote no rows | in progress |
| Balance, playing every mode by hand | in progress |
| Experiments | open; none has been run |
| Paper, poster, final README and audit | open |

**What went wrong since the last entry**
- Seven wrong choices solved four puzzles. Gaps, walls and decoys were changed; the solver then found no more shortcuts. A miss is evidence, not proof.
- Portals sent you out backwards if you came from their back. The front is now the side you come from.
- Firefox on Linux without a graphics driver showed a blank page. Players now get an explanation, and the automatic check runs Firefox with a virtual screen.
- The glitch finder searched on levels whose named pieces, such as boosters, had no rules yet. An automatic review comment found it.
- Trial runs showed that experiment 3 would take far longer than planned. Part of that was waste: settings were rebuilt about eight times per tick, and pieces that never move were visited every tick. After the repairs, and with belts instead of moving platforms on the course, 15 workers manage about 1,200 runs of five seconds per second. All stored runs still give identical results.

## 2026-12-24, 22:15

**In plain words:** the game now has everything it was planned to have except polish: a guided first run, 17 timed courses, 24 puzzles, a map editor and a bot that looks for new glitches. No experiment has been run yet.

| Step | State |
|---|---|
| Rows for all researched tricks and my own ideas (681 blocks without the test ones) | done; doubts are listed per trick on its card |
| First run, 17 courses, 24 puzzles, each with a run by the search bot that finishes it | done |
| Morph, family view, share links, rewind, ghosts, medals, replay files, map editor, glitch finder | done |
| Looking for puzzle shortcuts, balance, playing every mode by hand | in progress |
| Experiments | open; none has been run |
| Paper, poster, final README and audit | open |

**What went wrong since the last entry**
- Two opposite walls touched in the same tick stopped the body dead, and at the seam between two pieces it hit an invisible edge. Both were faults of the collision code, found while trying the ideas. They are fixed and tested.
- Crouch was on Ctrl. Ctrl+W closes the browser tab, so crouching while walking forward could end the game. It is now C or X.
- Two puzzles could not be solved by the search bot in 40 minutes. One needed more speed than its start allowed, the other a jump at the limit of what the bot can do. Both were given new measurements, and a run now solves each.
- The glitch finder first called any steady engine a "loop". It now needs at least two rules, each of which stops the growth when it is taken away.

## 2026-12-24, 20:40

**In plain words:** you can already walk, bunny-hop, surf, back-hop and rocket-jump in a small sandbox at <https://burnycoder.github.io/movementum-game/>, and turn every rule with sliders. Most tricks are still only text in `research/`; they are being turned into playable rows now.

| Step | State |
|---|---|
| Research imported, reviews written | done |
| Twelve forms with sliders, simulation, rows, sandbox, practice rooms | done, first version |
| Each form proven with a real case (signed speed, car, kart, plane, ball, 2D runner, rope, rail, ladder, water, portal, squeezed launch, void clip) | done |
| Preregistration | written, under review |
| About 500 drafted rows, 107 web finds, 32 own ideas as playable rows | in progress |
| Morph, family view, share links, search bot, rewind | open |
| First run, speedrun courses, puzzles, editor, glitch finder | open |
| Experiments | open; none has been run |
| Paper, poster, final README and audit | open |

**What went wrong so far**
- A slider of the blast form was called `strength`, like the shared slider of every rule. A rocket jump went 1,954 m high. It is now called `damage`, and a test forbids such double names.
- The default walking rules capped *all* speed gained in the air, also speed from other tricks. Every trick had to switch the cap off. It now limits only the air steering itself.
- Failed search directions of "move to a place" were not undone. Void clipping needs exactly that, except for the last direction.
- TASVideos looked like a good public list for experiment 1, but its rules ask AI tools to stay away, so other lists are used.
