# Comparison with other implementations

**In plain words:** before testing any idea we asked whether our simulation gets known tricks right. We compared it with programs that do not contain our rules.

**Result:** at the first try <!-- val validation first.same -->12<!-- /val --> of <!-- val validation first.compared -->29<!-- /val --> tricks agreed within 1%. After corrections <!-- val validation frozen.same -->23<!-- /val --> of <!-- val validation frozen.compared -->29<!-- /val --> did; this was the frozen version that the experiments used. With the present rules <!-- val validation.same -->20<!-- /val --> of <!-- val validation.compared -->27<!-- /val --> do. This is a check, not a hypothesis.

![Difference between our rows and a separate version](../../../results/figures/validation.png)

## Separately written versions

The tricks were not chosen by hand. From the <!-- val validation draw.source code blocks -->367<!-- /val --> blocks with published source code, <!-- val validation draw.candidates -->252<!-- /val --> could be tested this way (a named cause, a control, a speed or height as reading, a source on GitHub). The first <!-- val validation draw.drawn -->30<!-- /val --> in the order of a hash of their names were taken ([draw](../../../results/validation/draw.json)). For one of them no separate version could be written. So the first count estimates the share of right rows in this group: <!-- val validation first.agree.text -->12 of 29 (41%, 95% interval 24 to 61%)<!-- /val -->.

AI agents that had not seen our rows wrote a small test-only version of the original rule from the published source of the game. Both programs got the same start and the same inputs. The tolerance of 1% was set in advance in the [preregistration](../../preregistration.md).

<!-- table validation -->

| Block | Our rows | Separate version | Difference now | Frozen version | First try |
| --- | --- | --- | --- | --- | --- |
| gauss-boost-half-life | 25 | 25 | under 0.001% | under 0.001% | under 0.001% |
| quickgauss-half-life | 25 | 25 | under 0.001% | under 0.001% | under 0.001% |
| left-right-zelda-2 | 23.625 | 23.625 | under 0.001% | under 0.001% | under 0.001% |
| red-lines-line-rider | 413.2 | 413.2 | under 0.001% | under 0.001% | 1658% |
| load-elevator-hl2-2013 | −2.5437 | −2.5437 | under 0.001% | under 0.001% | 47% |
| prestrafe-simplekz | 6.9136 | 6.9136 | under 0.001% | under 0.001% | 5.2% |
| hyper-celeste | 27.733 | 27.733 | under 0.001% | under 0.001% | 1.6% |
| slope-landing-fix-momentum | 2.764 | 2.764 | under 0.001% | under 0.001% | under 0.001% |
| air-strafe-quake | 10.223 | 10.223 | under 0.001% | under 0.001% | under 0.001% |
| wallstrafe-half-life | 9.5848 | 9.5848 | under 0.001% | under 0.001% | under 0.001% |
| ladder-half-life | 9.6592 | 9.6592 | under 0.001% | under 0.001% | under 0.001% |
| circle-jump-half-life | 12.43 | 12.43 | under 0.001% | under 0.001% | under 0.001% |
| side-hop-half-life-2 | 13.287 | 13.287 | under 0.001% | under 0.001% | 58% |
| rampslide-half-life-2 | 15.312 | 15.312 | 0.0017% | 0.0017% | 0.0017% |
| mkds-boost | 29.773 | 29.765 | 0.027% | 0.027% | 14% |
| double-jump-cpm | 9.095 | 9.1 | 0.055% | 0.055% | 38% |
| climb-out-of-water-quake-3 | 0.9622 | 0.96012 | 0.22% | 0.22% | 2284% |
| conc-throw-fortress-forever | 23.275 | 23.218 | 0.25% | 0.25% | 3.7% |
| superswim | −89.85 | −90.15 | 0.33% | 0.33% | 0.17% |
| grappling-hook-tf2 | 18.75 | 18.645 | 0.57% | 0.57% | 0.57% |
| rl-flip-reset | 13.575 | 13.722 | 1.1% | 1.4% | 1.7% |
| sidestep-boost-mirrors-edge | 6.1544 | 6.2278 | 1.2% | 1.2% | 3.7% |
| side-hop-ocarina | 18.51 | 18.187 | 1.8% | 1.8% | 38% |
| tm-air-gas | 241.39 | 252.45 | 4.4% | 4.4% | 4.4% |
| grenade-jump-quake-3 | 5.3374 | 5.5913 | 4.5% | 4.5% | 57% |
| grapple-quake-2-ctf | 15.376 | 16.194 | 5.1% | 0.056% | the separate version gains nothing |
| train-boost-half-life | 26.4 | 0 | the separate version gains nothing | the separate version gains nothing | 4743% |
| boosted-uppercut | 8.6905 | 8.6905 | not comparable | under 0.001% | 9.8% |
| wolf-slope-jump | 14.708 | 14.708 | not comparable | under 0.001% | under 0.001% |

<!-- /table -->

The table shows the present rules, and how far apart the two were in the frozen version and at the first try. The raw numbers are in [compare-first.json](../../../results/validation/compare-first.json), [compare-frozen.json](../../../results/validation/compare-frozen.json) and [compare.json](../../../results/validation/compare.json). Many first differences were large: <!-- val validation first.off by over 10 percent -->10<!-- /val --> were above 10%.

