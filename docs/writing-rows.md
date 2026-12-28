# Writing rows

A trick is a **block** in `data/tricks/<family>.json`: a few **rules**, each one of twelve general forms with slider values. No trick has code of its own. The full list of forms, sliders, readings, directions, events and facts is [src/forms/vocabulary.ts](../src/forms/vocabulary.ts); the format is [src/rows/schema.ts](../src/rows/schema.ts). [data/tricks/base.json](../data/tricks/base.json) and [essentials.json](../data/tricks/essentials.json) are worked examples.

## A block

```json
{
  "id": "back-hop", "name": "Back hop", "game": "Half-Life 2", "family": "Quake and Source", "badge": "source code",
  "sources": ["https://..."], "links": ["https://youtu.be/..."],
  "plain": "What happens, in one or two short sentences.",
  "how": "Which keys, when.", "why": "Why speed grows.", "note": "Limits, unknowns.",
  "units": { "w": 0.02, "t": 0.033333 }, "replaces": { "air cap": 0 },
  "rules": [ ... ], "controls": { }, "body": { }, "things": { }, "rate": 60,
  "demo": { "on": "base", "seconds": 2, "hands": { "steps": [] }, "read": "flat speed", "expect": [10, 12], "control": { "rule": 0, "set": { "push": "travel" }, "expect": [null, 8] } }
}
```

- **badge**: `source code` (numbers read in published code or a decompilation), `documented` (guides, measurements), `model` (cause or numbers unknown). `idea: true` marks inventions of this project. `typedIn: true` marks a row that simply types in the final speed; avoid it, and give it the badge `model`.
- **sources** are needed for every badge except `model`. Never invent a link: use only links that stand in `research/`.
- **plain, how, why** are shown to players. Short, everyday words, no jargon without explanation. Name keys by their letter in the default layout (`src/game/input.ts`), with the role in brackets where it helps: "press L (load)", not "press the load key"; E is `dash`, F is `use`, Q is `swap`, O is `pause`. `tests/keys.test.ts` checks that the rules, thrown things or demo hands of the card really hear every key it names, and the same for puzzle tips and signs.
- **clip**: `true` for a block that teleports the player, goes through walls, or gains something from saving and loading. Loading that only undoes a loss does not count. Runs with it have a record list of their own. A block that only moves the body by a little (a step up, a nudge out of a wall) does not get it.
- **needs**: ids of other blocks, or of pieces in `data/world/pieces.json`, without which the trick cannot work. The card shows them and offers to add what is missing.
- **units**: `w` = metres per length unit of the game, `t` = seconds per tick of the game. Then write `"4 w/t"` for 4 units per tick and `"1.5 w/t/t"` for 1.5 units per tick per tick (use `t` once per tick). Other names are allowed if they consist of letters only and are not built in; when blocks are mixed or morphed, their units get new names, so two games may both use `w`. Without units of your own use the built-in ones: `m/s`, `m/s2`, `u/s`, `u/s2`, `u` (0.025 m), `km/h`, `deg`, `ms`.
- **exclusive**: blocks with the same word replace each other. Only for things that cannot exist twice: `base` (whole walking rulesets), `body`, `style` (run styles). Everything else must stack.
- **variantOf**: id of the block that this one is a game variant of, such as the hop cap of another game. Leave it out for the main variant.
- **replaces**: factor on rules of other blocks, by tag. Blocks that replace the same tag leave each other alone, so two kinds of air control both act and only the ordinary one is silent. The default base has these tags: `ground`, `wall`, `push out`, `crouch`, `jump`, `friction`, `walk`, `air`, `air cap`, `gravity`. The default base's `air cap` limits only what its own air steering adds, so speed from other blocks survives; switch off `air`, `gravity`, `friction` or `push out` only if the trick really needs it.
- **rate**: ticks per second, only if the trick depends on it.
- **cause** and **rivals** (for tricks that gain speed, height or a way through a wall): `cause` is one of
  `one-way limit` (the limit looks at only part of your speed), `missing limit` (no limit in one direction or state), `skipped loss` (friction, wiping or a penalty is avoided, or lost speed is given back), `misdirected correction` (what is measured and where it pushes differ), `repeated bonus` (a bonus can be taken again, multiplied or stacked), `height into speed` (falling or a slope is turned into speed and kept), `uncapped push` (a blast, a solver, a mover or a held thing pushes without a limit), `stale or coarse number` (an old value, a coarse step, rounding or overflow).
  `demo.control` must set that cause to its ordinary value. `rivals` are two other explanations somebody might believe, each as one changed slider: `{ "rule": 2, "set": { "limit": 5 }, "why": "Maybe it is just the high acceleration." }`. Write them **without running them**: they are tested later, in the experiment.

