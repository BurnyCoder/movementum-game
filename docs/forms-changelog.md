# Changes to the forms

Version 1 of the forms and sliders is [`src/forms/vocabulary.ts`](../src/forms/vocabulary.ts) at commit `3eed87b`, the first one (144 sliders). This list says what was added, renamed or removed since, and why. A new slider needs a neutral value and at least two unrelated uses.

**How well that rule held:** the column "Uses" names what we expected when the slider was added. In the finished catalogue 9 of the 15 new names are used by at least two games. `action.again` and `clock.gridWay` are used by one game, `spring.rounds`, `place.through`, `hit.edgeDrop` and `hit.uphill` by none so far. How often each slider is used stands in [framework.json](../results/framework.json).

| Date | Change | Why | Uses |
|---|---|---|---|
| 2026-12-24 | Blast: `strength` renamed to `damage` | Every rule already has a slider called strength; a rocket jump went 1,954 m high | all blasts |
| 2026-12-24 | Action: `lateBy` removed | The shared setting `late` covers it | late corrections of an action |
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
| 2026-12-24 | Blast: `aimedFrom`, and `measuredTo` may be your surface | Some games lift the blast off the wall to measure it, but push from the spot that was hit | grenades and rockets in Half-Life, Half-Life 2 grenades, Quake III splash |
| 2026-12-24 | Thrown thing: `engine`, `topSpeed` | Rockets that speed up on their way, boomerangs that brake | Half-Life rocket, homing rockets, boomerangs |
| 2026-12-24 | Controls: `times` | Factors on the wished speed multiply over all blocks; before, only the strongest pull counted | speed potions, carried weight, a second controller |
| 2026-12-24 | Clock: `moving` and `world` multiply over all blocks | The last one used to win, even at its neutral value | slow motion with slow zones, frame-rate glitches together |
| 2026-12-24 | Hit: `collide` may be nothing | Being untouchable needed a trick with teleports every tick | ghost tilt, noclip, dashing through things |
| 2026-12-24 | Hit: `uphill` | Walkers add the upward part of a slope to their speed, wheels only turn it | cars, karts and balls against Source walkers |
| 2026-12-24 | Blast: `walls` | Blasts always reached you through walls | Quake and Half-Life blasts, grenades behind cover |
| 2026-12-24 | Thrown things: `engineAfter` | Engines ran from the first moment | Half-Life's rocket, missiles that drop first |
| 2026-12-24 | Pull: `wholeShrinks` | Friction that is measured on the ground speed but shrinks the upward part by the same share | walking in Quake and Quake III, drag of whole bodies |
| 2026-12-24 | Action: `beside` | A buff or a shield runs while you slide or dash; one action at a time hid one of them | haste and shields next to slides, slow falling next to climbing |
| 2026-12-24 | Place: an anchor or a saved place can be put at an `exit` | Launchers and tubes need to know where they end | cannons, ropes that start at a gate |
| 2026-12-24 | Reading `[gravity]` is the sum of all active pulls with that tag | It used to be the first one, and wrong for bodies that split gravity into halves | jump height formulas, ropes, sails |
| 2026-12-24 | Reading `[drop ahead:metres]` | Some rules look for a floor in front of you | edge guards, edge friction in Half-Life, auto-jump at edges |
| 2026-12-24 | Formula functions `asin`, `acos`, `atan` | Angles from ratios | snap-angle bars, lift curves |
| 2026-12-24 | A stream (`flow`) turns with its piece and includes the motion of the zone | A turned conveyor pushed the wrong way | conveyors, wind, lifts with wind |
| 2026-12-24 | Level pieces: `gives`, `takes`, `tune` act inside the simulation | Replays have to reproduce them | the first run, pick-ups |
| 2026-12-24 | Clock: `gridWay` (nearest or toward zero) | Some games cut speeds off instead of rounding them | Quake II, games that store whole numbers |
| 2026-12-24 | Reading `share in:tag` | "Up to the hips in water" is a condition in many games | swimming, jumping out of water, skimming over water |
| 2026-12-24 | Controls and rivals can name a rule of a thrown thing (`"rocket.0"`) | Causes often sit in the blast, not in the shot | all weapons |
| 2026-12-25 | Ground check: `contacts` removed | It never did anything: no code read it. Found by the audit of the finished game | none |
| 2026-12-25 | Event `reset` removed | Never raised. Starting again makes a new world, so there is nothing left to reset | none |

