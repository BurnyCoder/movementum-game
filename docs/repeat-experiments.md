# Repeat the experiments

Experiments 2, 3 and 4 only need a computer. The same version of the program is built to give the same results on every machine, digit by digit: nothing in them depends on the clock or on the number of processor cores, and the simulation avoids functions whose last digits differ between machines ([why](architecture.md)). Experiment 1 used AI raters, so its judgements cannot be repeated exactly; what they wrote is in [results/generality](../results/generality/).

So far there is one run, on the frozen version. A repetition with the corrected version is planned, but [postponed](../reports/preregistration.md). Each has its own version:

| Version | What it is | Its results |
| --- | --- | --- |
| `forms-frozen` | the version that the [preregistration](../reports/preregistration.md) speaks about | [results/first](../results/first/) |
| `forms-corrected-2` | the same program after [every trick with the badge "source code" was compared with its source](../reports/reviews/2026-12-25-source-check.md) and [the simulation was repaired](../reports/reviews/2026-12-25-audit-of-the-game.md) | none yet; they will be in `results/cause`, `results/pairs` and `results/map` |

One fault was found after `forms-corrected-2` was published: rules of a thrown thing for "everybody else" (`"on": "other"`) also moved the one who threw it. One trick uses that, the jump with the gravity gun of Half-Life 2. Its demonstration gives the same number with and without the repair.

A tag `forms-corrected` exists too. It is from before the simulation was repaired. The first step of the repetition was started with it and stopped, and nothing was evaluated.

## Steps

Run an old version in a second folder, so that the stored results stay as they are. [git worktree](https://git-scm.com/docs/git-worktree) makes one. Start in the project folder:

```
git worktree add ../movementum-repeat forms-frozen
cp research/second-labels.json ../movementum-repeat/research/
cp results/beacon.json ../movementum-repeat/results/
cd ../movementum-repeat
npm ci
```

The two copied files are younger than `forms-frozen`: the public random number was drawn after the first freeze, and the second labels were written after the first step of experiment 3.

For the repetition take `forms-corrected-2` instead; it already has both files. It then also needs new second labels for the tricks that become fast enough only now, because a trick without one cannot be drawn. Make them between the two commands of experiment 3: in the second folder, `python tools/label_sheet.py . build/labels` writes sheets of all fast enough tricks without their first label. Whoever labels them must not know the hypothesis or the first labels. The answers go into `research/second-labels.json` of that folder (trick id and cause).

Then start what you want to repeat. The times are those of our own run on 8 cores with 15 workers, while other work was going on:

| Command | Experiment | Time |
| --- | --- | --- |
| `npm run experiment -- cause` | 2: is the named cause the real one? | about 40 minutes |
| `npm run experiment -- eligible` and then `npm run experiment -- pairs` | 3: do different causes combine better? | about half an hour and 4.5 hours |
| `npm run experiment -- map` | 4: does the glitch finder beat simpler searches? | about 20 minutes |

A run that is stopped goes on where it was when you start it again. The environment variable `WORKERS` sets how many cores it takes.

The comparison with other implementations takes seconds: `npm run experiment -- compare` (separately written versions) and `npm run experiment -- public` (packages by other people; run `npm install` once in the folder `experiments/public` before it). It gives the numbers of the version you run it in: <!-- val validation frozen.same -->23<!-- /val --> of <!-- val validation frozen.compared -->29<!-- /val --> agreements with `forms-frozen`, <!-- val validation.same -->20<!-- /val --> of <!-- val validation.compared -->27<!-- /val --> with the present rules ([why fewer](../reports/experiments/0-validation/experiment.md)).

## Compare

Stay in the second folder. `movementum-game` is the name that `git clone` gives the project folder; if yours has another name, write that instead.

```
git diff --no-index --stat ../movementum-game/results/first/map results/map
```

For the other experiments write `cause` or `pairs` instead of `map`. Only `version.json` may differ, because it holds the time of the start. On Windows, git may also warn about line endings; that is no difference.

The statistics are made in the project folder: copy the new results over the old ones in `results/first` (those of a repetition into `results` itself) and run `npm run analysis`. It writes all numbers, tables and figures anew, also those in the texts.
