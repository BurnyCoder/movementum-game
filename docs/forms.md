# The twelve forms and all their sliders

This page is written by `npm run docs` from [src/forms/vocabulary.ts](../src/forms/vocabulary.ts). How to write a trick with them: [writing-rows.md](writing-rows.md). What was added since the first version: [forms-changelog.md](forms-changelog.md).

A slider that is left out does nothing. Numbers may be formulas such as `"min([wish speed], 30 u/s)"`.

## Settings that every rule has

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `when` | list | `tick` | The event that starts the rule. "tick" means every step. |
| `if` | list | left out | Conditions that must all hold. A list inside the list means "one of these". |
| `slot` | list | left out | Where in the tick the rule runs. Several slots are allowed. |
| `tag` | text | left out | What part this rule plays (friction, gravity, limit ...), so that an action can mute it. |
| `strength` | number, × | `1` | 0 is off, 1 is the original, more exaggerates as far as it can. What kicks, blasts, memories and settings take away goes on by equal shares. A pull does more of the same in each step and can stop you. Actions, places, choices, stored numbers that are set, timers and limits that are normally "none" are only on or off: any strength above 0 is the original. |
| `delay` | number, s | `0` | Wait this long after the event. |
| `lasts` | number, s | `0` | Keep running this long after the event instead of once. |
| `spread` | number, s | `0` | Pay the change out over this long instead of at once. |
| `early` | number, s | `0` | An event this much too early still counts once the conditions hold. |
| `late` | number, s | `0` | The conditions may have ended this long ago. |
| `cooldown` | number, s | `0` | Shortest time between two uses. |
| `uses` | number | left out | How often it may run before it is refilled. |
| `refill` | list | left out | Events that give the uses back. |
| `reset` | list | left out | Events that end the cooldown. |
| `every` | number, s | `0` | Run only this often, on its own clock. |
| `repeat` | number | `1` | Uses per tick. |
| `keepIf` | list | left out | Keep the change only if this quantity went up or down. |
| `then` | list | left out | Events this rule raises after it ran. |
| `each` | `tick`, `substep` | `tick` | Run once per tick, or once per collision substep. |
| `clock` | `time`, `tick` | `time` | Amounts are per second, or a fixed amount per use. |
| `on` | `self`, `other`, `both` | `self` | Only for the rules of thrown things: whom it moves when it goes off. You, everybody else, or both. |

Moments inside one tick, in order: `input`, `timers`, `blast`, `stuck`, `ground`, `jump`, `state`, `friction`, `accelerate`, `force`, `before move`, `move`, `hit`, `after move`, `late force`, `landing`, `end`.

## Pull toward a speed (`pull`)

Speed limit, friction and engine in one. A limit of 0 is friction; no limit is an engine. Used by 335 of 725 blocks.

Formula: gap = limit - measured speed; change = min(largest, (base + share x gap + drag x gap^2) x time), at most reach x gap; base and share differ above and below the limit

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `measure` | direction | `flat` | Which part of your speed is compared with the limit: flat, total, or along a direction. |
| `limit` | number, m/s | left out | The speed it pulls toward. Empty means no limit. |
| `push` | direction | left out | Direction of the correction. Empty means the measured direction. |
| `baseBelow` | number, m/s² | `0` | Push while below the limit. |
| `baseAbove` | number, m/s² | `0` | Correction while above the limit. |
| `shareBelow` | number, per s | `0` | Extra push per missing metre per second. |
| `shareAbove` | number, per s | `0` | Extra correction per metre per second too fast. |
| `drag` | number, per m | `0` | Correction that grows with the square of the speed. |
| `lowest` | number, m/s | `0` | Speeds under this count as this, so that things come to rest. |
| `largest` | number, m/s | `none` | Largest change per use. |
| `reach` | number, × | `1` | How far it may go toward the limit. More than 1 overshoots. |
| `sideways` | number, × | `0` | How much of the speed crosswise to the measured direction is corrected as well. |
| `relativeTo` | direction | left out | Measure speed against this moving thing instead of the world (ground, touched, held, wind, giver), or against a direction. |
| `relativeScale` | number, × | `1` | Multiple of that thing's speed. For a direction it is the speed itself. |
| `verticalCounts` | number, × | `1` | How much of your up and down speed is measured. |
| `verticalChanges` | number, × | `1` | How much of the correction reaches your up and down speed. |
| `test` | `from here on`, `only exactly here` | `from here on` | Whether the limit stops you beyond it, or only when hit exactly. |
| `stopBelow` | number, m/s | `0` | Slower than this becomes a full stop. |
| `wholeShrinks` | flag | `false` | A loss shrinks your whole speed by the same share, up and down included, even if only the flat part is measured. |
| `eachAxis` | flag | `false` | Every direction of the world is handled on its own, as if they were separate speeds. |

