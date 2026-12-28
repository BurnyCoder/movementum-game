# Experiment 3: do different causes combine better?

**In plain words:** if two tricks break *different* rules of a game, their gains should add up better than if both break the *same* rule. That was our idea. We sorted the reasons why tricks gain speed into eight kinds, drew four tricks of each kind and let a search program play every pair.

**Result: <!-- val first.pairs.decision -->not supported<!-- /val -->.** Pairs with different causes did not do better. Measured against what each trick does alone, they were <!-- val first.pairs.scales.gains multiply.gap as a factor -->0.898<!-- /val --> times as fast as pairs with the same cause, and anything from <!-- val first.pairs.scales.gains multiply.interval as factors -->0.45 to 1.92<!-- /val --> times fits the data. None of the six planned tests passed.

This does **not** show that the cause makes no difference. The range is so wide that only a large difference could have been found.

This is the run on the version that was frozen before any result. Later we found errors in some tricks and faults in the simulation, and corrected them. The experiment has **not been repeated** with the corrected version yet; see [what that means](#the-repetition-is-postponed).

![Mean score by cause, and the gap on three scales](../../../results/figures/first-pairs.png)

## Words used here

- **Cause:** why a trick gains speed, in one of eight groups, such as *one-way limit* or *skipped loss*.
- **Interaction:** two tricks together give more or less than you would expect from each alone. What you should expect depends on the scale: gains can add, multiply, or add as squares of speeds, so all three are tested ([Loftus 1978](https://doi.org/10.3758/bf03197461)).
- **Score:** 0 means the pair does exactly what that scale expects, above 0 more, below 0 less.
- **Seed:** the start number of the random generator. Another seed gives an independent search.
- **Kappa:** agreement of two labellers beyond chance. 0 is what chance alone gives, 1 is full agreement.
- **Gap:** mean score of pairs with different causes minus mean score of pairs with the same cause.
- **Shuffle test:** the cause names are dealt out anew at random thousands of times. *p* is how often that gives a gap at least as large.

## What was done

1. A bot looked for the best speed of <!-- val labels.tried -->543<!-- /val --> blocks on one long course. <!-- val labels.fast enough -->283<!-- /val --> were at least 1.1 times as fast as walking and stayed below the safety limit of the simulation. <!-- val labels.fast enough, but at the limit -->3<!-- /val --> more were fast enough but reached the limit alone, so they were left out.
2. A second labeller, an AI agent that did not know the hypothesis or the first labels, chose a cause for each of them. It gave the same one for <!-- val labels.same label -->188<!-- /val --> (kappa <!-- val labels.kappa -->0.597<!-- /val -->). Only those could be drawn.
3. Four blocks per cause were drawn at random, by a rule that keeps out near-copies. The bot had to be at least 80% as fast with each as the trick's own scripted key presses; it was at least as fast with all of them.
4. The bot searched every pair of them. Each trick was also run alone at double strength, which stands for a pair of the trick with itself.
5. On each of three scales two tests were made: the shuffle test, and a *t* test on one number per cause.

The hypothesis counts as **supported** only if the gap is above zero and all six tests give *p* < 0.05, and as **not supported** if no test does. Anything between is **inconclusive**. Two tests are needed because pairs that share a trick are not independent. In our simulations before the experiment the shuffle test alone raised a false alarm in up to 22% of cases ([methods review](../../standardized-methods-review.md)).

## Results of the first run

<!-- table first-pairs -->

| Score where 0 means: | gains multiply | gains add | gains add in speed squared |
| --- | --- | --- | --- |
| Mean, different causes | −0.68 | −0.178 | −0.0915 |
| Mean, same cause | −0.572 | −0.0531 | 0.0319 |
| Mean, trick with itself | −0.178 | 0.687 | 0.856 |
| Gap | −0.108 | −0.125 | −0.123 |
| 95% interval of the gap, over causes | −0.798 to 0.65 | −0.76 to 0.348 | −0.731 to 0.338 |
| p, shuffle test | 0.75 | 0.786 | 0.788 |
| p, cause-level test | 0.666 | 0.718 | 0.717 |

<!-- /table -->

Scores are natural logarithms of speed ratios: −0.1 means about 10% slower than expected, 0.1 about 10% faster. The shuffle test and the *t* test ask how often a gap this far *above* zero would come up by chance. They needed *p* < 0.05.

Worked out only after we knew the result: the factor <!-- val first.pairs.scales.gains multiply.gap as a factor -->0.898<!-- /val --> with its range (the planned gap, written in another way), the median of the pairs with the same cause, and in the first two checks below the median, the typical size and the mean without the extreme pair. They describe and do not enter the verdict.

- **The gap is below zero on all three scales.** Our plan says that this must be reported as a result against the hypothesis. It is a weak one, because all intervals contain zero. The gap of the medians is below zero only if gains multiply (<!-- val first.pairs.scales.gains multiply.median gap -->−0.0781<!-- /val -->); on the other two scales it is slightly above.
- **The verdict does not hang on the explosions.** <!-- val first.pairs.at the limit -->10<!-- /val --> pairs touched the safety limit of 1,000,000 m/s with at least one of their ten seeds, <!-- val first.pairs.at the limit, same cause -->1<!-- /val --> of them with the same cause. <!-- val first.pairs.at the limit in the median -->3<!-- /val --> pairs are at the limit in the median. Without the <!-- val first.pairs.at the limit -->10<!-- /val --> pairs the verdict is the same: <!-- val first.pairs.decision without pairs at the limit -->not supported<!-- /val -->.
- **In plain metres per second the answer depends on these few pairs.** The mean gap is <!-- val first.pairs.plain sum score in m/s.mean gap -->3,230<!-- /val --> m/s in favour of different causes, the gap of the medians <!-- val first.pairs.plain sum score in m/s.median gap -->−4.23<!-- /val --> m/s. A mean of speeds is ruled by the largest ones. That is why the plan uses logarithms.
- **Are two tricks with the same cause just "more of the same trick"? Not clearly.** Each trick was also run at double strength, as a pair with itself. On all three scales its mean score is higher than that of pairs with the same cause. But the medians agree with this on only two scales: if gains are expected to add, <!-- val first.pairs.scales.gains add.median, trick with itself -->0.0966<!-- /val --> against <!-- val first.pairs.scales.gains add.median, same cause -->−0.215<!-- /val -->; if they are expected to multiply, <!-- val first.pairs.scales.gains multiply.median, trick with itself -->−0.592<!-- /val --> against <!-- val first.pairs.scales.gains multiply.median, same cause -->−0.523<!-- /val -->.
- **The means of "trick with itself" rest on two explosions.** At double strength *Air dash from a fall* touched the safety limit with <!-- val first.pairs.at the limit at double strength.seeds.airdash-dustforce -->9<!-- /val --> of its ten seeds, *Long jump attack* with <!-- val first.pairs.at the limit at double strength.seeds.long-jump-attack -->10<!-- /val --> and *Nose-drag spiral* with <!-- val first.pairs.at the limit at double strength.seeds.nose-drag -->1<!-- /val -->. Without these three the means are <!-- val first.pairs.scales.gains multiply.mean, trick with itself, without those at the limit -->−0.921<!-- /val --> (gains multiply), <!-- val first.pairs.scales.gains add.mean, trick with itself, without those at the limit -->0.0246<!-- /val --> (gains add) and <!-- val first.pairs.scales.gains add in speed squared.mean, trick with itself, without those at the limit -->0.206<!-- /val --> (squares). So the mean, too, is higher than that of pairs with the same cause on only two of the three scales.
- **The planned curve over the strength.** The median speed of the 32 tricks was <!-- val first.pairs.strength curve.half -->1.64<!-- /val --> times that without a trick at strength 0.5, <!-- val first.pairs.strength curve.usual -->2.47<!-- /val --> times at strength 1 and <!-- val first.pairs.strength curve.double -->5.22<!-- /val --> times at strength 2. Not every curve rises: <!-- val first.pairs.strength curve.faster at half -->1<!-- /val --> trick was faster at half strength, and <!-- val first.pairs.strength curve.slower at double -->4<!-- /val --> were slower at double strength than at strength 1.

### Checks

<!-- table first-pairs-checks -->

| Score where 0 means: | gains multiply | gains add | gains add in speed squared |
| --- | --- | --- | --- |
| Pairs with a trick at strength 0, mean | −0.0253 | −0.0253 | −0.0253 |
| Is that within −0.05 to 0.05? | yes | yes | yes |
| Gap with random key presses instead of the bot | −0.0822 | −0.0857 | −0.086 |
| 95% interval of the gap, over blocks | −0.938 to 0.55 | −0.844 to 0.333 | −0.87 to 0.334 |
| Gap of the medians | −0.0781 | 0.0314 | 0.0327 |
| Gap by form instead of cause | 0.1 | 0.112 | 0.111 |
| Median, trick with itself | −0.592 | 0.0966 | 0.178 |
| Median, same cause † | −0.523 | −0.215 | −0.136 |
| Gap without pairs at the limit | −0.0276 | −0.0481 | −0.0479 |
| p, shuffle test, without them * | 0.618 | 0.7 | 0.696 |
| p, cause-level test, without them * | 0.554 | 0.605 | 0.604 |

<!-- /table -->

Rows with * were added after the run had ended and before anybody looked at its result ([why](../../preregistration.md#additions-to-the-analysis-of-experiment-3)). The row with † was added after we knew it.

- **A switched-off trick should change nothing, and that is only roughly true.** With one trick at strength 0 the mean score is within the range that we had set. But it owes this to one extreme pair (score <!-- val first.pairs.controls.neutral blocks.gains add.largest -->1.49<!-- /val -->). Without that pair the mean would be <!-- val first.pairs.together.score with one trick switched off.mean without its most extreme pair -->−0.0743<!-- /val --> and outside the range; the median is <!-- val first.pairs.together.score with one trick switched off.median -->−0.0705<!-- /val -->. So the search puts pairs at a small disadvantage. A likely reason: half of the ten searches for a pair start from the best run of the *other* trick, which here does nothing. Pairs with the same and with different causes are searched in the same way, so we see no reason why this should favour one of the two groups, but we did not test it.
- **The searches are noisy.** A single score is typically off by about <!-- val first.pairs.together.score with one trick switched off.typical size -->0.0969<!-- /val --> (from the same control). Some tricks are far less steady: *<!-- val first.pairs.least steady trick.name -->Flyby sling<!-- /val -->* alone reached between <!-- val first.pairs.least steady trick.slowest seed -->1,989<!-- /val --> and <!-- val first.pairs.least steady trick.fastest seed -->68,111<!-- /val --> m/s, depending on the seed. It is in the extreme pair of the control and in <!-- val first.pairs.least steady trick.extreme pairs with it -->8<!-- /val --> of the <!-- val first.pairs.least steady trick.extreme pairs -->16<!-- /val --> pairs listed further below. Do not read much into single pairs.
- **The score of a pair is no fixed property of it.** We repeated 40 pairs under other settings. The order of the pairs stayed similar with more or fewer attempts and at other tick rates, but not at half strength or one and a half times the strength:

<!-- table first-pairs-sensitivity -->

| Setting | Rank correlation with the usual scores | Gap of these 40 pairs |
| --- | --- | --- |
| usual |  | 0.027 |
| rate-60 | 0.64 | 0.02 |
| rate-240 | 0.72 | −0.57 |
| strength-0.5 | 0.1 | −0.76 |
| strength-1.5 | 0.34 | −0.67 |
| budget-0.25 | 0.73 | −0.99 |
| budget-4 | 0.81 | −0.27 |

<!-- /table -->

*Rank correlation* is 1 if the order of the pairs is the same and 0 if it has nothing to do with it. Scores and gaps here are those for "gains multiply". Only <!-- val first.pairs.sensitivity.usual.same-cause pairs -->4<!-- /val --> of the 40 pairs share a cause, so their gaps say little. All seven settings, also *usual*, ran with 4 seeds instead of 10. *rate* is the number of steps per second (usually 120), *strength* that of both tricks (usually 1), and *budget* the number of attempts as a multiple of the usual 1,500. At strength 1.5 <!-- val first.pairs.sensitivity.strength-1.5.pairs at the limit -->7<!-- /val --> of the 40 pairs touched the safety limit, in the usual setting <!-- val first.pairs.sensitivity.usual.pairs at the limit -->0<!-- /val -->.

## Does a second trick help at all?

We asked this only after we knew the result, so it is a description and no test. We compared each pair with the *better* one of its two tricks alone.

![Speed of both tricks divided by the speed of the better one alone](../../../results/figures/first-pairs-together.png)

<!-- table first-pairs-together -->

| Pairs | At least a quarter faster than the better trick alone | At least a fifth slower | Median: speed of both divided by the better one |
| --- | --- | --- | --- |
| Different causes | 53 of 448 (12%) | 86 of 448 (19%) | 0.97 |
| Same cause | 9 of 48 (19%) | 9 of 48 (19%) | 0.987 |
| One trick switched off (control) | 1 of 32 (3%) | 4 of 32 (12%) | 0.932 |

<!-- /table -->

- **Mostly it does not.** The typical pair is about as fast as its better trick alone. <!-- val first.pairs.together.all pairs.a quarter faster.k -->62<!-- /val --> of <!-- val first.pairs.together.all pairs.a quarter faster.n -->496<!-- /val --> pairs are at least a quarter faster, <!-- val first.pairs.together.all pairs.a fifth slower.k -->95<!-- /val --> are at least a fifth slower. Only <!-- val first.pairs.together.more than the gains multiplied.k -->32<!-- /val --> pairs gain more than if the two gains multiplied. The small disadvantage from the search, described above, is part of this.
- **A few pairs explode.** None of the 32 tricks reaches the safety limit alone; tricks that do were not allowed in the draw. Yet <!-- val first.pairs.at the limit -->10<!-- /val --> pairs do, and *<!-- val first.pairs.at the limit, most frequent trick.name -->Nose-drag spiral<!-- /val -->*, an idea of ours, is in <!-- val first.pairs.at the limit, most frequent trick.pairs -->9<!-- /val --> of them. We did not check whether these speeds come from the rules or from the coarse time steps. The glitch finder in the game does check that.
- **Our guess at the reason, not tested:** many tricks need a way of playing of their own. One wants you to look backwards, the other forwards; one wants you on the ground, the other in the air. If so, what matters for a mix is whether both can be played at once, and not whether they break the same rule.

The pairs with the highest and lowest scores ("gains multiply"). *First* and *second* are the speeds of each trick alone, *both* that of the pair, in m/s:

<!-- table first-pairs-extremes -->

| First trick | Second trick | Causes | First | Second | Both | Score |
| --- | --- | --- | --- | --- | --- | --- |
| Nose-drag spiral | Icarian Flight | different | 18.6 | 122 | 1,000,000 | 8.7 |
| Nose-drag spiral | Mega jump | different | 18.6 | 397 | 1,000,000 | 7.6 |
| Coil landing | Glide along the view (Lerk) | different | 48.5 | 30.2 | 195,129 | 7.5 |
| Crab hop | Nose-drag spiral | same | 202 | 18.6 | 204,042 | 6.7 |
| Coil landing | Slam storage | different | 48.5 | 51.8 | 97,840 | 6.3 |
| Air jump (Momentum parkour) | Crab hop | different | 156 | 202 | 945,172 | 6.1 |
| Flyby sling | Nose-drag spiral | different | 4,512 | 18.6 | 1,000,000 | 5.1 |
| Crab hop | Slam storage | different | 202 | 51.8 | 22,464 | 3.4 |
| Flyby sling | Air jump (Momentum parkour) | different | 4,512 | 156 | 1,055 | −3.8 |
| Backwards circle jump | Full buffer | different | 61.2 | 1,208 | 72.1 | −4.3 |
| Flyby sling | Glide along the view (Lerk) | different | 4,512 | 30.2 | 120 | −4.4 |
| Flyby sling | Backwards circle jump | different | 4,512 | 61.2 | 89.6 | −5.4 |
| Flyby sling | Coil landing | different | 4,512 | 48.5 | 63.2 | −5.5 |
| Flyby sling | Tailwind turn | different | 4,512 | 68.9 | 88.3 | −5.5 |
| Flyby sling | Full buffer | different | 4,512 | 1,208 | 1,337 | −5.7 |
| Flyby sling | Mega jump | different | 4,512 | 397 | 437 | −5.7 |

<!-- /table -->

The 32 tricks, with the speed that the bot reached with each of them alone (without any trick: <!-- val first.pairs.single.empty -->14.2<!-- /val --> m/s; "New" marks our own ideas):

<!-- table first-pairs-blocks -->

| Cause | Trick | Game | Alone, m/s |
| --- | --- | --- | --- |
| one-way limit | Shield-charge air strafe (Tide Turner) | Team Fortress 2 | 63.2 |
| one-way limit | Strafe dash | Deadlock | 33.2 |
| one-way limit | Dodge that keeps side speed | Unreal Tournament (1999) | 31.9 |
| one-way limit | Diagonal parachute flight | Team Fortress 2 | 74 |
| missing limit | Hoverslide | Super Mario Sunshine | 44.8 |
| missing limit | Speed slide | TrackMania Nations / United Forever | 15.5 |
| missing limit | Iron Boots backhop | The Legend of Zelda: Twilight Princess | 17.7 |
| missing limit | Icarian Flight | Morrowind | 122 |
| skipped loss | Glider pumping | The Legend of Zelda: Breath of the Wild | 31.5 |
| skipped loss | Bunny hop (Quake III) | Quake III Arena | 23.2 |
| skipped loss | Coil landing | New | 48.5 |
| skipped loss | Ducktap | Half-Life | 14.3 |
| misdirected correction | Backwards circle jump | Half-Life 2 (2007) | 61.2 |
| misdirected correction | Crab hop | New | 202 |
| misdirected correction | Nose-drag spiral | New | 18.6 |
| misdirected correction | Ceiling boost | Dustforce | 32.8 |
| repeated bonus | Hoverboard climb | Jak II | 41.6 |
| repeated bonus | Full buffer | New | 1,208 |
| repeated bonus | Air jump (Momentum parkour) | Momentum Mod | 156 |
| repeated bonus | Warp by list | Second Life | 80.8 |
| height into speed | Air dash from a fall | Dustforce | 19.1 |
| height into speed | Rolling downhill | Sonic the Hedgehog 2 | 16.6 |
| height into speed | Glide along the view (Lerk) | Natural Selection | 30.2 |
| height into speed | Rail grind | General | 25.9 |
| uncapped push | Flyby sling | New | 4,512 |
| uncapped push | Liberty Launcher jump | Team Fortress 2 | 37.1 |
| uncapped push | Caber jump | Team Fortress 2 | 16.1 |
| uncapped push | Late conc throw | Fortress Forever | 29.2 |
| stale or coarse number | Tailwind turn | New | 68.9 |
| stale or coarse number | Slam storage | ULTRAKILL | 51.8 |
| stale or coarse number | Mega jump | Grand Theft Auto III | 397 |
| stale or coarse number | Long jump attack | The Legend of Zelda: Twilight Princess | 21.6 |

<!-- /table -->

## The repetition is postponed

After this run we found errors in [the rules of many tricks](../../reviews/2026-12-25-source-check.md) and in [the simulation](../../reviews/2026-12-25-audit-of-the-game.md), and corrected them in the game. Our [plan](../../preregistration.md) asks for a repetition in this case. The project owner postponed it before anybody had looked at this result, so the numbers above belong to the version *with* these faults.

- Of the 32 tricks, <!-- val first.pairs.afterwards.tricks corrected later -->13<!-- /val --> had their rules corrected later. <!-- val first.pairs.afterwards.pairs without a corrected trick -->171<!-- /val --> of the <!-- val first.pairs.together.all pairs.a quarter faster.n -->496<!-- /val --> pairs contain none of them.
- Many of the faults in the simulation matter only at strengths other than 1. So the rows "trick with itself", "strength-0.5" and "strength-1.5" are less certain than the rest.

## Limits

- **Few pairs share a cause:** <!-- val first.pairs.same-cause pairs -->48<!-- /val --> against <!-- val first.pairs.different-cause pairs -->448<!-- /val -->. A few extreme ones move the mean a lot. This is the main reason why the interval is so wide.
- **We made the eight causes ourselves.** Two AI labellers agreed on two thirds of the tricks. Another way to group them might give another answer.
- **A label may miss the real reason.** [Experiment 2](../2-cause/experiment.md) could test <!-- val first.pairs.in experiment 2.tested -->8<!-- /val --> of these 32 tricks, and its prediction held for <!-- val first.pairs.in experiment 2.held -->3<!-- /val -->. For <!-- val first.pairs.in experiment 2.another setting mattered too -->3<!-- /val --> others the named cause was needed, but another setting mattered too. *Liberty Launcher jump* kept <!-- val first.pairs.in experiment 2.left without the named cause.liberty-launcher-tf2 -->53.8<!-- /val -->% of its gain without its named cause, and *Backwards circle jump* <!-- val first.pairs.in experiment 2.left without the named cause.backwards-circle-jump -->97.7<!-- /val -->%. Labels that miss the real reason would hide a difference between the two kinds of pairs.
- **Two tricks turned out to be hardly faster than walking.** They passed the first check with three seeds. In the main run *Ducktap* was no faster than walking and *Speed slide* only <!-- val first.pairs.hardly faster than walking.factor.tm-speedslide -->1.09<!-- /val --> times as fast as walking. They are in <!-- val first.pairs.hardly faster than walking.pairs -->61<!-- /val --> of the pairs.
- **The bot is no skilled player.** With four times as many attempts most pairs became faster, but so did most single tricks. If gains add, the mean score of the 40 pairs rose from <!-- val first.pairs.sensitivity.budget-4.gains add.usual mean score -->−0.0694<!-- /val --> to <!-- val first.pairs.sensitivity.budget-4.gains add.mean score -->0.0847<!-- /val -->, but only because of the <!-- val first.pairs.sensitivity.budget-4.most changed alone.pairs -->4<!-- /val --> pairs with *Flyby sling*, whose speed alone came out much lower that time (<!-- val first.pairs.sensitivity.budget-4.most changed alone.speed -->2,772<!-- /val --> instead of <!-- val first.pairs.sensitivity.budget-4.most changed alone.usual speed -->24,034<!-- /val --> m/s). Without them it went from <!-- val first.pairs.sensitivity.budget-4.most changed alone.gains add.usual mean score of the others -->−0.0103<!-- /val --> to <!-- val first.pairs.sensitivity.budget-4.most changed alone.gains add.mean score of the others -->−0.0541<!-- /val -->. So a better player might reach higher speeds, but we cannot say whether two tricks would then combine better.
- **One course, one body, five seconds.** Mixes that need other places are not covered.

## Agreement of the labels

<!-- table labels -->

| Cause by the author | Same label by the blind labeller |
| --- | --- |
| `height into speed` | 12 of 14 (86%, 95% interval 57 to 98%) |
| `misdirected correction` | 12 of 19 (63%, 95% interval 38 to 84%) |
| `missing limit` | 10 of 32 (31%, 95% interval 16 to 50%) |
| `one-way limit` | 20 of 27 (74%, 95% interval 54 to 89%) |
| `repeated bonus` | 30 of 52 (58%, 95% interval 43 to 71%) |
| `skipped loss` | 33 of 52 (63%, 95% interval 49 to 76%) |
| `stale or coarse number` | 15 of 23 (65%, 95% interval 43 to 84%) |
| `uncapped push` | 56 of 64 (88%, 95% interval 77 to 94%) |

<!-- /table -->

The labeller found <!-- val labels.doubtful -->123<!-- /val --> of the <!-- val labels.fast enough -->283<!-- /val --> choices doubtful. Hardest to tell apart were *uncapped push* and *repeated bonus*: a recoil that adds a fixed speed each time fits both.

## Repeat it

See [Repeat the experiments](../../../docs/repeat-experiments.md): `npm run experiment -- eligible`, then `npm run experiment -- pairs`.