## Rules

`{ "form": "kick", "when": "jump", "if": ["standing"], "axis": "up", "add": 6.8, "then": ["x:done"] }`

- **when** (default `tick`): events. `press:jump`, `release:jump`, `jump`, `takeoff`, `land`, `wall`, `ceiling`, `hit`, `stuck`, `unstuck`, `blast`, `place`, `throw`, `start:slide`, `end:slide`, `enter:water`, `leave:water`, `x:anything` (your own event). An event rule runs at once, unless it has a `slot`, `delay`, `lasts`, `early` or `late`; then it waits for its slot.
- **if**: all must hold; a list inside the list means "one of these". Facts: `standing`, `!standing`, `touching wall`, `stuck`, `crouched`, `rising`, `falling`, `keys pressed`, `anchored`, `holding`, `key:jump`, `action:slide`, `in:water`, `on:ice`. How deep you are in: `"[share in:water] > 0.5"`. Comparisons: `"[flat speed] > 200 u/s"`.
- **slot**: order inside a tick is input, timers, blast, stuck, ground, jump, state, friction, accelerate, force, before move, move, hit, after move, late force, landing, end. Every form has a natural slot already.
- **early / late**: a press this much too early still counts (buffer); the conditions may have ended this long ago (coyote time).
- **cooldown, uses + refill, every** (own clock), **delay, lasts, spread**, **strength**, **then** (raises events).
- Numbers may be formulas: `"min([wish speed], 30 u/s)"`, `"if([key:sprint], 10, 7)"`, `"curve([speed], 0, 1, 20, 0.2)"`, `"[mem:charge] * 2"`, `"[since:land] < 80 ms"`, `past([speed], 1)`, `mean([speed], 1)`. `"none"` and `"-none"` are plus and minus infinity.
- Directions: names (`up`, `down`, `view`, `facing`, `side`, `keys`, `travel`, `motion`, `beside travel`, `normal`, `wall`, `along wall`, `downhill`, `slope travel`, `anchor`, `around anchor`, `blast`, `giver`, `wind`, `old motion`, `exit`), `-` flips; or `{ "vec": [0, 0, -1] }`, `{ "of": "travel", "rotate": "90 deg" }`, `{ "of": "view", "flat": true }`, `{ "blend": [["wall", 1], ["up", 0.5]] }`, `{ "past": "motion", "ago": 0.5 }`.

## The forms in one line each