## Kick (`kick`)

A change at one moment: keep part of the old speed, add some, hold it between a floor and a ceiling. Used by 344 of 725 blocks.

Formula: for each direction: new = clamp(keep x old + add, floor, ceiling)

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `parts` | list | left out | One entry per direction: axis, keep, add, floor, ceiling. |
| `axis` | direction | `up` | Direction of a single-part kick. |
| `keep` | number, × | `1` | Share of the old speed that stays. |
| `add` | number, m/s | `0` | Speed added. |
| `floor` | number, m/s | `-none` | At least this fast afterwards. |
| `ceiling` | number, m/s | `none` | At most this fast afterwards. |
| `largest` | number, m/s | `none` | Largest change per use. |
| `total` | number, m/s | `none` | Total speed may not end above this. |
| `other` | number, × | `0` | Share of the opposite kick the other body feels. |

## Turn (`turn`)

Steer without paying speed. Used by 38 of 725 blocks.

Formula: goal = blend of your motion and the new direction; move toward it by at most the largest change

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `what` | `velocity`, `facing` | `velocity` | What turns. |
| `toward` | direction | `keys` | Where to turn to. |
| `share` | number, × | `0` | Share of the way per use. |
| `rate` | number, rad/s | `0` | Turn speed. Can be a curve of your speed. |
| `push` | number, m/s | `0` | Sideways push that is then stretched back to the old speed. |
| `goalLength` | number, × | `0` | 0 cuts the corner, 1 stretches the goal back to your old speed. |
| `largest` | number, m/s | `none` | Largest change per use. |
| `lowestKept` | number, × | `0` | At least this share of the old speed stays. |
| `highestKept` | number, × | `none` | At most this share of the old speed stays. |
| `vertical` | flag | `false` | Turn up and down speed too. |

## Memory (`memory`)

A stored number: charge, timer, buff or leftover. Used by 278 of 725 blocks.

Formula: value = clamp(keep x value + add + (fill - leak - leakShare x value) x time, smallest, largest)

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `name` | text | left out | Which stored value this is. |
| `set` | number | left out | Replace the value with this. |
| `keep` | number, × | `1` | Share of the old value that stays. |
| `add` | number | `0` | Added once per use. |
| `fill` | number | `0` | Added per second. |
| `leak` | number | `0` | Taken away per second, never past the smallest value. |
| `leakShare` | number, per s | `0` | Share that leaks away per second. |
| `smallest` | number | `0` | Lower end. |
| `largest` | number | `none` | Upper end. |
| `beyond` | `stop`, `wrap` | `stop` | What happens past the ends: stop there, or wrap round like an old counter. |
| `grid` | number | `0` | The value is rounded to steps of this size. |

## Blast (`blast`)

An explosion or hit that pushes away from a point. Used by 69 of 725 blocks.

