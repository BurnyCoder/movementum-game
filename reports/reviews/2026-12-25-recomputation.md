# The results computed again by others

**In plain words:** three AI agents that had not worked on the analysis were given the raw data and the [preregistration](../preregistration.md). Each wrote its own program from the plan before opening ours, and compared the results. Then they checked whether our texts say what the data show.

**Outcome:** all three verdicts that existed then hold (experiments 1, 2 and 4). One set of numbers in our texts was wrong, and several sentences claimed more than the data show. All of that is corrected. The agents' full reports with every number are in [recomputed.json](../../results/validation/recomputed.json).

The agents run on the same kind of model as the author of the project, so they can share blind spots. No person has checked their work.

## What came out the same

| Part | How it was checked | Result |
|---|---|---|
| Experiment 1 | the draw, all counts, intervals and kappas from the raters' files | the same: 6 of 30 fit, 24 were needed |
| Experiment 2 | every remaining gain and every verdict from the raw runs; all 1,630 runs of the scripted hands played again | the same: 33 of 87, 80% were needed. With other limits for the noise between seeds the share stays between 36 and 38% |
| Experiment 4 | the draw, scores from the stored cells, intervals with other random numbers; 1,014 stored solutions played again | the same: the map search is ahead of both others in 20 of 20 seeds |
| Comparison with other programs | run again in separate copies | first try and frozen version the same; the present version was not (see below) |
| Program for experiment 3 | on ten sets of invented data, because the real result was not to be opened yet | all planned numbers and all ten verdicts the same. Without a real gap the whole rule says "supported" in 0 to 5.3% of 1,000 invented experiments |

## What was wrong, and what we did

### Experiments 1 and 2

| Finding | Repair |
|---|---|
| The plan demands a sentence if random sliders leave the gain as often as the rivals do. They do, and the sentence was missing | Added to the report, the paper and the README, with the counts |
| The counts of strong, weak and needed rivals came from a review that was changed after the run | The analysis now reads the verdicts that are stored with the run |
| 22 of the 32 tricks that failed because of their cause could have been seen to fail with the scripted hands alone. We had written that every control removes the effect in its own demonstration | Named as a deviation in the preregistration and explained in the report |
| "The bot was as fast as before while it flew forwards" (back hop): only the best of five searches was as fast, and it flew backwards | Reworded |
| "Two errors in one rule" (back hop) was our reading, without a test | Now marked as a reading. The reviewer's own small runs support it: with only the sign repaired the bot reaches 64.7 and 70.9 m/s (2 searches), with both repaired 11.8 to 12.3 m/s (5 searches), which is slower than without the trick. These runs were not planned |
| "The bot often brought it back" was too strong | Replaced by the counts: ten tricks, nearly all of the gain in three |
| Three controls change two sliders, not one | Named in the report and the preregistration |
| The simplest rule alone fits half of the glitches that fit at all; we showed this and did not say what it means | One sentence added |
| 60 games in the frame, although we knew that one is counted twice | 59 |

### Experiment 4 and the comparison with other programs

| Finding | Repair |
|---|---|
| "It does not find faster single runs" is wrong against random search and right only against hill climbing | Corrected; the table now also shows the differences in filled cells and in the best speed |
| We presented it as a finding that the first 2,000 runs look the same. They are random in all three methods by design | Corrected in all texts |
| Sentences about mixing tricks and about players: neither was tested | Removed or marked |
| 23 of 29 agreements belong to the frozen version. With the present rules one of them is gone: both programs had been wrong in the same place | The comparison was run again. The reports give all three counts and tell the story of the shared error |
| The mismatches of the first try were not listed, although the plan demands it | They are a column of the table now |
| How the 30 tricks were drawn was not said | Added. The reviewer counted 261 tricks to draw from. Two programs of ours, written apart, give 252 with the filter in the code. The 30 drawn ones are the first 30 in both cases |
| The separate programs of the first try are not stored | Cannot be repaired; named as a limit |

When we ran the comparison again, two more tricks differed. In both cases the later check against the source had changed the *situation* of the test (other keys, another slope), and the separate version was written for the old one. We do not count these two as agreeing or as failing. They are "not comparable" now.

### The program for experiment 3

| Finding | Repair |
|---|---|
| The figure would have been saved under a wrong name | Repaired. The bug came in after the freeze |
| One pair with the same cause at the safety limit could overturn the verdict, and there were no tests without such pairs | The six tests are also done without them, as an addition. The planned verdict stays |
| "Counted at the limit" can be read in two ways | One reading is fixed in the preregistration, both counts are reported |
| Controls, medians and some sensitivity numbers were computed but shown nowhere | A table for them |
| Missing runs among the controls would not have been noticed | The program stops now |

These points were settled and [written down](../preregistration.md) before anybody opened the result of experiment 3.

## What was not checked

- Whether the raters of experiment 1 judged each other's rows rightly.
- Whether the verdicts "strong", "weak" and "needed" on the rivals make sense.
- The searches themselves, except for seven that were run again.
- Whether each row follows its game. That was the [source check](2026-12-25-source-check.md).
- The result of experiment 3, which was still closed.