| Form | Natural use |
|---|---|
| `pull` | friction (`limit` 0, `shareAbove`), engine (`baseBelow`), limiter (`baseAbove: "none"`), with `measure` = which part of the speed is compared and `push` = where the correction goes |
| `kick` | one-time change: `axis`, `keep` x old + `add`, `floor`, `ceiling`; several directions in `parts` |
| `turn` | steering without loss: `toward`, `share` or `rate`, `goalLength` |
| `memory` | named number: `set`, `add`, `keep`, `fill` and `leak` per second, `smallest`, `largest`; read as `[mem:name]` |
| `blast` | explosion; belongs into the `rules` of a thrown thing |
| `spring` | push out of solids (`target: overlap`), ropes (`anchor`), hover (`height`), rails (`path`) |
| `carry` | take on the motion of ground, zone, touched, held, wind |
| `ground` | when you count as standing |
| `hit` | what walls and floors do: `bounce`, `givenBack`, `lossAlong`, `stepUp`, `collide` |
| `action` | slide, dash, held: `name`, `longest`, `mutes` by tag, `height`, `standing`; end with `"end": true` |
| `clock` | tick rate, substeps, time factors, rounding, wrap-round |
| `place` | move to a place: `offset`, `search`, `exit`, `anchor`, `thrown`, `aim`; with `what` it sets the anchor of a rope, a saved spot, or grabs a loose thing |

Ground, hit and clock rules are settings: later ones win, slider by slider.

**Bodies that store one signed speed** (many console platformers, cars on rails): put `"body": { "stores": "drive" }` in the block and use `"measure": "drive"` in pulls and `[drive]` in formulas. `-` values mean backwards. A kick on `drive` is `"axis": "facing"`.

**Vehicles** are the same upright body with a facing: `controls` with `"faces": "steering", "turnRate": ...`; the engine is a pull along `facing`; tyre grip is a pull of the `side` speed to 0.

**Thrown things** (`things`): `speed`, `up`, `inherits`, `aim`, `from` (share of body height), `gravity` (m/s2), `bounce`, `fuse`, `arm`, `goesOff` (`contact`, `rest`, `fuse`, `button`), `sticks`, `most`, `reach`, `size`, `look`, `rules`. A rule throws one with `"then": ["throw:rocket"]` and sets them off with `"then": ["x:fire rocket"]`.

**Ropes and hooks**: `{ "form": "place", "when": "press:use", "what": "anchor", "to": "aim", "furthest": 60 }` sets the anchor, `"when": "release:use", "to": "nowhere"` lets go, and a `spring` with `target: anchor`, `acts: "too far"` pulls. **Grabbing**: `what: "held thing"` with `to: "aim"`, then a `spring` with `target: held`.

**Being in water, on a ladder, in a slide**: start an `action` while the condition holds and let it mute the usual rules by tag, for example `{ "form": "action", "if": ["in:water"], "name": "swim", "mutes": { "gravity": 0, "air": 0 } }` plus an `end` rule on `leave:water`.

**Being stuck**: a body that overlaps a solid is `stuck`. The default base pushes it out at once (tag `push out`). Without that rule it can move freely inside the solid; `{ "form": "hit", "whenStuck": 0 }` holds it, as many engines do.

**Saving, loading, pausing**: the keys `load` (save and load at once) and `pause` (held = paused) raise the events `load`, `pause` and `resume`; rules decide what goes wrong then.

**Crouching in the air** pulls the feet up on the default base (`headStays` 1), which moves a body that starts inside a floor.

**2D games** use `"body": { "lock": "sideways" }`: movement stays in the plane of the picture, right is +x.

**Two things at once**: a body has one action at a time, and the one with the higher `priority` wins. `"beside": true` starts an action that runs next to it, for buffs and shields: only its `mutes` count, and mutes of actions that run together multiply.

**Rails** (`target: path`, `result: position`): getting on turns all your speed along the rail. After that only the part along the piece you were on counts, so heights pay as on a slope without friction and bends are free. You leave at its ends.