**Fixed errors in the simulation**
- A throw always launched the first thing in the stack. Found when two weapons were stacked.
- A blast set off after the blast step of a tick was lost. It is now felt in the next tick.
- A body pushed out of a floor ended exactly on its surface and was never counted as standing.
- A second tap within the grace time after a jump jumped again.
- A kick that also pushes "the other" ignored the thing you stand on.
- The clock's `rate` slider did nothing; only the tick rate of a whole block worked.
- `carry` from your own trail only worked if another rule read the past.
- Turning a body that stores one signed speed did not turn its velocity until the next step.
- Touching the same wall twice in one step counted as a corner.
- Walking up a slope made no progress in up to half of all ticks: rounding turned motion along the slope into a hit.
- A bounce that leans upwards (`upward` above 0) did not clear the surface and lost all speed.
- You still counted as stuck in the tick after being pushed out.
- Zones thinner than 5% of your height could be missed.
- A kick or blast spread over time paid one part too many.
- The head start of a thrown thing skipped walls. It is flown now and stops at the first surface.
- Rails: you stayed on beyond their ends, level rails made speed out of gravity, and bends cost speed.
- "Next grid line ahead" stuck on a line you were already on and only knew one direction.
- A moving solid that ran into you raised no hit events.
- A piece you were stuck in did not count as touched, so its own rules never ran.
- The share of a hit that is paid back at the end of the move was lost when a second hit followed.
- Morphing blended a setting that one of the two rules does not have, which gave an invalid formula.
- Bodies caught on the seams of round pieces: the invisible plane that rounds off a plate's edge was hit before the plate itself.
- A moving wall that had entered you by less than 1.2 mm was neither hit nor counted as stuck, so you could walk into it.
- Bouncing between two close walls within one step counted as a corner and stopped you.
- The event `catch` was listed but never raised; it is gone.
- `place` with `to: exit` took the yaw of the entrance as its front, so walking into a portal that was not turned by hand sent you out backwards. The front is now the side you come from.
- The clock of thrown things ran one step ahead of their motion, so a fuse of 3.81 s went off after 3.80 s. Found by comparing a thrown concussion grenade with a separate version of the published code.
- Zones counted from the second step of a run on. If you started inside one, its rules came one step late. Found by comparing with lr-core.
- Two times that should be equal could differ in the 16th digit, so a condition such as `[mem:until] > [time]` held one step too long. Comparisons in formulas now treat numbers within one billionth as equal.
- Found by the [audit of the finished game](../reports/reviews/2026-12-25-audit-of-the-game.md), after the first run of experiments 2 and 4. The repetition of the experiments with the repaired version is postponed ([why it is needed](../reports/preregistration.md)):
  - With saved-up time, one explosion pushed you once per saved step. Now everybody feels an explosion once.
  - A time span of 12 steps lasted 12 or 13, depending on when it began (rounding, and a last moment that counted). Now 12 steps are 12 steps ([time.ts](../src/sim/time.ts)).
  - Slow motion did not slow loose bodies, fuses, engines and conveyors, and it slowed bombs that stick to moving walls twice.
  - Walking speeds of one block were read with the length unit of a later block. One block was affected.
  - A rule that is due more than once per step (`every`) was used only once.
  - `baseBelow: 0` written out switched off drag below the limit, although 0 is the neutral value.
  - `largest` was ignored when a body is pushed out of a solid by force.
  - A change refused by `keepIf` still took speed from cars, and from anybody when it was paid out over time.
  - The event `throw` was listed but never raised.
  - A look back of more than the 6 stored seconds gave the oldest stored value without a word. It is an error now.
  - Morphing two tricks with different length units broke formulas in which a unit stands without a number. Rules that start an action or move you to another place acted fully at any share of the way; they now switch halfway, as the card says.