Formula: push = direction x min(largest, damage(distance) x push per point x size factor) x after

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `damage` | number | `0` | Damage points at the centre. |
| `falloff` | list | left out | Share of the damage over distance, as points of a curve from 0 to 1 of the reach. |
| `reach` | number, m | `0` | How far it reaches. |
| `measuredTo` | `nearest of feet and centre`, `centre`, `feet`, `your surface` | `nearest of feet and centre` | Which point of you the distance is measured to. |
| `aimedFrom` | `lifted point`, `where it hit` | `lifted point` | Where the push comes from if the blast was lifted off the surface. |
| `walls` | `do not matter`, `block it` | `do not matter` | Whether a wall between you and the blast protects you. |
| `reachTo` | `the same point`, `your surface` | `the same point` | What must be within reach: that same point, or any part of your body. |
| `aimOffset` | number, m | `0` | The push is aimed this far above your centre. |
| `lift` | number, m | `0` | The blast point is pulled off the surface by this. |
| `perPoint` | number, m/s | `0` | Speed per damage point. May differ on the ground and in the air. |
| `sizePower` | number, × | `0` | How much harder a smaller body is thrown. |
| `smallest` | number, m/s | `0` | Smallest push. |
| `largest` | number, m/s | `none` | Largest push. |
| `largestUp` | number, m/s | `none` | Largest upward part. |
| `after` | number, × | `1` | Factor applied after the limits. |
| `keep` | number, × | `1` | Share of your old speed that stays. |

## Spring and push-out (`spring`)

Pull or push toward a point, a height or a surface: ropes, hover, suspension, being squeezed out of a wall. Used by 99 of 725 blocks.

Formula: stretch = distance - rest; force = stiffness x stretch^power - damping x speed, or speed = share x stretch / time

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `target` | `overlap`, `anchor`, `height`, `path`, `tilt`, `held` | `overlap` | What it works on: depth inside a solid, a point, height above ground, a rail, your tilt, or the thing you hold. |
| `rest` | number, m | `0` | Length or height at which it does nothing. |
| `acts` | `both`, `too far`, `too close` | `both` | When it acts. |
| `direction` | direction | left out | Direction of the push. Empty means toward the target or out of the solid. |
| `result` | `force`, `speed`, `position` | `force` | What it changes. |
| `stiffness` | number | `0` | Push per metre of stretch. |
| `power` | number, × | `1` | Curve of the spring; 1 is an ordinary one. |
| `damping` | number, per s | `0` | Loss while it moves. |
| `factor` | number, × | `1` | Extra factor, for example a curve of speed. |
| `share` | number, × | `0` | Share of the overlap turned into speed per tick. |
| `dead` | number, m | `0` | Stretch that is ignored. |
| `largest` | number, m/s | `none` | Largest speed it may give. |
| `keep` | number, × | `1` | Share of that speed you keep afterwards. |
| `other` | number, × | `0` | Share of the push the other side feels. |
| `sum` | number, × | `0` | 0 uses only the deepest overlap, 1 adds all of them. |
| `rounds` | number | `1` | Overlaps are looked for and solved this many times per use, so that one wall can push you into the next. |
| `snapTo` | `nearest way out`, `grid line ahead` | `nearest way out` | Which way a push-out goes. |
| `grid` | number, m | `0` | Tile size for "grid line ahead". |
| `letsGoAt` | number, m | `none` | It breaks beyond this stretch. |

## Carried along (`carry`)

Take on something else's motion: conveyors, lifts, wind, push zones, a moving wall. Used by 21 of 725 blocks.

