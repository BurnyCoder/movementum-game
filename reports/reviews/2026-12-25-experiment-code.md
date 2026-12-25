# Review of the experiment code

2026-12-25. Reviewer: an AI agent that wrote none of the reviewed code. Reviewed: experiments 2 to 4 and their analysis at commit `d544dea`. Not reviewed: experiment 1, the validation, the figures and the program that fills numbers into the texts.

## Verdict of the reviewer

**Do not freeze yet.** The statistics are right. But failed runs could end up as passed blocks, trial and real draws could be mixed up without a warning, and in some blocks "without the trick" still contains the trick.

Checked and found correct: the calculations of the analysis on data with known answers; false alarms of the pair test (0 to 1.3% in simulations, 7% if the better trick simply wins); the budgets and selection rules; the counts in the preregistration (502 rivals: 134 strong, 357 weak, 11 needed, and 158 added); no advantage from the search for one of the compared conditions.

## Findings and what was done

| # | Finding | Done |
|---|---|---|
| 1 | A run that crashed was skipped by the analysis. If the run with the cause fixed failed, the block could pass. A run that was stopped half-way was judged like a complete one | Failed runs are done again. The program stops if any run fails or is missing, writes down how many runs each file must hold, and the analysis refuses files with failed, missing or unknown runs. Tested with broken files in [`test_stats.py`](../../analysis/test_stats.py) |
| 2 | Without the public random number, every draw silently used the word "pilot" | Only the trial command may use that word; all others stop. The number is stored with the results |
| 3 | The program or the rows could change while an experiment was running | The experiments run from a separate copy of the frozen version. A fingerprint of program, rows and levels is written beside the results, checked before and after every step, and another one is refused |
| 4 | In 39 of 223 blocks the gain is below the threshold, in 34 of them because the walking rules contain the trick already (air strafing in Quake, for example) | These blocks are still dropped, but under their own name, with a count per cause. The preregistration says so |
| 5 | In 11 of 251 blocks the bot would have looked for the slowest run, because the direction was read from "with" against "without" | The direction now goes from the demo with the cause fixed to the demo as it is |
| 6 | The bot tapped keys in ticks, so at another tick rate it tapped at another speed. That mixes two things in the checks at 60 and 240 ticks | Taps are stored in seconds. At 120 ticks nothing changes |
| 7 | The noise rule only looked at the full block | The noise without the block must be small as well |
| 8 | In 52 blocks two rivals set the same slider, so "all rivals fixed" fixed only the last one | That condition is left out for these blocks |
| 9 | Blocks with fewer than two rivals never reached the results; blocks without a free slider were not mentioned | Every block that names a cause is listed, with the reason if it is not tested. Blocks without a random slider are counted |
| 10 | "The fix takes the whole push away" missed fixes that come to 0 by calculation, and pushes of length 0 | The value is calculated |
| 11 | A trick paired with itself got twice the search of a real pair | It now gets one search from the best run of the single block, like a pair |
| 12 | Experiment 2 did not record who reached the safety limit | Recorded; the share without those blocks is reported as well |

The reviewer also asked for clearer text in the preregistration. All of it went into version 4: what the reviewer had run themself, what exactly hypothesis 2 tests, what the second labeller may see, a number for "neutral blocks score 0", the blocks of experiment 4, two keys that the bot never presses, and that beating hill climbing on this score is nearly built in, so that random search is the comparison that counts.

Their last point was that 17 blocks had changed after their rivals were judged. After more corrections it was 24. An agent that had written no rows judged those 24 again; the verdicts are in [`rival-review.json`](../../research/rival-review.json).