- Found by a second look at the repaired simulation on the same day. None of them changes the number of any demonstration:
  - A strength above 1 made slow motion negative, so time ran backwards. The same happened to speed factors and to the share of speed you keep while stuck. Growing still goes on by equal steps, but shrinking now goes on by equal shares: a quarter of the speed at strength 2 is a sixteenth.
  - Saved-up steps were all spent in one moment, so time spans, cooldowns and actions did not pass during them. Every body now has a clock of its own, and yours is behind by the steps you have saved.
  - Times of loose things (`[time]`, `since`, cooldowns, `spread`) ran on while slow motion slowed the things themselves.
  - On moving floors in slow motion, you and loose things were carried along too slowly.
  - Bodies that store one driving speed lost the forward part of an explosion and of changes paid out over time.
  - Settings that an event starts (ground, hit, clock) lasted one step too few when they were asked for earlier in the step than the event came.
  - `every` was ignored inside a time span, counted double with two slots, and used the grace time `late` only once per step.
  - The game stopped with an error if the stack changed while an explosion was waiting.
  - `relativeTo` with `wind` or `giver` used only their direction, not their speed. `ground`, `touched` and `held` work as well now.
  - `giver: anchor` meant "whatever carried you last". An anchor does not move, so the choice is gone.
  - A direction of the past inside another one (`of`, `blend`, `mirror`) was the present one unless another rule also looked back.
  - `readBack` and "slide uses the whole tick" did not agree with slow motion of your own (`moving`).
  - A step could read where a moving solid stood in another copy of the world, for example after a look ahead.
  - A bomb stuck to a crate stayed behind when the crate was carried.
  - `snapDown` let go for one step whenever you pressed or released a key while rising.
  - `clock: tick` did nothing for turning by an angle and for springs.
  - `on` outside of thrown things, and settings such as `then` or `uses` inside them, did nothing without a word. The checker refuses them now.
- Found by a third look, by two reviewers who did not know of each other. Again no demonstration changes, because these faults show only at other strengths than 1, with saved-up time, in slow motion or in time spans:
  - A stored number that a rule sets (a moment, a yes) was stored in part at a strength below 1 and swung between twice its value and 0 above 1. It is now stored as it is at every strength. Shares that shrink a stored number go on by equal shares.
  - A block that brings its own jump could hardly jump at strengths just below 1: the ordinary jump, faded but first in the row, used up the take-off. The ordinary jump now goes as soon as another block brings its own.
  - Kicks and blasts that take speed away turned you round at strengths above 1. They go on by equal shares now. Only a kick that itself turns you round does so harder.
  - The limits of a stored number cut it fully even if the rule had hardly any strength.
  - Slow motion started by an event never began while saved-up steps were unspent, or while the event came again in every step, and it paused for a step each time it was started anew. Time spans of clock rules are now measured by the clock of the world, and a span that runs goes on until the next one begins.
  - Your own clock ran on when you held time for longer than can be saved, for example in the slow motion zone. At uneven strengths a fraction of a step could be saved.
  - Belts and platforms no longer carried you while your own time stood still.
  - In a corner between two slopes, what carried you was added to your own speed again and again.
  - The wind and a thing that you hold were not slowed down with the world.
  - `every` started over whenever its time span was started again, and lost uses in the first step when it was shorter than a step.
  - A change paid out over time counted steps, so a loose thing got it too early when slow motion set in.
  - On a rail, every saved-up step counted as getting on again and turned falling speed into speed along the rail.
  - A portal that turns you did not turn bodies that store one driving speed, so they lost it.
  - Actions could not mute the rules of a blast.
  - A demonstration that measures a time always measured 0.
  - Settings that do nothing on ground, hit and clock rules (`uses`, `cooldown`, `then` and others) are refused now and no longer shown on their cards.
