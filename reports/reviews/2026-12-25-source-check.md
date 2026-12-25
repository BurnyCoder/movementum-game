# Every source-code trick read against its source

2026-12-25. Reviewers: nine AI agents, one per group of tricks, then nine others that checked their findings and corrected the tricks. The agents that wrote the tricks did not review them.

## Why

An audit found a wrong speed limit in the back hop, one of our main examples: 209 units per second (crouching) where the published code gives 285 (running). It was not among the 29 tricks whose numbers we had compared with a separately written program. So a single wrong value in a card that says "source code" could go unnoticed. We therefore had all <!-- val source check.blocks -->367<!-- /val --> tricks with that badge compared line by line with the source that their cards name.

## What was found

| Verdict | Tricks |
| --- | --- |
| No difference found | <!-- val source check.verdicts.matches -->120<!-- /val --> |
| At least one difference | <!-- val source check.verdicts.mismatch -->224<!-- /val --> |
| Only simplifications that the card already names | <!-- val source check.verdicts.disclosed simplification -->19<!-- /val --> |
| Could not be checked (the source does not contain the number, or could not be opened) | <!-- val source check.verdicts.could not check -->4<!-- /val --> |

There were <!-- val source check.findings -->378<!-- /val --> differences:

<!-- table source-check -->

| Kind of difference | Findings |
| --- | --- |
| Missing condition | 162 |
| Wrong logic | 114 |
| Wrong number | 73 |
| Source does not support it | 18 |
| Wrong game version named | 7 |
| Wrong unit or rate | 4 |

<!-- /table -->

In <!-- val source check.blocks with a large effect -->56<!-- /val --> tricks the reviewers expected a change of more than 1% in the demonstration. Some examples:

| Trick | Ours | In the source |
| --- | --- | --- |
| Back hop (Half-Life 2) | Speed limit 209 u/s while running | 285 u/s; 209 only when crouched |
| Air strafe, bunny hop (Quake, Source) | Air acceleration 100 | 10; 100 is a setting of community servers. We kept 100 for the demonstration, and the card now says so |
| Sticky bombs (Team Fortress 2) | The extra 200 u/s point straight up | They point up along the view: if you look down, the sticky flies forward |
| Rocket jump (Challenge ProMode) | 6 u/s per damage point, "about 400 units high" | No extra factor for your own rocket: 5 u/s, about 360 units high |
| Lying flight (Soldat) | Up to 11 pixels per tick | The game takes 1% of the speed away per tick, so it stops at 5 |
| Gliding (Natural Selection) | A turn keeps all speed | Every turn costs speed |
| Grip of a drift (Trackmania) | 20 per unit of side speed for the whole car | 20 per wheel, so four times as much |

Most of the other differences concern situations that the demonstration never reaches: a jump that is refused while ducking, another push in water, a limit that counts only above some speed.

## What was done

A second agent per group had to doubt every finding and look it up again before touching a trick.

<!-- table source-check-second -->

| View of the second agent | Findings |
| --- | --- |
| Confirmed | 369 |
| Partly | 6 |
| Refuted | 3 |

<!-- /table -->

<!-- table source-check-actions -->

| What was done | Findings |
| --- | --- |
| Row corrected | 169 |
| Row corrected and note added | 156 |
| Note or text corrected | 40 |
| Source link corrected | 12 |
| Badge changed | 1 |

<!-- /table -->

All together, the rules of <!-- val source check.blocks whose rules changed -->244<!-- /val --> tricks changed, <!-- val source check.source-code blocks whose rules changed -->213<!-- /val --> of them with the badge "source code". The others copy a corrected rule or stand on a corrected way of walking. No predicted cause changed. A control or a rival was touched only where it had copied a formula that was then corrected ([list](../preregistration.md#the-repetition-of-experiments-2-to-4)). What the sliders cannot express now stands in the note of the card.

Files: [all findings](../../results/validation/source-check/), [what became of each](../../results/validation/corrections/), [which tricks changed](../../results/validation/changed-rows.json).

## A third look, without knowing any result

Before the repetition four more agents judged the rival causes of the corrected tricks. They also reported rules that looked wrong to them. We looked each one up:

| Reported | Outcome |
| --- | --- |
| Prestrafe of SimpleKZ: the push on the ground ignores slippery floors | Right, corrected |
| Hover climb (Jak II): a side trick goes on after you have landed | Right, corrected |
| Three controls and several rivals still carried a formula from before the correction | Right. A script then compared all of them, and every such case was brought up to date |
| Wallrun of Momentum Mod: nothing stops you from starting again on the same wall | True, and so it is in the published code: it asks only for a waiting time after walls that your feet could not reach |
| Nosebug (Trackmania): switches off a "top speed" rule that its car does not have | True and harmless. It matters only for other cars |
| Five controls fit their named cause badly | Left alone, because a better control after the first results would be a second try |

## What follows

- **Experiments 2 to 4 are repeated** with the corrected tricks, as the [preregistration](../preregistration.md#the-repetition-of-experiments-2-to-4) says. Both runs are reported.
- **One prediction already failed** through the correction: in the slide hop of Momentum Mod, "less friction" was named as the cause. In the published code the game pushes a slide that starts on the ground to 400 u/s in every step, so friction hardly matters and the control no longer changes the result. The trick keeps its predicted cause and goes into the repetition like that.
- **Our earlier comparison covered too little.** Agreement within 1% in one situation says little about the conditions around it.

## Limits

- The reviewers and correctors are AI agents of one kind. They can share a misreading, so a high share of confirmed findings does not show that nothing was missed.
- "More than 1%" was often an estimate, not a run.
- A trick on a corrected way of walking can behave differently although its own rules did not change.