**Things worth knowing**
- `[gravity]` is the sum of all active pulls tagged `gravity`. `[drop ahead:0.5]` is the depth of the floor half a metre ahead along your motion, at most 5.
- A memory starts at 0 and may not go below `smallest`, which is 0 unless you set it. Write `"smallest": "-none"` for numbers with a sign.
- On the default base, small upward pushes add up while you stand, until they pass the lift-off speed (3.5 m/s). That is why jetpacks and hovers can lift you gently.
- `then` fires whenever the rule ran, even if the form found nothing to change.
- `prestep` of a thrown thing is flown, not skipped: a wall in between stops it.
- `relativeTo` of a pull measures your speed against something that moves: `ground`, `touched`, `held`, `wind` or `giver`. A direction works too and counts as a speed of 1 m/s, scaled by `relativeScale`.
- `on` (`self`, `other`, `both`) works only in the rules of a thrown thing: it says whom the rule moves when the thing goes off. That is you, who threw it (`self`, the default), everybody else (`other`), or both.
- Every body has a clock of its own. Slow motion with `world` below 1 slows loose things and their times. Saved-up steps (`bank`) hold back yours. Times in your rules count on your clock. Only the time spans (`lasts`) of clock rules that set `world`, `bank`, `spend` or `hold` count on the clock of the world, because a rule that holds your time could otherwise never end. So do `[time]` and `[since:...]` where they decide about `world`, `bank`, `spend` or `hold`, but not where they decide about `moving`. While steps are saved the two clocks differ by the saved time; `lasts` is the safe choice. A clock rule that sets both kinds of sliders is compiled as two rules, one for each clock.
- A push out of a wall with a wished speed is your own motion. It waits while your time stands still, is not used up by that, and happens in part in a step in which only a part of your time passes.
- Two loose things that meet share the push by their masses. You stop at a loose thing as at a wall and pass on your share, as in most games with crates.
- Strength k above 1 goes on in equal steps when something grows (a factor of 2 becomes 3 at k = 2) and in equal shares when it shrinks (a half becomes a quarter), so kicks, blasts, memories and settings that take something away never turn it round. It is the outcome that counts: a kick that leaves your speed as it is does so at every strength, whatever its `keep` and `add` say. No kick goes past its own `floor` or `ceiling`, and one that is only such a limit never cuts below it. Only where the limit itself is the push ("at least 5 m/s upwards") it takes you k times as far, but not past the limit on the other side. A kick that sets your speed anew in every step or for a time span (`keep: 0`, and an `add` that does not depend on your speed) holds k times that speed. An `add` depends on your speed if it reads it, also in a direction (`[along facing]`), through a stored number, or as a change of place per `[dt]`. A kick in the blast of a thrown thing comes once and does not count here. So a kick that brakes you to a set speed in every step brakes less at k = 2: it holds twice that speed. A kick with a negative `keep` does turn you round, and at k = 2 twice as hard. A pull is different: its strength multiplies the change of each step. With a limit of 0 it stops you, and with `baseAbove: none` and `push: travel` it can push you past zero.
- Two rules that undo each other (one makes you 1.277 times as fast for the move, another takes that back) cancel only at strength 1. At other strengths a rest stays in every step and piles up: *Zigzag* goes from 8 to over 40 m/s at strength 0.5. Where you can, let a trick move you without touching your speed (`carry` with `as: moves you`).
- A spring whose `result` is a place or a speed is at its goal at strength 1. More strength changes nothing, because going past the goal and back would swing. The one exception is being squeezed out of a wall (`target: overlap`) with `result: speed`: there more strength is more speed, because the speed is what you keep. With `result: position` you are outside at strength 1 and stay there. In both cases the push on the `other` one grows with the strength. If you hold something and feel the push yourself (`other`), each of you does a share of the way, by your masses.
- `controls`, `body` and `rate` of a block act fully at every strength above 0. So does an on/off rule (`action`, `place`, a memory that is `set`). If another block turns its tag down and brings its own rule of the same kind and name, it goes altogether. Only an ordinary number that is `set` goes later, at every strength: when the block has stored its own. Until then it keeps other ordinary rules that read it from finding a 0.
- Settings on the way between two directions (`upward`, `oldWay`, `alongNormal`, `steepest`) and shares of a turn stop at 1, the second direction.
- A memory that is `set` is set at every strength above 0, because half of a moment or of a yes would mean something else. If the same block lets this number run down with `leak` or with `add: -1`, it is a timer or a count, and keeps its pace at every strength. So does everything that changes a number which the block counts by `add: 1` or `add: -1` and reads in conditions only ("after the second key press", "while a charge is left"). A `strength` on such a rule itself switches it on or off and nothing else. All other `add`, `keep`, `fill` and `leak` grow and shrink with the strength.
- A `ground`, `hit` or `clock` rule that an event starts needs `lasts`. Without it the rule would never count, so the checker refuses it.
- Above strength 1 a block that replaces a rule makes its own version stronger; the replaced rule stays off. So the style *Low gravity* at strength 2 has twice its low gravity, which is the ordinary one again.
- A block that turns a tag down and brings its own jump switches off the ordinary jump at every strength above 0. Two jumps cannot share one take-off.
- An action of N steps ends in the slot `timers`, N steps after the step in which it began. Slots before the one that started it miss the first of these steps, so they see it N - 1 times. Only `input`, which comes before `timers`, sees it once more at the end.