- Found by a fourth look, by a reader who wanted to break the third round, an agent with some hundred thousand random runs, and a run of all demonstrations at five strengths. All demonstrations keep their numbers at strength 1 once more:
  - A wall that gives back more speed than it takes could make the program hang for ever, when the steps were small enough to meet it many times in one step. The limit of the number range now holds inside a step too.
  - Brought in by the third round: above strength 1 a kick multiplied its `add`, so a kick that says "keep nothing, add your present speed" grew without end although it changes nothing at strength 1. Now the strength works on the outcome. This also keeps a `ceiling` where it is.
  - Brought in by the third round: a timer that a block sets and lets run down became shorter with more strength. Timers and counts keep their pace now.
  - Brought in by the third round: a portal that turns you lost its smallest and largest speed for bodies that store one driving speed.
  - Brought in by the third round: while your own time stands still, a rule that a contact starts was used up without an effect on your speed.
  - Turning the body by a share, and settings on the way between two directions (`upward`, `oldWay`, `alongNormal`, `steepest`), went past the goal above strength 1. A side hop went backwards.
  - A belt that pushes you into a wall at an angle held you there instead of taking you along it, as long as you pressed no key.
  - The time span of a `hit` rule for walls began with the first wall, however late that was. Moments that such rules wait for could also pile up without end.
  - The limit `total` of a kick acted fully at any strength above 0.
  - `ground`, `hit` and `clock` rules that an event starts are refused without `lasts`, because they would never count.
  - After a restart the timing aid could measure a jump against a landing of the run before.
  - The speed that a wall pays back at the end of a step could pass the limit of the number range.
  - Brought in by the repair of kicks above: a kick that sets a speed anew in every step swung around that speed above strength 1. It now holds k times that speed.
  - Brought in by the third round: below strength 1 the limits of a memory counted before the change, so a cost and its refund did not cancel. They count after it now.
  - Brought in by the third round: a clock rule that only makes a step longer (`moving`) counted its time span on the clock of the world, so every step that you had saved up became a long one.
  - Brought in by the third round: a push out of a wall moved you while your own time was paused.
  - Above strength 1 a kick that is only a ceiling cut below that ceiling.
- Found by a fifth look, by two reviewers who worked apart from each other, one on time and walls, one on strength. All demonstrations keep their numbers at strength 1, bit by bit:
  - A thing that you hold was thrown past your hand and back at strengths above 1, faster each time, until the program hung. A spring that has a place or a speed as its goal now reaches it at strength 1 and stays there. Loose things have the same largest speed as you, and places far outside the map no longer stop the search for solids.
  - Brought in by the fourth round: a pause while you are inside a wall paid you the push in every paused step, and used up a push that comes only once. At a very slow clock the push came in full. A push-out with a wished speed now waits for your time, and happens in part when a part of your time passes.
  - Brought in by the fourth round: above strength 1 a kick that is only a floor or ceiling did less than at strength 1 if you moved the other way faster than the limit.
  - Kicks went past their own `ceiling` above strength 1. Weak kicks went past their `total`.
  - Kicks that set a speed for a time span (`lasts`), or from a stored number that has nothing to do with your speed, swung around it above strength 1.
  - Brought in by the fourth round: writing out a neutral `world`, `bank` or `spend` in a clock rule changed how long a long step lasts.
  - `[random]` in the condition of a ground, hit or clock rule was drawn twice in a step, and the two could disagree.
  - Saved-up steps pushed a loose thing once for each step, from its old speed. When two loose things met, their order in the level decided who gave way, and momentum was lost.
  - Actions, places and stored values that another block replaces by its own went on acting at every strength below 1.
  - A count that only conditions look at counted in fractions, so a trick that needs two key presses never started at 0.999.
  - What a push-out does to the other one ignored the strength.
  - Smaller ones: speeds that were put aside counted as causes of speed; a clock rule that was not in force could hold your time; what carries you in every substep added up; the push-out of a loose thing was stronger in slow motion; a delayed slow motion did not start while time was held; a run that began in water with its time held was not in the water; a number of `rounds` without a limit could stop the page.
