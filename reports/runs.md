# All runs

**In plain words:** the experiments are searches. A bot tries many ways of pressing the keys in the simulation and keeps the fastest. This page lists every set of searches, how it differs from the others, how long it took and what is still open. What the runs found is in [experiments.md](experiments/experiments.md), what they were meant to show in the [preregistration](preregistration.md).

*Try:* one run of a few seconds in the simulation, with one plan of key presses. *Search:* many tries for one question, most of them made from the best ones before. The numbers of searches below also count control runs that do not search in this sense: <!-- val runs.single runs by scripted hands -->1,662<!-- /val --> are a single run by scripted hands (part of experiment 2 and of the main run of experiment 3), and those with random keys (<!-- val runs.random keys -->562<!-- /val -->), like the random search in experiment 4, start anew at every try. *Seed:* the start number of the random generator; another seed gives an independent search.

## Done: the first run, on the frozen version

All of these ran on 2026-12-25 with the version `forms-frozen`: <!-- val runs.searches -->21,887<!-- /val --> searches in <!-- val runs.hours -->5.89<!-- /val --> hours.

<!-- table runs -->

| Run | What is different in it | Searches | Tries per search | Time |
| --- | --- | --- | --- | --- |
| 2 cause | Each trick switched off, unchanged, with its named cause made ordinary, with each rival, with all rivals, with a random slider | 9,780 | 1,000 | 36 min |
| 3 which tricks qualify | Each trick alone on the test course; then, for the chosen ones, more seeds | 1,863 | 1,500 | 37 min |
| 3 pairs, main run | The chosen tricks alone, by the bot and by scripted hands, and every pair of them | 5,322 | 1,500 | 138 min |
| 3 strengths | Each chosen trick at strength 0.5 and 2; the second stands for a pair with itself | 640 | 1,500 | 18 min |
| 3 control: neutral | Four of the tricks at strength 0, each with eight partners | 860 | 1,500 | 17 min |
| 3 control: random keys | All pairs, but random key presses instead of a search | 562 | 200 | 2 min |
| 3 sensitivity: as usual | 40 of the pairs with four of the seeds, to compare the next rows with | 400 | 1,500 | 8 min |
| 3 sensitivity: steps per second | The same 40 pairs with 60 and 240 steps per second instead of 120 | 800 | 1,500 | 21 min |
| 3 sensitivity: strength | The same 40 pairs with both tricks at strength 0.5 and 1.5 | 800 | 1,500 | 18 min |
| 3 sensitivity: search budget | The same 40 pairs with a quarter of the tries and with four times as many | 800 | 375 or 6,000 | 38 min |
| 4 search | Three ways of searching, each with the same random blocks for the same seed | 60 | 20,000 | 20 min |

<!-- /table -->

Experiment 1 is no computer run. Two AI raters, who had not worked on the project, tried to write 30 drawn glitches and 10 decoys with the existing rules. A trial run before the freeze lies in [results/pilot](../results/pilot/); nothing in the paper comes from it. For experiment 2 it used other blocks than the real run. For experiment 3 it ran <!-- val runs.ideas in the trial -->58<!-- /val --> of our own ideas alone, on an earlier version of the course, and no pair; <!-- val runs.of them drawn later -->6<!-- /val --> of these ideas were drawn later. For experiment 4 it drew from the same collection of blocks. What we knew from it stands in the [preregistration](preregistration.md#what-we-already-know).

## Postponed: the repetition with corrected tricks

After the first run all <!-- val source check.blocks -->367<!-- /val --> tricks with the badge "source code" were compared with their sources again and [many were corrected](reviews/2026-12-25-source-check.md), and the simulation was repaired. Repeating the experiments with that version would show whether the results hinge on those errors. **It has not been run.** The first step was once started and then stopped; nothing of it was looked at.

| Run | How it would differ from the first run | State |
| --- | --- | --- |
| 2 cause | corrected tricks and repaired simulation; the same rules for judging | postponed |
| 3 pairs, with all its controls and sensitivity runs | the same, and new second labels for tricks that become fast enough only now; the drawn tricks may be others | postponed |
| 4 search | the same | postponed |

It needs about as long as the first run. [How to start it](../docs/repeat-experiments.md).

## What the runs need

| | |
| --- | --- |
| Processor | a desktop computer with 8 cores (16 threads); 15 searches at a time, all cores busy |
| Graphics card | not used. The simulation is a chain of small decisions, not a large sum, so it runs on the processor |
| Memory | <!-- val bench.one.megabytes -->148<!-- /val --> MB with one search at a time, <!-- val bench.five.megabytes -->549<!-- /val --> MB with five (measured afterwards). That makes about <!-- val bench.gigabytes for fifteen -->1.6<!-- /val --> GB for the 15 of our run, which we did not measure |
| Money | none; everything ran on our own computer |
| Models trained | none; there are no learned weights anywhere |

`npm run experiment -- bench` measures how many tries per second a machine manages: here <!-- val bench.five.tries per second -->246<!-- /val --> with five searches at a time, each try being 5 seconds of play with two tricks.
