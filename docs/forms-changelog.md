# Changes to the forms

Version 1 of the forms and sliders is [`src/forms/vocabulary.ts`](../src/forms/vocabulary.ts) at commit `b939fe6`. This list says what was added or renamed since, and why. A new slider needs a neutral value and at least two unrelated uses.

| Date | Change | Why | Uses |
|---|---|---|---|
| 2026-12-24 | Blast: `strength` renamed to `damage` | Every rule already has a slider called strength; a rocket jump went 1,954 m high | all blasts |
| 2026-12-24 | Reading `flat speed before` | Rules that compare with the start of the tick | carry-over jumps, hop penalties |
| 2026-12-24 | Move to a place: `what`, `direction`, target `nowhere` | Ropes, saved places and grabbed objects are moved like you | grapple, freeze-and-throw, held objects |
| 2026-12-24 | Spring: `held` as a target | Objects you hold follow a point in front of you | prop flying, gravity gun |
| 2026-12-24 | Keys `load` and `pause` with events | Glitches that use saves and pauses | void clip, pause launches |
| 2026-12-24 | Limit may be minus infinity | "No limit in this direction" for signed speeds | backwards long jump, reverse speed |
| 2026-12-24 | Move to a place, `search`: failed directions are undone, the last one is not | Matches the published search code | void clip, mantle |
| 2026-12-24 | Default rules: the air cap limits only what air steering adds | It swallowed speed from every other trick | all stacks |
| 2026-12-24 | Blocks that replace the same tag no longer switch each other off | Two kinds of air control cancelled each other, which would also have faked a result in experiment 3 | all stacks |
| 2026-12-24 | Blast: `measuredTo` can be `surface` | Some games measure to the nearest point of the body's box | rockets of Team Fortress 2, crushed objects |
| 2026-12-24 | Reading `share in:tag` | "Up to the hips in water" is a condition in many games | swimming, jumping out of water, skimming over water |
| 2026-12-24 | Controls and rivals can name a rule of a thrown thing (`"rocket.0"`) | Causes often sit in the blast, not in the shot | all weapons |

**Fixed errors in the simulation**
- A throw always launched the first thing in the stack. Found when two weapons were stacked.
- A blast set off after the blast step of a tick was lost. It is now felt in the next tick.
- Zones thinner than 5% of your height could be missed.
