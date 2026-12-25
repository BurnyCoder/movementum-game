# Comparison with other implementations

**In plain words:** before testing any idea we asked whether our simulation gets known tricks right. We compared it with programs that do not contain our rules.

**Result:** at the first try <!-- val validation first.same -->12<!-- /val --> of <!-- val validation first.compared -->29<!-- /val --> tricks agreed within 1%. After corrections <!-- val validation.same -->23<!-- /val --> of <!-- val validation.compared -->29<!-- /val --> do. This is a check, not a hypothesis.

![Difference between our rows and a separate version](../../../results/figures/validation.png)

## Separately written versions

AI agents that had not seen our rows wrote a small test-only version of the original rule from the published source of the game. Both programs got the same start and the same inputs. The tolerance of 1% was set in advance in the [preregistration](../../preregistration.md).

<!-- table validation -->

| Block | Our rows | Separate version | Difference |
| --- | --- | --- | --- |
| gauss-boost-half-life | 25 | 25 | 0% |
| prestrafe-simplekz | 6.9136 | 6.9136 | 0% |
| quickgauss-half-life | 25 | 25 | 0% |
| boosted-uppercut | 8.6905 | 8.6905 | 0% |
| left-right-zelda-2 | 23.625 | 23.625 | 0% |
| red-lines-line-rider | 413.2 | 413.2 | 0% |
| wolf-slope-jump | 14.708 | 14.708 | 0% |
| load-elevator-hl2-2013 | −2.5437 | −2.5437 | 1.7e-14% |
| hyper-celeste | 27.733 | 27.733 | 7.7e-14% |
| slope-landing-fix-momentum | 2.764 | 2.764 | 1.3e-13% |
| air-strafe-quake | 10.223 | 10.223 | 2.1e-10% |
| wallstrafe-half-life | 9.5848 | 9.5848 | 2.5e-10% |
| ladder-half-life | 9.6592 | 9.6592 | 2.1e-09% |
| circle-jump-half-life | 12.43 | 12.43 | 9.5e-08% |
| side-hop-half-life-2 | 13.287 | 13.287 | 1.7e-07% |
| rampslide-half-life-2 | 15.312 | 15.312 | 0.0017% |
| mkds-boost | 29.773 | 29.765 | 0.027% |
| double-jump-cpm | 9.095 | 9.1 | 0.055% |
| grapple-quake-2-ctf | 16.185 | 16.194 | 0.056% |
| climb-out-of-water-quake-3 | 0.9622 | 0.96012 | 0.22% |
| conc-throw-fortress-forever | 23.275 | 23.218 | 0.25% |
| superswim | −89.85 | −90.15 | 0.33% |
| grappling-hook-tf2 | 18.75 | 18.645 | 0.57% |
| sidestep-boost-mirrors-edge | 6.1544 | 6.2278 | 1.2% |
| rl-flip-reset | 13.524 | 13.722 | 1.4% |
| side-hop-ocarina | 18.51 | 18.187 | 1.8% |
| tm-air-gas | 241.39 | 252.45 | 4.4% |
| grenade-jump-quake-3 | 5.3374 | 5.5913 | 4.5% |
| train-boost-half-life | 26.4 | 0 | the separate version gains nothing |

<!-- /table -->

For each difference we went back to the published source and corrected what was wrong: our rows, the description of the task, or the separate version. Of the <!-- val validation first.newly the same -->11<!-- /val --> tricks that agree only since then, the separate version was among what changed in <!-- val validation first.separate version changed -->9<!-- /val -->. So part of the new agreement was made by us, and the count at the first try is the better measure of independent agreement. Differences that remain:

- **Grenade jump (Quake III):** the grenade bounces a little differently.
- **Flying car with the gas held (Trackmania):** the public source does not contain the weight of the car.
- **Side hop (Ocarina of Time), flip (Rocket League), sidestep (Mirror's Edge):** small differences; our car has no separate wheels.
- **Train boost (Half-Life):** the published code gives no push unless something holds you. Our block now carries the badge "model".

## Packages by other people

Gliding with wings (Minecraft) was compared with [prismarine-physics](https://github.com/PrismarineJS/prismarine-physics), and stacked lines (Line Rider) with [lr-core](https://github.com/conundrumer/lr-core). First <!-- val public first.same -->8<!-- /val --> of <!-- val public first.compared -->13<!-- /val --> runs agreed, after corrections <!-- val public.same -->15<!-- /val --> of <!-- val public.compared -->16<!-- /val -->.

The package showed that many pushing red lines on exactly one spot push like a single one, so our row was wrong. It now describes lines a thousandth of a pixel apart, and six runs of this case replaced the three failed ones. One run still differs: 16 stacked lines, by 11%.

<!-- table public -->

| Run | Package | Our rows (m/s) | Package (m/s) | Within 1% |
| --- | --- | --- | --- | --- |
| glide: level | prismarine-physics | up to 30.15 | never more than 1.4e−13 apart | yes |
| glide: dive and pull up | prismarine-physics | up to 36.04 | never more than 0.012 apart | yes |
| glide: spiral | prismarine-physics | up to 19.99 | never more than 0.048 apart | yes |
| glide: steep and jerky | prismarine-physics | up to 42.66 | never more than 0.02 apart | yes |
| glide: rocket, climbing turn | prismarine-physics | up to 33.11 | never more than 3e−14 apart | yes |
| 1 stacked lines, speed upwards | lr-core | 0 | 0 | yes |
| 2 stacked lines, speed upwards | lr-core | 27.75 | 28 | yes |
| 4 stacked lines, speed upwards | lr-core | 103.8 | 104 | yes |
| 8 stacked lines, speed upwards | lr-core | 255.7 | 256 | yes |
| 16 stacked lines, speed upwards | lr-core | 369.8 | 332 | no |
| 1 red lines, speed after 1 frames | lr-core | 13.6 | 13.6 | yes |
| 1 red lines, speed after 10 frames | lr-core | 17.2 | 17.2 | yes |
| 10 red lines, speed after 1 frames | lr-core | 17.2 | 17.2 | yes |
| 10 red lines, speed after 10 frames | lr-core | 53.2 | 53.2 | yes |
| 100 red lines, speed after 1 frames | lr-core | 53.2 | 53.2 | yes |
| 100 red lines, speed after 10 frames | lr-core | 413.2 | 413.2 | yes |

<!-- /table -->

## How much this proves

- Agreement after a correction is weaker than agreement at the first try. That is why both counts are given.
- An AI-written second version can misread the source in the same way as we did. Even programs written separately by people fail together more often than chance would suggest ([Knight and Leveson 1986](https://doi.org/10.1109/TSE.1986.6312924)).
- 29 blocks were compared. The other blocks with the badge "source code" rest on our reading alone.

Repeat it with `npm run experiment -- compare` and `npm run experiment -- public`.