Formula: for each direction: change = share x min(cap, giver's speed - already x your speed)

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `giver` | `ground`, `zone`, `touched`, `held`, `trail`, `wind` | `ground` | Whose motion you take on. |
| `sideways` | number, × | `0` | Share of its sideways speed. |
| `up` | number, × | `0` | Share of its upward speed. |
| `down` | number, × | `0` | Share of its downward speed. |
| `capSideways` | number, m/s | `none` | Largest sideways speed taken. |
| `capUp` | number, m/s | `none` | Largest upward speed taken. |
| `already` | number, × | `0` | Leave out the part you already have. |
| `as` | `moves you`, `your speed` | `moves you` | It only moves you while it lasts, or it becomes your own speed. |
| `remembered` | number, s | `0` | Still counts this long after contact. |

## Ground check (`ground`)

When you count as standing. Used by 86 of 725 blocks.

Formula: standing = floor within the probe, slope not too steep, not moving away faster than the lift-off speed

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `probe` | number, m | `0` | How far below you floor still counts. |
| `steepest` | number, × | `0.7` | Smallest upward part of the floor normal that you can stand on (1 is flat). |
| `liftOff` | number, m/s | `none` | Moving away faster than this means you are not standing. |
| `alongNormal` | number, × | `0` | Lift-off is measured straight up (0) or along the floor normal (1). |
| `snapDown` | number, m | `0` | Pulled down onto floor this close. |
| `snapUp` | number, m | `0` | Lifted onto floor this far above your feet. |
| `wipeUp` | flag | `false` | Standing sets your up and down speed to zero. |
| `counts` | `as measured`, `always`, `never` | `as measured` | Force the answer. |

## Hit response (`hit`)

What a wall, floor or ceiling does to your speed. Used by 102 of 725 blocks.

Formula: v = v - bounce x (part into the surface); then part of the lost speed is given back along the surface

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `where` | `any`, `floor`, `wall`, `ceiling` | `any` | Which surfaces these values are for. |
| `bounce` | number, × | `1` | 1 slides along the surface, 2 bounces fully. |
| `upward` | number, × | `0` | Direction of the bounce, from surface normal (0) to straight up (1). |
| `lossAlong` | number, × | `0` | Speed lost along the surface, per unit of approach speed. |
| `givenBack` | number, × | `0` | Share of the lost speed that comes back along the surface. |
| `oldWay` | number, × | `0` | 1 gives it back in the old direction instead of along the surface. |
| `readBack` | number, × | `0` | Stored speed is replaced by the distance really moved. |
| `blocked` | `slide`, `stay` | `slide` | A blocked step slides on, or leaves you where you were. |
| `slideUses` | `rest of the step`, `whole step`, `whole tick` | `rest of the step` | How much time a slide may use: what is left of the step, the whole step again, or the whole tick, however small the steps are. |
| `stepUp` | number, m | `0` | Ledges this high are climbed without a jump. |
| `edgeDrop` | number, m | `none` | A step that would leave no floor within this distance under your feet is refused. |
| `restStill` | flag | `false` | No move at all while standing without flat speed. |
| `whenStuck` | number, × | `1` | Share of your speed kept while you are stuck inside a solid. |
| `collide` | `along the path`, `end point only`, `nothing` | `along the path` | Whether collision looks along the way, only where you end up, or not at all. |
| `uphill` | `flat speed kept`, `total speed kept` | `flat speed kept` | What a body that moved level keeps when it starts to climb a slope: walkers add the upward part, wheels turn their speed. |

## Action (`action`)

What your body is doing: a slide, a dash, a shield, being held in a wall. Used by 223 of 725 blocks.

Formula: enter on an event; while active other rules are scaled, your shape changes and standing may be forced

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `name` | text | left out | Name of the action. Other rules can ask for it. |
| `end` | flag | `false` | This rule ends the action instead of starting it. |
| `again` | `ignored`, `start over` | `ignored` | What happens if it is started while it already runs: nothing, or its time starts again. |
| `longest` | number, s | `none` | Ends by itself after this long. |
| `shortest` | number, s | `0` | Cannot be ended or replaced before this. |
| `priority` | number | `0` | A running action with a higher number cannot be replaced. |
| `mutes` | map | left out | Factor per rule tag while it lasts: 0 switches those rules off. A formula is read again every tick, so rules can fade back in. |
| `standing` | `as measured`, `always`, `never` | `as measured` | Force the ground check while it lasts. |
| `height` | number, × | `1` | Body height while it lasts. |
| `headStays` | number, × | `0` | In the air: 0 keeps your feet in place, 1 keeps your head in place. |
| `beside` | flag | `false` | Runs next to other actions instead of taking their place. Only its mutes count then. |

## Clock and number grid (`clock`)

How often the game thinks and how coarsely it stores numbers. Used by 50 of 725 blocks.

Formula: substeps = max(fixed, floor(travel / largest travel) + 1); stored = round(value / grid) x grid

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `rate` | number | left out | Ticks per second. A fixed number for the whole run; the last block that sets it wins. |
| `substeps` | number | `1` | Collision steps per tick. |
| `travel` | number, m | `none` | Largest distance per substep. |
| `world` | number, × | `1` | Speed of time for everything else. Several of these multiply. |
| `moving` | number, × | `1` | Speed of time for your movement. Several of these multiply. |
| `gridSpeed` | number, m/s | `0` | Your speed is rounded to steps of this size. |
| `gridWay` | `nearest`, `toward zero` | `nearest` | How speed is rounded: to the nearest step, or by cutting off the rest. |
| `gridPlace` | number, m | `0` | Your position is rounded to steps of this size. |
| `largestSpeed` | number, m/s | `none` | Largest speed the number can hold. |
| `beyond` | `stop`, `wrap` | `stop` | What happens past the largest speed. |
| `bank` | number | `0` | Unused ticks that may be saved up. |
| `spend` | number | `1` | Most ticks used at once. |
| `hold` | list | left out | Conditions under which time is saved instead of used. |

## Move to a place (`place`)

Be somewhere else in one step: portals, respawns, being pushed through a floor. Used by 62 of 725 blocks.

Formula: position = target + offset, or the first free spot of a search; v = keep x v, turned with the exit

| Slider | Takes | Does nothing at | Meaning |
| --- | --- | --- | --- |
| `what` | `you`, `anchor`, `saved place`, `held thing` | `you` | What is put there: you, the anchor of a rope, a remembered spot, or a loose thing you grab. |
| `to` | `here`, `last place`, `exit`, `anchor`, `saved`, `search`, `thrown`, `aim`, `nowhere` | `here` | Where to. "aim" is the first surface in the given direction; "nowhere" lets go. |
| `direction` | direction | `view` | Direction of "aim". |
| `offset` | list | left out | Extra distance, as a direction and a length. |
| `search` | list | left out | Directions to try, in order. |
| `step` | number, m | `0.025` | Step size of the search. |
| `furthest` | number, m | `0` | How far each direction is searched, or how far the aim reaches. |
| `onFail` | `go back`, `stay there` | `go back` | If nowhere is free: be where you were, or stay where the last direction ended. |
| `keep` | number, × | `1` | Share of your speed that stays. |
| `turned` | number, × | `0` | 1 turns your speed with the exit. |
| `smallest` | number, m/s | `0` | Leave at least this fast. |
| `largest` | number, m/s | `none` | Leave at most this fast. |
| `throughFor` | number, s | `0` | Solids are ignored this long. |
| `through` | `everything`, `what you touch` | `everything` | Which solids are ignored: all, or only the one you stand on or touch. |
| `give` | `nothing`, `swap`, `take its speed` | `nothing` | With a thrown thing: just go there, swap places, or take over its speed. |

## Readings

A slider can read any of these with square brackets, for example `[flat speed]`.

| Word | Meaning |
| --- | --- |
| `speed` | total speed |
| `flat speed` | speed without the up and down part |
| `up speed` | upward speed, negative while falling |
| `fall speed` | downward speed, 0 while rising |
| `drive` | signed speed along your facing, for bodies that store it as one number |
| `wish speed` | speed your keys ask for |
| `push so far` | change along your motion that this tick has made already |
| `impact speed` | speed into the surface at the last hit |
| `lost speed` | speed taken away by the last hit |
| `real speed` | distance really moved in the last tick, per second |
| `speed before` | total speed at the start of the tick |
| `flat speed before` | flat speed at the start of the tick |
| `giver speed` | speed of the thing you stand on or touch |
| `gravity` | pull of all gravity rules here |
| `dt` | length of this step |
| `time` | time since the start |
| `air time` | time since you last stood |
| `ground time` | time since you landed |
| `stuck time` | time spent stuck inside a solid |
| `height` | height of your feet |
| `above ground` | distance from your feet to the floor |
| `fallen` | height lost since the highest point of this flight |
| `depth` | how deep you overlap a solid |
| `distance` | distance to the anchor point |
| `travelled` | distance moved since the start |
| `body height` | height of your body now |
| `slope` | upward part of the surface normal, 1 is flat |
| `climb` | how steeply your motion goes up the slope, negative downhill |
| `support` | share of your foot that is on the ground |
| `surface friction` | friction of the surface under you |
| `mass` | your mass |
| `ledge` | height above your feet of the ledge right in front of you, up to 3 m; 0 if there is none or no room on it |
| `contacts` | surfaces touched in the last step |
| `view to travel` | angle between view and motion |
| `keys to travel` | angle between pressed direction and motion |
| `keys to facing` | angle between the pressed direction and where your body faces |
| `view to wall` | angle between view and the way into the wall |
| `view pitch` | how far up you look |
| `slip` | angle between facing and motion |
| `turn rate` | how fast your view turns |
| `steer` | left and right input, -1 to 1 |
| `throttle` | forward and back input, -1 to 1 |
| `keys held` | how many direction keys are held |
| `blast distance` | distance to the blast point |
| `random` | repeatable random number from 0 to 1 |

## Directions

| Word | Meaning |
| --- | --- |
| `up` | straight up |
| `down` | straight down |
| `view` | where you look, up and down included |
| `facing` | where your body points, flat |
| `side` | to the right of your body |
| `keys` | the direction your keys ask for |
| `travel` | your flat motion |
| `motion` | your motion, up and down included |
| `beside travel` | square to your flat motion, to the left |
| `normal` | away from the surface you stand on or touched last |
| `wall` | away from the wall, flat |
| `along wall` | along the wall, the way you move |
| `downhill` | down the slope under you |
| `slope travel` | your motion laid onto the slope under you |
| `anchor` | toward the anchor point |
| `around anchor` | square to the line to the anchor, flat |
| `blast` | away from the blast point |
| `giver` | the way the thing you touch moves |
| `wind` | the way the wind blows |
| `old motion` | your motion at the start of this step |
| `exit` | out of the exit |
| `gravity` | the way gravity pulls |

## Events

| Word | Meaning |
| --- | --- |
| `tick` | every step |
| `jump` | a jump rule ran |
| `takeoff` | you stopped standing |
| `land` | you started standing |
| `wall` | you touched a wall |
| `ceiling` | you touched a ceiling |
| `hit` | you touched anything |
| `stuck` | you are inside a solid |
| `unstuck` | you got free |
| `blast` | a blast reached you |
| `place` | you were moved to a place |
| `throw` | you threw something |
| `pause` | the game was paused |
| `resume` | the game went on |
| `load` | a saved state was loaded |

## Conditions

| Word | Meaning |
| --- | --- |
| `standing` | you count as standing |
| `touching wall` | a wall was touched in the last step |
| `touching ceiling` | a ceiling was touched in the last step |
| `stuck` | you overlap a solid |
| `crouched` | your body is lowered |
| `holding` | you hold something |
| `moving` | you move at all |
| `rising` | you move up |
| `falling` | you move down |
| `keys pressed` | any direction key is held |
| `anchored` | an anchor point is set |

## Keys

`forward`, `back`, `left`, `right`, `jump`, `crouch`, `sprint`, `dash`, `fire`, `alt`, `use`, `swap`, `load`, `pause`
