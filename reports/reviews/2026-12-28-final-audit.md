# Final audit

2026-12-28. Reviewers: AI agents that had not worked on what they looked at. One wrote a program of its own to recompute experiment 3. Four others read the reports, the README and the documents, the paper, and the methods with all charts. For those four, a second agent then tried to disprove every finding. The numbers on this page describe the audit and were written by hand.

## Result

**No verdict and no planned number changed.** But one conclusion of ours was wrong, one promised statement was missing, one chart was broken, and many sentences said a little too much.

| Topic | Findings | Real | Refuted |
| --- | --- | --- | --- |
| Experiment 3, recomputed | 4 | 4, checked by us and not by a second agent | |
| Reports | 18 | 17 | 1 |
| README and documents | 9 | 8 | 1 |
| Paper | 21 | 21 | 0 |
| Methods, charts, results page | 8 | 7 | 1 |

**One part was not reviewed.** The way the game treats links and files that somebody made to do harm has not been checked by a fresh reviewer. The provider's safety filter had stopped the agent for that in the [earlier audit](2026-12-25-audit-of-the-game.md), and we did not try to get around it.

## Experiment 3, computed a second time

The reviewer read the plan and wrote the program before looking at ours.

- 231 planned numbers and the scores of all 496 pairs agree to the last digits. *p* values and intervals differ only as much as other random numbers make them differ.
- The verdict is *not supported* with and without the pairs at the safety limit.
- The draw of the 32 tricks follows from the public random number, and the raw files are the same as during the run.
- With artificial gaps added to the real scores, all six tests pass together in about 1% of the cases if there is no gap, in about half of the cases at 1.35 times and in about 80% at 1.65 times. So the experiment could find only a large difference, as we say. This was calculated after the result and does not change what the result rules out; the interval says that.

## What was wrong, and what we did

| Fault | Correction |
| --- | --- |
| **A conclusion that did not follow.** We wrote that a better player might get more out of mixes, because the mean score rose with four times as many attempts | The rise came from the 4 of 40 pairs with one trick that had been measured much slower alone. The [report](../experiments/3-pairs/experiment.md#limits) now says that we cannot tell |
| **A promise not kept.** The plan said that tricks at the safety limit at other strengths would be counted and named | Three are named now. Without them "each trick with itself" has a higher mean than pairs with the same cause on two scales, not on three |
| **The planned curve over the strength was not shown** | It is in the report and the paper |
| **Doubt about the labels was not mentioned.** Experiment 2 had tested 8 of the 32 tricks, and the named cause passed for 3 | Added to the limits |
| **Two tricks were hardly faster than walking** in the main run | Added to the limits |
| **Broken chart:** superswim showed no line on the results page, because swimming backwards is stored as a negative speed. Another title ended in "null" | Repaired |
| **A rule for "everybody else" also moved the one who threw the thing** (`"on": "other"`) | Repaired, with a test. One trick uses it, and its number stays the same. The version for the repetition, `forms-corrected-2`, still has the fault |
| **Our advice for a next time was wrong.** We had asked for more seeds | More tricks per cause would help; more seeds hardly |
| **Too strong:** "a language for tricks whose mechanism is known" | "for the tricks that we chose ourselves", because the few drawn glitches with a known mechanism did not fit |
| **Too strong:** the disadvantage of pairs in the search "does not affect the comparison" | We see no reason why it should, but did not test it |
| **Counts that needed a word more:** searches that are single runs, the trial run before the freeze, tricks "all" compared with their source | Explained in [All runs](../runs.md) and corrected in five other places |
| **What the reader could not know:** which numbers were calculated after the result, and that "nobody had looked" rests on our word | Marked in the report and the paper, said in the [preregistration](../preregistration.md) |
| **Two links led nowhere on GitHub:** the trial run before the freeze and the scripts of the first review were only on our computer. A test with a fresh copy of the project found this, not the reviewers | Both are published, and a fresh copy can compute everything again |
| About 25 smaller points: wrong order of numbers, words without explanation, capitals in the list of sources, missing steps in the instructions | Corrected |

## Refuted

- "Nobody looked until the repairs were published" should be weakened, because the list of drawn tricks was known: it speaks of the result, and that was closed.
- The number of games is one too high: it is right.
- No text says how large a difference could have been found: each of them gives the interval.