**Levels that teach**: a zone may carry `hint` (text while you are inside), `gives` and `takes` (blocks), `tune` (one slider under the mouse wheel, with `best` for the solver) and `hidden` (not drawn). See `tools/levels/first-run.mjs`.

## Demo: the proof

`on` = the base block, `with` = further blocks, `body` = a file in `data/bodies`, `room` = `flat`, `air` (4 km up), `corridor` (3 m wide), `slope` (20 degrees down along -z), or your own `{ "pieces": [...], "spawn": [x, y, z] }`. `start` = `speed` (along the view, -z at yaw 0), `up`, `yaw`, `at`, `face`. Pieces: `{ "at": [x, y, z], "size": [w, h, l], "shape": "box|wedge|roof|stairs|loop|halfpipe|tube|curve|rail", "yaw", "pitch", "roll", "tags", "friction", "zone", "rules", "motion", "loose", "exit", "kind" }`; `at` is the middle.

`hands.steps`: each step has `hold`, `tap` + `tapEvery` (ticks between pressing and letting go, so a new press comes every 2 × `tapEvery` ticks), `when: [{ "if": "standing", "hold": ["jump"] }]`, `view` (a direction), `turn` (radians per tick, formula allowed), `pitch`, `seek` (try view turns one tick ahead), and ends after `for` seconds or `until` a condition. `loop` = the step to return to.

`read` = a reading (default `flat speed`), `take` = `end`, `most` or `least`, `expect` = [lowest, highest] in SI units, `null` = open. **`control`** changes the one slider that the explanation blames and must remove the effect. `"rule": 2` is the third rule of the block, `"rule": "rocket.0"` the first rule of its thing `rocket`; `null` as a value takes a slider back to neutral. `"off": true` (the whole block off) is only for blocks without a cause: experiment 2 needs a named slider.

Rules for honest demos:
1. The expected range comes from the source (a number in `research/`), worked out **before** looking at the result. If nothing is published, say so in `note` and give a wide range that still separates it from the control.
2. Never tune a slider away from its sourced value to hit the range. If it does not come out, the rows are wrong or the framework lacks something: say so.
3. Do not type in the final speed.

## Try it

```
npx tsx tools/try.ts <file>                      all blocks of data/tricks/<file>.json
npx tsx tools/try.ts <file> <id> --trace         tick by tick
npx tsx tools/try.ts <file> <id> --read "height" --set 0.push=travel
```

## Traps

- `standing` is false in the first tick, so an `until` on it ends at once.
- `anchored` stays true after you leave a rail. Test `[distance]` as well.
- `past([climb], x)` mixes the old speed with the ground of now, so it cannot see a bend. Use `[up speed]`.
- A cooldown exactly as long as your tap rhythm can miss a press.
- A thing that sticks cannot start its fuse on contact.
- "A wall is near but not touched" has no reading. Use the contact together with `early`.
- A body that stores its speed as `drive` can only slide sideways by turning.