- Found by a sixth look. Two new reviewers, again one on time and one on strength, measured the version with the repairs above against the one before. A restart of the computer ended their work early, so we repaired what their measurements showed. All demonstrations keep their numbers at strength 1, bit by bit:
  - Brought in by the fifth round: in a world that runs faster than normal, a loose thing was pushed out of a wall too far, one that hovers swung ever higher, and a held one flew off. A wished speed now takes the longer steps of such a world into account.
  - Brought in by the fifth round: whether a kick sets a speed or multiplies your own was judged from its own block only. If another block stored your speed in the number that the kick reads, the speed doubled in every step above strength 1.
  - Brought in by the fifth round: charges that are counted up and down again counted up in whole steps and down in fractions, so two charges lasted for five uses at strength 0.25. A count that leaks away was never reached at strength 2, and a strength written on the counting rule itself did nothing.
  - Brought in by the fifth round: looking for what stored numbers read took ten times as long for each further number, if all of them read each other.
  - Brought in by the fifth round: an ordinary rule that reads a stored number found a 0 in the first step, if a weak block stands in for the rule that stores it. And a `place` rule that writes out the neutral `what: you` did not count as the same kind as one that leaves it out.
  - Older: kicks that set a speed from `[throttle]`, `[time]`, `[height]` and other readings that are not a speed still swung around it above strength 1. A floor that pushes you went past the ceiling of the same kick above strength 1. Being moved out of a wall (`result: position`) went past the way out above strength 1, and in a narrow corridor through the walls. A solid at an extremely distant place stopped the program.
- Found by a seventh look. Two more reviewers, with the same split, attacked the repairs of the sixth. We repaired what they found except for three small things (below). All demonstrations keep their numbers at strength 1 and at four other strengths, and so do 6,712 random pairs of tricks:
  - Brought in by the sixth round: a kick that reads your speed in a direction (`[along facing]`) doubled it in every step at strength 2, because such readings were missing from the list of speeds. So did your speed worked out from places, or stored under a name with odd signs. On the other hand `[wish speed]` counted as your own speed as soon as any block's `turnRate` read your speed, and so did a number into which only a loose thing or a switched-off rule stores it.
  - Brought in by the sixth round: a trick that you save as your own, press into one block or morph ran its timers and counts at the wrong pace, because its strength was then written on each rule. Such rules are now only on or off.
  - Brought in by the sixth round: the ordinary rule that stands in until a block has stored its own number acted only once, and at strength 1 not at all.
  - Older: a saved copy forgot the strength for thrown things and for what it switches off (223 of 1,424 runs differed; now none of 1,426).
  - Older: if a block brought its own timer or count, the ordinary one of the same name ran as well below strength 1, so both together were twice as fast.
  - Older: a wished speed with a clock of its own (`every`) went past its goal in a fast world and was too weak in slow motion. The same for your own longer steps (`moving`) while you hover.
  - Older: if you held something at least as heavy as you and felt the push yourself, both of you swung for ever.
  - Older: a crate that fell on your head pushed you through a floor of up to 1 m. A push out of a loose thing now stops at everything that stays where it is.
  - Older: a kick in the blast of a thrown thing was treated as one that acts in every step.
  - Left as they are: a held thing flies off if the speed of the world changes in every single step; in slow motion, or with `rounds`, the `other` one gets a push-out several times and you only once; three crates that meet in one step lose momentum.
- Found by the last audit of all texts, after `forms-corrected-2` was published: rules of a thrown thing with `on: other` also moved the one who threw it, so `other` did the same as `both`. No demonstration changes its number.

**Known gaps, not filled.** Each would need a new slider and is listed so that experiment 1 is not read as more than it is:
- Turning relative to a stream (sails, boats in a river): turns only know your own velocity.
- A rule cannot read the speed of a thing you threw, or hear that it hit something.
- Past values cover speeds, places and readings, not keys or view (delayed controls).
- A block cannot be a recording of you: the ghost you ride on is found by a rule, not drawn as a body.
- Places can be anchored to pieces that stand still, not to moving ones.
- The speed lost at a landing on a slope is always that of a full contact in the step where it is found.
- No absolute coordinates: a rule can go to a place that was set before, not to "x = 0" (found in experiment 1).
- A rule cannot put a new solid block into the world, take a thrown thing away, change the width of a body, or ignore one named solid while the body stands on another (experiment 1).
- Being lifted onto a ledge, or being squeezed from two sides, is not an event or a reading of its own.
- Cars have no separate wheels, and bodies cannot tip over: nose pitch, roll and one-wheel contacts are only imitated.
- A camera cone (things that stop when you do not look at them) and wrapped-around copies of a world cannot be written.
- Thrown things start on the line of view or above it, not to its side, so a rocket that leaves from the right shoulder starts in the middle.
- Rail pieces cannot run rules.
