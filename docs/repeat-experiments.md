# Repeat the experiments

Experiments 2, 3 and 4 only need a computer. The same version of the program is built to give the same results on every machine, digit by digit: nothing in them depends on the clock or on the number of processor cores, and the simulation avoids functions whose last digits differ between machines ([why](architecture.md)). Experiment 1 used AI raters, so its judgements cannot be repeated exactly; what they wrote is in [results/generality](../results/generality/).

There are two runs, and each has its own version:

| Version | What it is | Its results |
| --- | --- | --- |
| `forms-frozen` | the version that the [preregistration](../reports/preregistration.md) speaks about | [results/first](../results/first/) |
| `forms-corrected` | the same program after [every trick was compared with its source](../reports/reviews/2026-12-25-source-check.md) | [results/cause](../results/cause/), [results/pairs](../results/pairs/), [results/map](../results/map/) |

## Steps

Run an old version in a second folder, so that the stored results stay as they are. [git worktree](https://git-scm.com/docs/git-worktree) makes one. Start in the project folder:

```
git worktree add ../movementum-repeat forms-corrected
cp research/second-labels.json ../movementum-repeat/research/
cp results/beacon.json ../movementum-repeat/results/
cd ../movementum-repeat
npm ci
```

The two copied files are younger than the versions: the public random number was drawn after the first freeze, and the second labels were written after the first step of experiment 3. For the first run take `forms-frozen` instead of `forms-corrected`.

Then start what you want to repeat. The times are for 8 cores:

| Command | Experiment | Time |
| --- | --- | --- |
| `npm run experiment -- cause` | 2: is the named cause the real one? | about 1.5 hours |
| `npm run experiment -- eligible` and then `npm run experiment -- pairs` | 3: do different causes combine better? | about half an hour and 4 hours |
| `npm run experiment -- map` | 4: does the glitch finder beat simpler searches? | about half an hour |

A run that is stopped goes on where it was when you start it again. The environment variable `WORKERS` sets how many cores it takes.

## Compare

```
git diff --no-index --stat ../movementum/results/map results/map
```

Only `version.json` may differ, because it holds the time of the start. The statistics are made in the project folder: copy the new results over the old ones and run `npm run analysis`. It writes all numbers, tables and figures anew, also those in the texts.
