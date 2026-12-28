# Experiment 2: is the named cause the real cause?

**In plain words:** for each trick we had named the one setting that we believed causes the speed. We switched only that setting to an ordinary value, let a bot search again for a fast way to play, and looked at how much of the extra speed was left.

**Result: not supported.** The prediction held for <!-- val first.cause.passed.text -->33 of 87 (38%, 95% interval 28 to 49%)<!-- /val --> of the tested tricks. At least 80% were needed. The named settings do matter much more than a random one, but they are often not the whole explanation.

This is the run on the version that was frozen before any result. Later we found errors in some tricks and faults in the simulation, and corrected them. The experiment has **not been repeated** with the corrected version yet; see [what that means](#the-repetition-is-postponed).

![What was left of each trick after one change, and the share of predictions that held](../../../results/figures/first-cause.png)

## Words used here

- **Block:** a trick as rows of data. **Control:** the same block with the named setting at its ordinary value. For <!-- val first.cause.control changes two sliders -->3<!-- /val --> of the <!-- val first.cause.passed.n -->87<!-- /val --> tested blocks that takes two sliders of one rule.
- **Cause:** the slider that the author named as the reason for the speed. **Rival:** another explanation, also written as one changed slider.
- **Bot:** a search program that plays. It tries inputs, keeps the best run and changes it at random.
- **Remaining gain:** what is left of the extra speed after a change, in percent. 100% means the change did nothing, 0% that the gain is gone.
- **Ablation:** taking one part away to see what it did ([Zeller and Hildebrandt 2002](https://doi.org/10.1109/32.988498) use the idea to find bugs).

## What was done

1. For every trick rebuilt from published source code, the author had named the cause and two rivals, without running the rivals.
2. Agents that wrote no rows judged <!-- val first.cause.rivals.judged -->498<!-- /val --> rivals of <!-- val first.cause.rivals.blocks -->249<!-- /val --> blocks, again without running anything: <!-- val first.cause.rivals.strong -->129<!-- /val --> strong, <!-- val first.cause.rivals.weak -->356<!-- /val --> weak, <!-- val first.cause.rivals.needed -->13<!-- /val --> *needed* (the trick cannot happen without it). They added <!-- val first.cause.rivals.added -->158<!-- /val --> stronger ones. Blocks without any strong rival were not tested. These are the verdicts of the review before the first run.
3. Each block was measured without the trick, with it, with the cause fixed, with each rival fixed, with all rivals fixed (unless that takes everything away), and with one random other slider set to neutral (<!-- val first.cause.tested without a random slider -->9<!-- /val --> tested blocks have none that is free).
4. In every condition both the scripted demonstration and the bot played (1,000 runs, 5 seeds). The better result counts.

A block **passes** if less than 10% of the gain is left with the cause fixed and at least 50% with every rival fixed. The hypothesis fails if more than 20% of the tested blocks fail. All limits were set in the [preregistration](../../preregistration.md) before the run.

Why the bot searches again after every change: old inputs may no longer fit a changed rule. Without a new search, a gain could look gone although another way of playing brings it back.

## Results of the first run

<!-- table first-cause -->

| Blocks | Prediction held |
| --- | --- |
| All tested blocks | 33 of 87 (38%, 95% interval 28 to 49%) |
| The fix changes how the push works | 15 of 52 (29%, 95% interval 17 to 43%) |
| The fix takes the whole push away | 18 of 35 (51%, 95% interval 34 to 69%) |
| One strong rival | 23 of 61 (38%, 95% interval 26 to 51%) |
| Two or more strong rivals | 10 of 26 (38%, 95% interval 20 to 59%) |
| With the blocks whose seeds differ too much | 53 of 156 (34%, 95% interval 27 to 42%) |
| Without blocks that reach the safety limit | 31 of 85 (36%, 95% interval 26 to 48%) |
| Rivals that the trick needs anyway count too | 31 of 87 (36%, 95% interval 26 to 47%) |

<!-- /table -->

<!-- table first-cause-conditions -->

| What was fixed | Gain gone (under 10% left) |
| --- | --- |
| The predicted cause | 55 of 87 (63%, 95% interval 52 to 73%) |
| All rivals together | 8 of 66 (12%, 95% interval 5 to 22%) |
| A random slider of the block | 12 of 78 (15%, 95% interval 8 to 25%) |

<!-- /table -->

- **The named cause matters.** Fixing it takes the gain away far more often than fixing a random slider.
- **The rivals were no harder a test than random sliders.** Our plan demands this sentence if it is so, and it is:

  <!-- table first-cause-rivals -->

| What was fixed | Took at least half of the gain |
| --- | --- |
| A random slider of the block | 13 of 78 (17%, 95% interval 9 to 27%) |
| Any single rival | 41 of 236 (17%, 95% interval 13 to 23%) |
| Rivals named by the author | 13 of 169 (8%, 95% interval 4 to 13%) |
| Rivals added by the reviewers | 28 of 67 (42%, 95% interval 30 to 54%) |

<!-- /table -->

  So a trick that passed tells us less than it seems: its rivals were mostly weak. The verdict does not change, because weak rivals can only help a trick to pass. The rivals that the reviewers added were the better ones; without them the test would have been easier still. (The split by author was made afterwards.)
- **The named cause is often not enough.** In <!-- val first.cause.failed.cause does not matter enough -->32<!-- /val --> tricks more than a tenth of the gain stayed. In <!-- val first.cause.cause is not enough even for the scripted hands -->22<!-- /val --> of them this already shows without the bot. We had written that every control removes the effect in its own demonstration. That was too strong: a control had to bring the result into a range that its author had set, and some of these ranges leave a good part of the gain. The usual reason is simple. The gain is measured against playing without the block, and the named setting is only an extra on top of its basic push. A second sticky bomb adds speed, but the first one already pushes you. In <!-- val first.cause.failed.rival partly needed -->12<!-- /val --> more a rival took over half of the gain, and in <!-- val first.cause.failed.rival needed -->10<!-- /val --> nearly all of it.
- **The strictest part did worst.** Where the fix only changes *how* a push works, the prediction held in <!-- val first.cause.the fix changes how the push works.text -->15 of 52 (29%, 95% interval 17 to 43%)<!-- /val -->. We had announced this group as the real test, because setting a push to zero proves little. The two intervals overlap, and no test of the difference was planned.
- **The bot found ways around some causes** (looked at afterwards). In <!-- val first.cause.the bot brought the gain back -->10<!-- /val --> tricks the scripted player lost over nine tenths of the gain, but the bot found other keys that kept more than that. In <!-- val first.cause.the bot brought nearly all of it back -->3<!-- /val --> of them it got nearly all of it back.

**An example: the back hop of Half-Life 2.** The game slows you down when you jump too fast, but it pushes against your view, not against your travel. We had named this direction as the cause. With the direction repaired, the best of the bot's five searches was as fast as before. In all five it held the key for walking backwards while it gained speed. While this key is held, the game flips the sign of its correction, and players use the same flip in the game for [accelerated forward hopping](https://wiki.sourceruns.org/en/Source/Accelerated_Hop). We read this as two errors in one rule, a wrong direction and a wrong sign. The experiment repaired only the direction. A reviewer later tried the rest on a small scale: with only the sign repaired the bot stays fast, with both repaired it is slower than without the trick ([review](../../reviews/2026-12-25-recomputation.md)).

### Tricks for which the prediction failed

<!-- table first-cause-failed -->

| Block | Cause | Why it failed | Left with the cause fixed | Least left with a rival fixed |
| --- | --- | --- | --- | --- |
| grenade-held-half-life | uncapped push | rival partly needed | 5% | 50% |
| contact-grenade-half-life | uncapped push | rival partly needed | 0% | 35% |
| gauss-jump-half-life | uncapped push | rival partly needed | 0% | 34% |
| object-boost-half-life | repeated bonus | rival needed | 0% | 0% |
| updraft-half-life | misdirected correction | rival needed | 0% | 0% |
| double-conc-fortress-forever | repeated bonus | cause does not matter enough | 22% | 26% |
| trimp-fortress-forever | height into speed | rival needed | 0% | 0% |
| icarian-flight-morrowind | missing limit | rival partly needed | 2% | 48% |
| scramble-momentum | skipped loss | cause does not matter enough | 43% | 97% |
| wall-climb-mirrors-edge | skipped loss | rival partly needed | 0% | 41% |
| wall-climb-celeste | missing limit | cause does not matter enough | 64% | 100% |
| wall-jump-chain-tremulous | repeated bonus | cause does not matter enough | 59% | 27% |
| jet-side-push-natural-selection | stale or coarse number | cause does not matter enough | 29% | 62% |
| rocket-jump-quake | uncapped push | rival partly needed | 0% | 29% |
| rocket-jump-quakeworld-tf | uncapped push | rival partly needed | 0% | 33% |
| shell-ride-mario-64 | one-way limit | cause does not matter enough | 66% | 55% |
| wall-jump-warsow | skipped loss | rival needed | -0% | -0% |
| throw-recoil-celeste | missing limit | cause does not matter enough | 53% | 19% |
| neutral-jump-celeste | skipped loss | cause does not matter enough | 20% | 49% |
| hammer-fly-teeworlds | repeated bonus | cause does not matter enough | 27% | 77% |
| hyper-speed-walking | one-way limit | cause does not matter enough | 26% | 23% |
| dive-slide-boost-sunshine | repeated bonus | cause does not matter enough | 57% | 98% |
| slide-flip-mario-64 | misdirected correction | rival needed | 0% | 0% |
| superslide | skipped loss | cause does not matter enough | 33% | 33% |
| hess | skipped loss | cause does not matter enough | 33% | 33% |
| megaflip | missing limit | cause does not matter enough | 33% | 0% |
| long-jump-attack | stale or coarse number | rival needed | -5% | -5% |
| hover-climb | repeated bonus | rival partly needed | 2% | 30% |
| back-hop-half-life-2 | misdirected correction | cause does not matter enough | 105% | 60% |
| backwards-circle-jump | misdirected correction | cause does not matter enough | 98% | 68% |
| plasma-climb-quake-3 | uncapped push | rival partly needed | 0% | 17% |
| c-tap-tf2 | uncapped push | cause does not matter enough | 103% | 55% |
| puddle-jump-tf2 | skipped loss | cause does not matter enough | 67% | 60% |
| wall-climb-rocket-tf2 | repeated bonus | cause does not matter enough | 39% | 26% |
| sync-double-tf2 | repeated bonus | cause does not matter enough | 53% | 64% |
| sync-triple-tf2 | repeated bonus | cause does not matter enough | 49% | 73% |
| liberty-launcher-tf2 | uncapped push | cause does not matter enough | 54% | 72% |
| multi-sticky-tf2 | repeated bonus | cause does not matter enough | 33% | 80% |
| sticky-wall-climb-tf2 | repeated bonus | cause does not matter enough | 55% | 40% |
| sticky-jumper-tf2 | repeated bonus | cause does not matter enough | 58% | 93% |
| winger-tf2 | uncapped push | cause does not matter enough | 71% | 74% |
| force-a-nature-tf2 | skipped loss | cause does not matter enough | 36% | 95% |
| reflected-rocket-tf2 | skipped loss | cause does not matter enough | 70% | 65% |
| shield-trimp-tf2 | missing limit | cause does not matter enough | 11% | 98% |
| tm-uberbug | uncapped push | rival needed | 0% | 0% |
| tm-nosebug | one-way limit | rival needed | 0% | 0% |
| tm-turbo | repeated bonus | rival partly needed | 0% | 17% |
| tm-turbo-red | repeated bonus | rival partly needed | 0% | 39% |
| tm-turbo-roulette | repeated bonus | cause does not matter enough | 52% | 17% |
| tm-wall-climb | one-way limit | cause does not matter enough | 22% | 29% |
| bugrigs-reverse | one-way limit | rival needed | 0% | 0% |
| mkds-snaking | repeated bonus | rival partly needed | 0% | 47% |
| mkds-grass-proof | skipped loss | rival needed | 0% | 0% |
| rl-boost | missing limit | cause does not matter enough | 98% | 55% |

<!-- /table -->

### Tricks that were not tested

<!-- table first-cause-dropped -->

| Why a block was not tested | Blocks |
| --- | --- |
| seeds differ too much | 69 |
| the walking rules already contain the trick | 34 |
| no strong rival | 28 |
| gain too small | 25 |
| reads neither a speed nor a length | 11 |
| gain under 10% | 6 |
| fewer than two rivals | 5 |

<!-- /table -->

Tricks that the walking rules already contain are spread unevenly over the causes. So the tested tricks say less about one-way limits, the cause of air strafing, than about the others:

<!-- table first-cause-walking -->

| Named cause | Tricks that the walking rules already contain |
| --- | --- |
| one-way limit | 17 |
| skipped loss | 8 |
| missing limit | 3 |
| height into speed | 3 |
| stale or coarse number | 2 |
| repeated bonus | 1 |

<!-- /table -->

The largest group was left out because the bot's results differed too much from seed to seed. With them the prediction holds for <!-- val first.cause.with the blocks whose seeds differ too much.text -->53 of 156 (34%, 95% interval 27 to 42%)<!-- /val -->.

## The repetition is postponed

Our [plan](../../preregistration.md) says that an experiment is repeated if a fault is found in what it tested. Faults were found: in the rules of many tricks, when we [compared them with their sources](../../reviews/2026-12-25-source-check.md), and in the [simulation](../../reviews/2026-12-25-audit-of-the-game.md). They are corrected in the game. The project owner postponed the repetition, so the numbers above belong to the version *with* these faults.

How many of the tested tricks does that concern? This was counted after the result was known, so it is exploratory:

| Tricks tested here | Prediction held |
| --- | --- |
| rules, control or a rival corrected later | <!-- val first.cause.afterwards.corrected later.text -->21 of 56 (38%, 95% interval 25 to 51%)<!-- /val --> |
| only the walking rules under them corrected later | <!-- val first.cause.afterwards.only the walking rules corrected later.text -->7 of 21 (33%, 95% interval 15 to 57%)<!-- /val --> |
| nothing corrected | <!-- val first.cause.afterwards.never corrected.text -->5 of 10 (50%, 95% interval 19 to 81%)<!-- /val --> |

Few tricks are untouched, so this cannot tell how the corrected version would do. Most corrections are small, but we do not know which of them would change a verdict. Faults of the simulation are not counted here; they can touch any trick.

## Limits

- The causes are shown in our simulation. Whether the original game works the same way depends on how well the rows follow its source.
- For tricks with a single strong rival the test is easier to pass. They are reported apart in the table above.
- The bot tries 1,000 runs. Where it finds nothing, a person might.

## Repeat it

See [Repeat the experiments](../../../docs/repeat-experiments.md): `npm run experiment -- cause`.
