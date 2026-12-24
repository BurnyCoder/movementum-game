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
| 2026-12-24 | Blast: `reachTo` (that point, or any part of your body) | Some games test the range against the body's box but take the damage from its centre | rockets of Team Fortress 2, grenades |
| 2026-12-24 | Pull: `eachAxis` | Some games push or limit each direction of the world as a separate number | flying after a circle jump in Crysis, the speed limit of Doom, braking in Portal 2 |
| 2026-12-24 | Hit: `slideUses` can be `whole tick` | A game that cuts long moves in halves may still slide the whole move at every half | running along walls in Doom, games with substeps |
| 2026-12-24 | Reading `[ledge]` | Climbing up needs to know how high the edge in front of you is | mantling, climbing out of water, the top of a wall climb |
| 2026-12-24 | Action: `mutes` formulas are read every tick | Muted rules can fade back in | gravity after a wallrun, grip after a drift |
| 2026-12-24 | Place: `through` (everything, or what you touch) | Sometimes only one thing stops being solid | dropping through a platform, props that turn into air while held, doors that load late |
| 2026-12-24 | Hit: `edgeDrop` | Some games refuse a step that has no floor under it | sneaking on edges in Minecraft, the invisible walls of Mario 64 |
| 2026-12-24 | Action: `again` (ignored, or start over) | Some actions may be renewed while they run | hover climb in Jak, zoom walk, renewed boosts |
| 2026-12-24 | Reading `[keys to facing]` | Many console games compare the stick with where the body looks, not with its motion | superswim, zigzag in Crash, turning on the spot |
| 2026-12-24 | Spring: `rounds` | One wall can push you into the next within the same step | stacked lines in Line Rider, hoiks in Terraria, seams between blocks |
| 2026-12-24 | Clock: `gridWay` (nearest or toward zero) | Some games cut speeds off instead of rounding them | Quake II, games that store whole numbers |
| 2026-12-24 | Reading `share in:tag` | "Up to the hips in water" is a condition in many games | swimming, jumping out of water, skimming over water |
| 2026-12-24 | Controls and rivals can name a rule of a thrown thing (`"rocket.0"`) | Causes often sit in the blast, not in the shot | all weapons |

**Fixed errors in the simulation**
- A throw always launched the first thing in the stack. Found when two weapons were stacked.
- A blast set off after the blast step of a tick was lost. It is now felt in the next tick.
- A body pushed out of a floor ended exactly on its surface and was never counted as standing.
- A second tap within the grace time after a jump jumped again.
- A kick that also pushes "the other" ignored the thing you stand on.
- Turning a body that stores one signed speed did not turn its velocity until the next step.
- Touching the same wall twice in one step counted as a corner.
- Walking up a slope made no progress in up to half of all ticks: rounding turned motion along the slope into a hit.
- A bounce that leans upwards (`upward` above 0) did not clear the surface and lost all speed.
- You still counted as stuck in the tick after being pushed out.
- Zones thinner than 5% of your height could be missed.