For each difference we went back to the published source and corrected what was wrong: our rows, the description of the task, or the separate version. Of the <!-- val validation first.newly the same -->11<!-- /val --> tricks that agreed only in the frozen version, the separate version was among what changed in <!-- val validation first.separate version changed -->9<!-- /val -->. So part of the new agreement was made by us, and the count at the first try is the better measure of independent agreement.

**An agreement can be an error on both sides.** The hook of Quake II agreed within 0.1% in the frozen version. The later [check of every source-code trick against its source](../../reviews/2026-12-25-source-check.md) showed that both programs were wrong in the same place: at every pull the game takes off the gravity of a whole tenth of a second, 80 units per second. Our row took off nothing and the separate version almost nothing. Its author had even written the right reading down, as an alternative. We corrected our row, and now the two differ. In total that check found a difference from the source in <!-- val validation frozen.agreed but differs from the source -->11<!-- /val --> of the <!-- val validation frozen.same -->23<!-- /val --> tricks that had agreed; in <!-- val validation frozen.agreed but differs with a large effect -->3<!-- /val --> it changes the result by more than 1%. Comparing one number in one situation shows little.

Two tricks cannot be compared any more, because the check changed the situation in which they are tested ([why](../../../experiments/second/outdated.json)).

Differences that remain:

- **Hook (Quake II):** the separate version still takes off too little.
- **Grenade jump (Quake III):** the grenade bounces a little differently.
- **Flying car with the gas held (Trackmania):** the public source does not contain the weight of the car.
- **Side hop (Ocarina of Time), flip (Rocket League), sidestep (Mirror's Edge):** small differences; our car has no separate wheels.
- **Train boost (Half-Life):** the published code gives no push unless something holds you. Our block now carries the badge "model".

## Packages by other people

Gliding with wings (Minecraft) was compared with [prismarine-physics](https://github.com/PrismarineJS/prismarine-physics), and stacked lines (Line Rider) with [lr-core](https://github.com/conundrumer/lr-core). First <!-- val public first.same -->8<!-- /val --> of <!-- val public first.compared -->13<!-- /val --> runs agreed ([first run](../../../results/validation/public-first.json)), after corrections <!-- val public.same -->15<!-- /val --> of <!-- val public.compared -->16<!-- /val -->. Of the <!-- val public in both lists.compared -->10<!-- /val --> runs that are in both lists, <!-- val public in both lists.first -->8<!-- /val --> agreed at first and <!-- val public in both lists.same -->9<!-- /val --> now.

The package showed that many pushing red lines on exactly one spot push like a single one, so our row was wrong. Our row also pushed six times per frame of the game instead of once. It now describes lines a thousandth of a pixel apart, and six runs of this case replaced the three failed ones. One run still differs: 16 stacked lines, by 11%.

<!-- table public -->

| Run | Package | Our rows (m/s) | Package (m/s) | Within 1% |
| --- | --- | --- | --- | --- |
| glide: level | prismarine-physics | up to 30.15 | at most 1.4e−13 apart | yes |
| glide: dive and pull up | prismarine-physics | up to 36.04 | at most 0.012 apart | yes |
| glide: spiral | prismarine-physics | up to 19.99 | at most 0.048 apart | yes |
| glide: steep and jerky | prismarine-physics | up to 42.66 | at most 0.02 apart | yes |
| glide: rocket, climbing turn | prismarine-physics | up to 33.11 | at most 3e−14 apart | yes |
| 1 stacked line, speed upwards | lr-core | 0 | 0 | yes |
| 2 stacked lines, speed upwards | lr-core | 27.75 | 28 | yes |
| 4 stacked lines, speed upwards | lr-core | 103.8 | 104 | yes |
| 8 stacked lines, speed upwards | lr-core | 255.7 | 256 | yes |
| 16 stacked lines, speed upwards | lr-core | 369.8 | 332 | no |
| 1 red line, speed after 1 frame | lr-core | 13.6 | 13.6 | yes |
| 1 red line, speed after 10 frames | lr-core | 17.2 | 17.2 | yes |
| 10 red lines, speed after 1 frame | lr-core | 17.2 | 17.2 | yes |
| 10 red lines, speed after 10 frames | lr-core | 53.2 | 53.2 | yes |
| 100 red lines, speed after 1 frame | lr-core | 53.2 | 53.2 | yes |
| 100 red lines, speed after 10 frames | lr-core | 413.2 | 413.2 | yes |

<!-- /table -->

## The same result everywhere

The third check of the plan: the same inputs must give the same run on every machine. A [test](../../../tests/browser/site.spec.ts) plays every run that ships with the game in Chromium, Firefox and WebKit, and compares the final state with the fingerprint that Node.js stored, down to the last bit. It passes in all three, and it is repeated on every change of the program. You can try your own browser on [this page](https://burnycoder.github.io/movementum-game/check.html).

## How much this proves

- Agreement after a correction is weaker than agreement at the first try. That is why both counts are given.
- An AI-written second version can misread the source in the same way as we did. Even programs written separately by people fail together more often than chance would suggest ([Knight and Leveson 1986](https://doi.org/10.1109/TSE.1986.6312924)).
- For the other blocks with the badge "source code" there is only our reading of the source, checked twice by other agents ([source check](../../reviews/2026-12-25-source-check.md)).
- Of the first try only the numbers are stored, not the separate programs as they were then. So that count cannot be repeated.

Repeat it with `npm run experiment -- compare` and `npm run experiment -- public`. The second needs the packages it compares with: run `npm install` once in the folder [experiments/public](../../../experiments/public/).
