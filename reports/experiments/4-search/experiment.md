# Experiment 4: which search finds more?

**In plain words:** the game has a glitch finder that mixes tricks, changes their sliders and lets a bot play. We compared its way of searching with two simpler ones, on a smaller task: three tricks are given, and only their sliders and the key presses change.

**Result: supported.** With the same number of runs, the map search ended with a median score of <!-- val first.maps.methods.map-elites.qd.median -->466<!-- /val -->, random search with <!-- val first.maps.methods.random.qd.median -->320<!-- /val --> and hill climbing with <!-- val first.maps.methods.hill climbing.qd.median -->287<!-- /val -->.

This is the run on the version that was frozen before any result. Later we found errors in some tricks and faults in the simulation, and corrected them. The experiment has **not been repeated** with the corrected version yet; see [what that means](#the-repetition-is-postponed).

![Score during the search and at its end](../../../results/figures/first-maps.png)

## Words used here

- **MAP-Elites:** a search that keeps the best solution of each *kind*, not only the best of all ([Mouret and Clune 2015](https://arxiv.org/abs/1504.04909)). The glitch finder in the game uses it.
- **Map:** 12 × 12 boxes. The kind of a run is its share of time in the air and how much its path turns.
- **QD-score:** the sum over all filled boxes, here of the logarithm of the speed. It is high if a search finds many kinds of runs that are also fast ([Pugh, Soros and Stanley 2016](https://doi.org/10.3389/frobt.2016.00040)).
- **Hill climbing:** keep one solution, change it a little, keep the change if it is not worse. **Random search:** a new solution every time.

## What was done

Each of 20 seeds draws three blocks. Each method may change their sliders, within the range seen in real rows, and the player's inputs, for 20,000 runs. Every solution that any method tries is entered into the same kind of map. Runs that reach the safety limit, or whose speed changes by more than 20% at half or double the tick rate, are not entered, because they are faults of the simulation and not finds. In all three methods the first 2,000 runs are random.

The hypothesis fails unless the 95% intervals of both differences lie above zero. Beating hill climbing on this score is nearly built in, because hill climbing does not try to fill a map. Random search is the comparison that says something. This was written down [before the run](../../preregistration.md). A trial with 2 seeds and 2,000 runs had pointed the same way; the plan says so too.

## Results of the first run

<!-- table first-maps-differences -->

| MAP-Elites minus | What | Difference of the medians | 95% interval | Seeds ahead |
| --- | --- | --- | --- | --- |
| random | QD-score | 146 | 81 to 186 | 20 of 20 |
| random | Filled cells | 0.139 | 0.0972 to 0.181 | 20 of 20 |
| random | Best speed, m/s | 12.4 | 2.92 to 32 | 19 of 20 |
| hill climbing | QD-score | 179 | 106 to 227 | 20 of 20 |
| hill climbing | Filled cells | 0.264 | 0.17 to 0.309 | 20 of 20 |
| hill climbing | Best speed, m/s | −3 | −48.6 to 14.9 | 7 of 20 |

<!-- /table -->

<!-- table first-maps -->

| Method | QD-score | Filled cells | Best speed, m/s |
| --- | --- | --- | --- |
| map-elites | 466 (389 to 523) | 0.986 (0.953 to 0.995) | 45.7 (26.8 to 102) |
| random | 320 (291 to 385) | 0.847 (0.767 to 0.906) | 33.3 (23.2 to 65.8) |
| hill climbing | 287 (248 to 385) | 0.722 (0.644 to 0.821) | 48.6 (28.9 to 137) |

<!-- /table -->

The second table shows medians, with the middle half of the seeds in brackets (first to third quartile). The difference in the first table is that of the two medians, with an interval from drawing seeds with repeats.

- **Against random search it is better in every way we measured.** It fills more boxes, and its best run was faster in <!-- val first.maps.best: map-elites minus.random.seeds ahead -->19<!-- /val --> of <!-- val first.maps.seeds -->20<!-- /val --> seeds.
- **Against hill climbing it finds more kinds, but not faster single runs.** Its best run was faster in only <!-- val first.maps.best: map-elites minus.hill climbing.seeds ahead -->7<!-- /val --> of <!-- val first.maps.seeds -->20<!-- /val --> seeds, and the interval of the difference contains 0. If you want only the fastest run, a map brings nothing here.
- **It pulls ahead soon after the random start.** At 3,000 runs it leads random search in <!-- val first.maps.ahead of random search after.3000 -->19<!-- /val --> of <!-- val first.maps.seeds -->20<!-- /val --> seeds, at 5,000 in <!-- val first.maps.ahead of random search after.5000 -->20<!-- /val -->. (Counted afterwards.)

## The repetition is postponed

After this run we found errors in [the rules of many tricks](../../reviews/2026-12-25-source-check.md) and in [the simulation](../../reviews/2026-12-25-audit-of-the-game.md), and corrected them in the game. Our [plan](../../preregistration.md) asks for a repetition in this case. The project owner postponed it, so the numbers above belong to the version *with* these faults. All three searches used the same faulty version, so the comparison between them was fair. Whether the advantage is as large with the corrected one is not known. A reviewer looked at the 6 seeds whose three tricks were never corrected: the map search leads in all of them ([review](../../reviews/2026-12-25-recomputation.md), exploratory).

## Limits

- The score rewards variety, which is what the map search is made for. The comparison with hill climbing is therefore weak evidence.
- Two features (time in the air, turning) define what counts as a different kind of run. Other features could give another result.
- The glitch finder in the game does more than the search tested here: it also adds, removes and crosses tricks, asks that a run can be steered, and does not test other tick rates. This experiment says nothing about those parts.
- Random search takes slider values only from the list seen in real rows; the other two can also reach values in between. They rarely do, and the lead does not come from it ([review](../../reviews/2026-12-25-recomputation.md)).
- Whether the finds are interesting for players was not measured.

## Repeat it

See [Repeat the experiments](../../../docs/repeat-experiments.md): `npm run experiment -- map`.
