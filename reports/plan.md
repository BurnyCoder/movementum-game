# Plan

This is the plan the project follows, approved on 2026-12-24. Progress is in [progress.md](progress.md). Changes since then:

| Change | Reason |
|---|---|
| The repository is called `movementum-game` | It was renamed after the first push |
| Cars, karts and planes are the same upright box as a person, with a facing and a stored tilt, instead of box bodies with spin | One body type lets every trick run on every body; wheel contacts become events of the whole body |
| Every trick carries a control that is run while building | Keeps rows honest; the experiment tests the rival explanations, which nobody has run yet |
| Experiments changed as listed in [preregistration.md](preregistration.md) | Advice of the methods review |
| The repetition of experiments 2 to 4 with the corrected tricks is postponed. Paper, README and website report the first run and say that it tested a version with errors | Decision of the project owner on 2026-12-25, before the result of experiment 3 was looked at |
| Not every researched trick is in the game: <!-- val project.catalogue entries not built -->12<!-- /val --> of the <!-- val project.catalogue entries -->361<!-- /val --> catalogue entries and <!-- val project.web finds not built -->50<!-- /val --> of the <!-- val project.web finds -->240<!-- /val --> later web finds were not built | For some no source gives the cause or the numbers, others need something that the forms cannot say. [coverage.json](../research/coverage.json) has the reason for each |
| Crysis, Doom Eternal, Fallen Times, Dark Messiah and Bloodthief have no walking rules of their own. Their tricks run on the walking rules of Movementum itself ("Comfortable walking"), and the card says so | Our research holds no walking numbers for them; of Crysis we read only the movement in the air. Invented numbers would look like facts |
| Portal's Ahop ruleset is no block of its own | `back-hop-portal` on Portal's walking rules has its hop rule and its limit in the air |
| Training aids are code and not rows. Strafe sync, an energy speedometer and a ring for the blast radius were not built | The aids for view and landing copy the running game and look ahead with all rules that are on. A single rule cannot do that |
| Windows for early and late presses start at the values of the game, not wide | The sliders `early` and `late` can widen them, and time can be slowed |
| No tank as a body | The two tank tricks run on the car. A tank that turns by its two tracks was not built |
| Trick Surf is a timed course without recorded sequences of ramps | Such a list is a game mode of its own and not a movement rule |
| The speed parcel has a practice room, but no puzzle | It only carries speed past an obstacle. A level that needs this is still open |
| Sliders that one game or none uses are counted (<!-- val framework.used by one game -->22<!-- /val --> and <!-- val framework.used by no named game -->14<!-- /val -->), but not forbidden | The numbers are reported here, in [framework.json](../results/framework.json) and in the paper, so that readers can judge how general the forms are |
| Tests check that the map of the research holds every researched mechanic and every drafted row, but not every link, catalogue entry and web find | There is no separate list of their names to compare with |

---

## Movementum: a general movement framework, played as a game

## Context

The folder is empty; this is a new project. The goal is a game about movement built on a **general movement framework**. Every movement technique and speed glitch is described by a few general forms with sliders. **A concrete glitch in a concrete game is only a row of values in those forms**, so any of them can be changed, blended and stacked: bhop on a car, a backwards long jump in a surf map, an uberbug on a plane. It needs sandbox, speedrun and puzzle modes, in 3D and 2D.

**Words used here:** a *form* is a general rule with sliders; a *row* is one set of slider values, such as "back hop, Half-Life 2"; a *block* is one or more rows you can switch on; a *stack* is the blocks you have on; *neutral* is the slider value that does nothing; a *tick* is one simulation step; *u/s* is game units per second; *waves* are build steps 3 to 5; *CI* is the automatic check on every push.

**Decided by you**
- Playable game first, then the full research package. Literature reviews and a preregistration are still written up front.
- Public repo `BurnyCoder/movementum-game` from the first push, hosted on GitHub Pages.
- Techniques and glitches are generalized into sliders, and the concrete ones are special cases of the framework.
- My own additional mechanics and glitches on top of the ones from games, plus a further web search for more.
- Included: TF2 rocket and sticky jumping, Half-Life boosting and everything in Momentum Mod; launches from being stuck, from other forces and from explosions; the same depth of research for all other techniques.

## The one rule everything follows

1. **No game or glitch has its own code.** Code knows only the general forms, and names exist only in data files. The simulation gets every row with its name removed, so it cannot treat one specially. CI also scans the code (comments aside, because they cite sources) for game and glitch names. Everyday words such as jump, bounce or water are on a short public exception list.
2. **If something does not fit, the general form grows.** It gets a new slider only if that slider has a neutral value and makes sense for at least two unrelated techniques. Every block can then use it, and the addition is logged. Otherwise the trick is listed as not reproduced. CI counts which rows use each slider and choice; one used by a single game must be made more general or shown with a second use you can try.
3. **No cheating with values.** A row may not simply type in the final speed. The few that do, because the cause is unknown, are badged **model** and never count as proof that the framework works.
4. **Everything else is rows too:** bodies, weapons, world pieces, hand techniques and whole rulesets.

Example, the same rule twice (values in u/s):

```
hop cap   : on jump | measure flat speed | limit 352 | above it: correct at once | push along: your travel
back hop  : on jump | measure flat speed | limit 352 | above it: correct at once | push along: your view
```

Turning only the push direction from 0° to 180° away from your travel, starting at 400, gives after four hops: 352 (0°), 356 (60°), 414 (90°), 646 (120°), 969 (150°), **1,120** (180°). The game's speed cap and the glitch are two ends of one slider.

## How well this holds up so far

- **Nearly every catalogue entry has rows on paper:** 500, counting game variants separately (316 from source code, 88 documented, 96 models). No movement trick has needed its own code so far.
- **Still to write in step 1:** rows for the 107 names from the last web search, and more than 20 base rows: ice for people and balls, conc in Team Fortress Classic, Portal's Ahop ruleset, wind, bodies for the 2D and kart games, the four glitches found before that (doorframe launch, Starbug, Armagetron walls, creeping cap), and plain walking and jumping for Crysis, Doom Eternal, Fallen Times, Dark Messiah, Bloodthief and both Portals. Unknown values there are badged **model**.
- **Four agents then tried to break them.** They read all 500 but ran only about 50, and about half of their checks on rows as first written failed. They found 101 problems, plus 41 options that were special code in disguise, such as "×127.5" for one GTA 3 glitch. The forms below replace those options. Most rows have not been run on the new forms yet, and about 60 faulty ones still have to be corrected, each with a test.
- **My own test:** one small engine with no game or glitch names, plus 49 checks stored as pure data, gave all 49 expected numbers. They cover about 20 tricks and 10 of the 12 movement forms, including back hopping, the backwards long jump, superswim, TF2 rockets and stickies, overbounce, saved-up stuck launches and quickgauss. The agents' scripts cover the other two forms. Most checks test one step (the bounce, the push, the turn), not the whole trick in a level.
- **One of my checks was too kind:** the four Trackmania ones used a hidden switch that stopped the clock right after the pull. With an ordinary "one use" setting and tyre grip still acting, 600 km/h becomes about 607 by the end of the step, not 616. How long the grip lasts has to be settled when the car is built.
- **Stacking:** all 2,500 pairs (50 × 50 rows, both orders) ran. At first 376 broke the maths; limiting every amount, not just the final speed, fixed that. With one-time kicks and blasts firing once, none reached the safety limit within a second. This shows that the numbers stay finite, not that two tricks work well together.
- **What this does not show:** most expected numbers come from the same research as the rules. So the forms can *express* these glitches; it is not proof that they match the original games. Known mismatches remain: the Mirror's Edge run curve, F-Zero GX snaking and upright ski jumps.

**The research behind it:** 318 entries in two rounds, then nine agents traced every family step by step where a source exists. Fresh agents tried to disprove the 154 most important or surprising claims: 78 held, 75 needed fixing, 1 was wrong. The corrected rules are used here. Claims nobody checked stay labelled "unchecked" until step 1.

## The general forms

Twelve movement forms, all filled in on one shared **rule card**.

| Form | In plain words | Main sliders | Some concrete special cases |
|---|---|---|---|
| **1. Pull toward a speed** | speed limit, friction and engine in one: a limit of 0 is friction, no limit is an engine | what is measured, limit, strength below and above it, push direction, sideways share, largest step, limit tested "from here on" or "only exactly here", may cancel more than 100% | air strafe, back hop, hop caps, superswim, speedslide, boosters, big reverse speed |
| **2. Kick** | a change at one moment | per direction: keep, add, floor, ceiling; spread over time | jumps, dashes, ultra, held conc, tube cannon, flip |
| **3. Turn** | steer without paying speed | share or rate, goal length, largest change, speed kept | lurch, air control, zigzag, elytra steering |
| **4. Memory** | charge, timer, buff or leftover | fill, leak, what wipes it and how much stays, copies, write and read scale, undo that stops at a saved value, rhythm | spindash, mini-turbo, quickgauss, mega jump, lost and doubled bonuses |
| **5. Blast** | explosion or hit | strength over distance, push per point, aim point, limits, old speed kept | rocket, sticky, grenade and conc jumps |
| **6. Spring and push-out** | pull or push toward a point, path or surface | stiffness, curve shape, damping, share turned into speed, largest speed, who feels it, acts on position or tilt, nearest way out or next grid line | uberbug, gate launch, prop flying, grapple, hover |
| **7. Carried along** | take on something else's motion | share per direction, cap, when it is paid out, whose time it uses | push zones, lift boost, conveyors, bullet-time bounce |
| **8. Ground check** | when you count as standing | probe distance, steepest slope, lift-off speed, contacts needed, when checked, snap down or up | edgebug, jumpbug, ducktap, rampslide, wavedash |
| **9. Hit response** | what a wall or floor does to your speed | bounce, lost speed given back, blocked step stays or slides, slide uses the rest or the whole step, speed read back from real movement | overbounce, skimming, slope bounce, hyper speed walking, cruise boost |
| **10. Action** | what your body is doing | length, what it mutes, shape change, what may replace it, late correction, distance and speed of its own motion | slide hop, superslide, kick glitch, shield charge, being held in a wall |
| **11. Clock and number grid** | how often the game thinks and how coarsely it stores numbers | tick rate, substeps, clock rate per part, saved-up time, objects that cost time, rounding, largest number and what happens past it | frame-rate jumps, tunnelling, parallel universes, speed sign flip, frozen time |
| **12. Move to a place** | be somewhere else in one step | target or search, speed kept, turned with the exit, ignore solids | portals, telehop, crouched-load elevator, void clip, mantle |

**Around them, in the same style:**

| Form | What it makes general |
|---|---|
| **Rule card** | shared by every rule: when it runs, conditions, what it reads and writes, direction (including blends), amount as curves, windows for early and late presses, cooldown, uses and refills, where in the tick, which clock, strength, uses per tick, what the amount is divided by (with a set result at zero), and what it reads: a live value, an older one, the average, smallest, largest or distance over the last seconds, the push so far this tick, the speed needed to reach a target, or another rule's current limit |
| **Controls** | how keys become a direction: speed per key, how keys combine (opposite keys, several controllers), hands that hold on to the world, plane, braking factor, allowed keys. Straferun, the Portal 2 air limit and all run styles are rows |
| **Body** | shape, mass, balance point, spin, contact points, grip, wings, thrusters. Person, 2D runner, car, kart, plane, hover, ball and tank are rows |
| **World piece** | shape, surface values, rules while inside, motion path (including a recorded run), limits on controls, one-sided with a depth, worn by a body, own trade between height and speed, what leaving or vanishing does. Boosters, ice, water, gates and conveyors are rows |
| **Thrown or placed thing** | launch speed, your speed taken along, gravity, bounce, fuse, arm time, how many. Rockets, stickies, concs and grenades are rows |
| **Hands** | what the player does: hold an angle, alternate, time a press, chain, cancel, press into a surface, be in position. Assists, bots, lessons and puzzles are built from these |

This replaces the earlier 10 operators. Friction, engine and limit turned out to be one rule, and "leftover value" is part of Memory.

**A test with ideas the forms were not made for:** of my 27 new ideas (below), 21 fit the forms as they were, 5 nearly fit and 1 did not. Three general additions cover all six and are now part of the forms: reading a value over a stretch of time, a recorded path as a moving thing, and letting any slider read a Memory value.

**One slider, many games.** Marks like these are drawn on the sliders in the game:

| Slider | Where games sit |
|---|---|
| Air limit (u/s) | 30 Quake, Half-Life, Source · 60 Portal · 226 Quake 3 with one key while holding jump · 320 Quake 3 · 750 TF2 shield charge |
| Air acceleration (per s) | 1 Quake 3 · 10 Half-Life · 15 Portal · 70 CPM · 150 surf servers · 1000 bhop servers |
| Old upward speed kept by a jump | 0 Quake 3 · 0.5 Karlson while rising · 1 Quake 1 |
| Speed multiplied per use | 1.2 Celeste ultra, tube cannon · 1.5 Mario 64 long jump · 2.74 held conc |
| Lift-off speed (u/s) | 10 Quake 3 · 140 Counter-Strike · 180 Half-Life · 250 TF2 |
| Speed given back after a hit | 0 Source · 1 Quake 3 overbounce, CoD 4 bounce |
| Largest push-out speed (m/s) | 0 Mario 64 · 3 Box2D · 10 Unity · no limit: "going nuts" |
| Clock rate while pushes still count | 0 frozen time · 0.05 bullet time (inferred) · 1 normal |

### How you use it in the game
- **Two ways in, one card.** Start from a concrete trick ("Back hop, Half-Life 2") or from an empty general form. Every slider of a concrete trick stays open, and its card lists the general forms it is made of. Click one to see every other trick that uses it.
- **A live label** shows where you are: "Back hop (Half-Life 2)", then "near back hop: push direction 120° instead of 180°" once you move a slider.
- **Only what matters is shown:** values that differ from neutral plus the few important ones. The rest sits behind "all sliders".
- **Family view:** the same form with every game's values side by side.
- **Change the kind, not just the amount:** what is measured, which direction, which event and which order are choices on the card too.
- **Morph** slides between two tricks. Rows of the same form are paired; numbers blend and directions turn. Where a choice differs, or a row has no partner, the first trick fades out while the second fades in. Only on/off things, such as the current action or the tick rate, switch halfway, and the card says so.
- **Glitch finder:** changes values or crosses two rows, then a bot keeps results that are fast, steerable and different from known ones (a MAP-Elites style search). You can name and share a find. It also looks for loops: pairs of rules that turn speed into height, spin, charge or mass and back at a better rate.
- **Make your own:** save part of a stack with the sliders you choose, or fill in new rows. They are plain data, shareable by link, and work like built-in ones.

## Concrete glitches as special cases

Why speed grows, and the values that make it happen. Most rules come from published source or a decompilation. Exceptions: Titanfall 2, Rocket League, Mario Kart Wii, Morrowind and elytra (fan re-creations), Karlson (the author's tutorial script), Apex (measurements), Tribes, GTA 3, Oblivion, New Vegas, Satisfactory and Sonic Heroes (descriptions or player measurements), and what is marked as guide, model or inferred. Badges say this per number.

| Glitch | Why speed grows | As values |
|---|---|---|
| **Air strafe, bhop, surf** (Quake, Source) | the limit only looks at speed in the direction you press | Pull: measured along keys, limit 30, nothing above it |
| **Back hop** (Half-Life 2) | speed above the limit is corrected along your view. Backwards, v′ = 2v − limit | Pull on jump: limit 209 crouched to 352 sprinting, push along view |
| **Overbounce** (Quake 3) | from about 5% of drop heights the floor is noticed before you hit it, so fall speed survives and is turned | Ground check: probe 0.25 u. Hit: bounce 1.001, given back 1, no move while standing still |
| **Slope landing, edgebug** (Source) | the reverse: you hit the floor before it is noticed. The slope turns fall speed along it; the edgebug skips the landing | Ground check: probe 2 u. Hit: given back 0 |
| **Skimming** (Quake 3) | walls stop you, but your old speed is put back for a moment | Hit on walls: given back 1 for 250 ms after landing faster than 200 u/s, 50 to 200 ms after a blast; not when fully stuck |
| **Slide hop, lurch, wall kick** (Titanfall 2) | a slide with little friction plus a boost; a cheap turn per key press; a wall push | Action: starts above 200, about an eighth of normal friction. Pull on entry: toward 400, at most +150, once per 2 s. Turn: share 0.7. Kick: 205, plus 70 if you fell off first |
| **Mirror's Edge** boosts | looking into the wall multiplies speed; a kick forces a "walking" tick in mid-air (inferred) | Kick: amount is a curve of view angle. Action: corrected 1 tick late |
| **Skiing** (Tribes) | jumping off the slope keeps nearly all of its pull (92 to 93% with the game's traction, all without), jumping straight up about half | Kick: direction from up (0) to slope normal (1) |
| **Backwards long jump** (Mario 64) | ×1.5 per jump, limited only forwards: from 16 to about 4,600 in one second under a low ceiling | Kick ×1.5 on a fresh press every second tick. Pull: limit 48 forwards, none backwards, plus small losses per hop |
| **Hyper speed walking** (Mario 64) | a very steep slope pulls you back harder than walking pushes you forward. Something blocks the step, so you stay put while the stored speed grows. Works only in a shallow band under water | Pull: slope 1.7 to 5.3 × steepness against +1.1 per tick; limit 48 forwards, none backwards. Hit: blocked step stays, given back 1 |
| **Superswim, superslide, bomb hover** (Zelda) | flipping the stick adds backward speed that has no limit; a hit on the shield sets speed to −18 during an action that never brakes; a shield hit in mid-air with the sword flag stuck on puts you back each tick, so you hang there (height, not speed) | Pull on signed speed: limit 18 forwards, none backwards. Kick: up to −3 per flip, or set to −18. Action: friction muted. Move to a place: last position |
| **Cruise boost** (SpongeBob, partly a model) | speed is read back from real movement and running is added on top: 7, 14, 21, 28 | Running in its own channel, 7. Hit: speed read back 1. Action: replaced before its end rule runs |
| **Zigzag** (Crash) | the diagonal bonus follows the keys while your direction lags | Controls: ×1.277 on diagonals. Turn: 337.5° per s in the air |
| **Sonic** (1991, Adventure DX, Heroes) | the air limit applies only while you hold your direction (Sonic 2 code); a new charge never starts below your speed; switching character clears a cooldown (guide) | Pull: condition "direction held". Memory: floor = speed. Card: cooldown cleared |
| **Mockball, ultra** (Super Metroid, Celeste) | extra speed survives a change of pose; a dash bonus waits for a later landing | Memory: kept through pose changes. Kick ×1.2 |
| **Uberbug, nosebug, bug slide** (Trackmania) | a pull toward a circle centre that is too strong for one coarse step and then switches off. Held longer, it costs speed. Below about 400 km/h a wheel hit must first throw you outward | Spring: crosswise speed² ÷ r × e^stretch × e^(0.2 × outward speed), one use per contact. Hit: at the wheel, with spin. Clock: at most 0.3 m per substep |
| **Snaking, kart boosts** | a wide slide on a machine set to acceleration cancels the engine's losses (F-Zero GX); a boost raises a limit that falls back (Mario Kart) | Memory: engine speed, its loss shrinking with the slide angle. Pull: its limit is a Memory value, ×1.3 falling 4.9% per frame (DS) |
| **Flip, wavedash** (Rocket League) | the push comes at once; landing on three wheels gives the flip back | Kick read at tick start. Ground check: 3 contacts refill it |
| **Elytra** (Minecraft) | diving pays 10%, pulling up pays back ×3.2 | Pull with two curves. Turn: share 0.1 per tick |
| **Leftovers and buffs** (GTA 3, New Vegas, Oblivion, Morrowind) | a stored value comes back too large; a penalty is lost but its removal is not; buffs stack too high | Memory: read scale does not undo write scale; undo kept, penalty wiped; up to 8 copies (Oblivion) or no limit (Morrowind) |
| **Circle-jump flying, Karlson slide** (Crysis, Karlson) | steering keeps the upward part of the last slope; the limit is skipped while jump is held | Controls: remembered slope, upward share. Pull: condition |
| **Push zones** (Half-Life 1) | leaving a zone turns its push into real speed | Carried along: only moves you inside, paid out on leaving |
| **Tube cannon, Big Rigs, Burnout** | about ×1.2 per entrance; no limit in reverse (a fan remake's code: 1,319 u/s forwards, 8,944 in reverse); acceleration that grows with speed (fitted to your clip) | Kick ×1.2. Pull: limit forwards only; engine 0.45 per s, at most 17 m/s² |

### Explosions: one Blast form

| Blast | Push per damage point | Crouched | Largest push | Your old speed |
|---|---|---|---|---|
| TF2 rocket | 5 on the ground, 6 in dry air, 10 in wet air | ×1.49 | 1000 | kept |
| TF2 sticky | 9, after damage ×0.75 | ×1.49 | 1000 each | kept |
| Half-Life 1 | 5 | ×2 | 1000 | kept |
| Half-Life 2 grenade | 5 | ×2 | 1000, upward 250 | kept |
| Quake 3 rocket | 5 | ×1 | 1000 | kept |
| Conc, dropped (Fortress Forever) | no damage; stronger farther away | ×1 | none | replaced |
| Conc, held (a Kick row set off by the blast) | none | ×1 | none | ×2.74 sideways, ×4.10 up, in the air or above 550 u/s; weaker on the ground below that |

- **Timing is a cliff:** in a simplified model, a TF2 rocket exploding just after you jump lifts you about 376 units, one tick earlier about 108. The timing window is a slider.
- **A Half-Life 2 grenade does not lift a standing player,** because you leave the ground only above 250 up. A standing jump, being in the air, finishing a crouch or a second blast makes it lift.
- **Order is a setting:** "set, then multiply" keeps both; "multiply, then set" throws the first away.

### Stuck, squeezed and forced launches: a chain of the same forms

| Link | Which forms fill it |
|---|---|
| **What pushes** | Spring and push-out, Blast, Kick, Pull (engine, gravity, wind, water), Carried along (movers, conveyors, held or loose objects) |
| **What holds you** | Hit response (move fails), Action "held", Clock (paused or frozen time) |
| **What your speed does meanwhile** | Hit response: share kept when a move fails. Action: what is muted. Memory: pushes that add up |
| **What frees you** | any event: the push wins, the object moves or explodes, wiggling, unpausing, loading, a timer |
| **How it pays out** | direction, share for each body, largest speed or none |

- **Saved-up blasts (Half-Life 2, 2013):** the game checks for "stuck" every 0.2 s. Until it notices, speed is wiped down to 4.5 u/s each tick; after that, blasts add up. Five blasts of 250 give 1,245.5 u/s in my test.
- **Velocity going nuts (GTA 6, GTA 5, model):** the share of overlap turned into speed. At 60 Hz, half a metre deep gives 6 m/s with a share of 0.2 and about 50 m/s with 1.7 and no limit. A feedback slider lets a force feed itself.
- **Void clipping (Half-Life 2):** two rows of Move to a place. One ignores solids for a moment after a load, so distance = speed × window (guides; the window is a model), and a blast supplies the speed. The other needs you crouched and already 18 units into the floor; it searches 18 units up, then 18 down, and stays there. A 64-unit floor takes 5 loads in my simulation. Any shallower and the first load puts you back on top.

## The simulation under the forms: `src/sim`

Pure TypeScript, no DOM, no renderer. This part is code, and it knows no game.

- **Deterministic:** the same run gives the same result in every browser and in Node. A lint rule bans `**` and allows only a short list of exact Math functions; trig and `exp` come from our own `dmath.ts`.
- **Tick rate** is 120 Hz by default and the original rate in game presets. Slower rules run on their own clock, and key presses are held until each clock has read them.
- **Collision is our own**, on convex brushes: swept (Quake clip planes, with bevel planes so ramps have no invisible overhang) or end-point tests, which can tunnel. Being stuck is a real state: the solver reports depth, ways out, duration and what is pushing.
- **What moves you is a sum of channels** (own speed, platform, signed speed along your facing). Each says whether friction and limits can see it. A wall stops the sum once.
- **Default order:** `input → timers → blasts → stuck check → ground check → jump → ground rule sets vertical speed → state correction → friction → accelerate → forces → half gravity → move ⇄ hits → stored speed → half gravity → landing`
  - Turns run with accelerate, Carried along just before the move, Move to a place just after it. Any rule can pick another moment.
  - What a stuck body may still do is set by a row (Action "held"), never by the engine. The Half-Life 2 row mutes everything except blasts, the gate-launch row keeps the engine pushing, the hop-launch row keeps jumps.
  - Muting friction does not mute the ground rule. A failed move wins over "give the old speed back".
  - **Gravity is an ordinary rule with a list of moments.** Source games apply half a tick before the jump, on the jump and after the move (checked in Valve's code); with the default order their standing jumps would be 4.5 u/s too fast.
- **Several things in one tick:** movers and projectiles go first and queue their blasts. All bodies finish one phase before the next begins. One blast or hit passes through the whole stack before the next. Rules can trigger rules, with a limit on repeats per tick.
- **Ownership:** each rule says which body it moves and who owns a Memory (you, a pad or a thrown thing). A moving wall's speed is paid by Hit response or by Carried along, never by both.
- **Stack order counts** and is stored in replays. Each value says whether it is read live or at the start of the tick; flips and elytra come out wrong otherwise.
- **Shared values** such as gravity are rebuilt from the base (add → multiply → clamp) whenever they are read, never written back. Changes stay listed until something removes them; Memory can make that removal fail or repeat.
- **Strength** k applies each time a rule writes a number: without + k × (with − without). 0 is off, 1 is the original, more exaggerates. Turns scale their angle. A Pull that corrects speed above its limit along your own travel (friction is a limit of 0) stops at zero and never turns you around, unless the row sets its "may overshoot" choice. Rules that choose something, such as the current action, are only on or off.
- **Presets can contradict each other.** Body, collision style, order and tick rate are exclusive: the last one chosen wins and the UI says so. The same goes when two blocks set the same single value, such as probe distance. A conflict check warns about the rest, such as "speed wiped" against "speed kept" while stuck.
- **Safety:** every amount is limited, not just the final speed, which stops at 10^6 m/s. Reaching it shows "runaway" and which rule did it.
- **Speed ledger:** measures total speed after every write, turn and hit and credits the difference to its cause. It feeds the live dashboard.
- **Replays** store level, stack, start state, rules version and per-tick commands, including slider edits, body swaps, pause, save and load. Snapshots drive rewind; ghosts also store positions, so old ones still play. Save slots are part of the world state.

**Playable by humans:** tiny timing windows get a slider, wide by default with an "original" setting. Auto-hop, auto-strafe, auto-mash and slow motion are available. When a body lacks something a trick needs, it is filled in (virtual wheels) or the card says "inactive on this body".

## Catalogue (about 362 named entries from games, plus my own ideas)

| Family | Entries |
|---|---|
| Basics | walk, sprint, crouch, jump, wall climb with stamina, ladder, mantle, swim |
| Quake / Source | air strafe, strafe jump, bhop, hop cap (HL1, CS:S, off), surf, 2004 HL2 jump boost, accelerated back/forward/side hop, Portal 2 air limit, circle jump, wallstrafe, jumpbug, edgebug, ramp bug, ducktap, overbounce, CPM air control and double jump, CoD bounce, straferun, ladder boost, skimming, rampslide, telehop, Quake 3 rounding, wallrunning (Doom), free 180° dash (Warsow), side-keeping dodge (Unreal Tournament), saved-up time burst (Source), empty-hands run (Counter-Strike 2) |
| Rocket jumping (TF2) | basic and crouched rocket jump, C-tap, pogo, wall pogo and climb, synced double and triple rockets, speedshot, bounce, edge shot, air strafe, puddle jump, sharking, jurf, market-gardener flight |
| Sticky jumping (TF2) | single and multi-sticky jump, charge shot, air pogo, wall climb, pre-jump, sticky limit and arm time |
| Other TF2 | shield-charge trimping and air strafing, scout air dash, Force-A-Nature and Soda Popper recoil jumps, detonator and caber jumps, thermal thruster, airblast, sentry jump, grappling hook, parachute, 1.2× hop cap |
| Half-Life boosts | hand grenade boost (cooked, thrown, dropped), contact grenade, satchel, tripmine, RPG, gauss, quickgauss, snark climbing, monster and train boosts, object boost, push-zone toggling, Opposing Force grapple and displacer, HL2 grenade boost with jump, unduck or double blast |
| Concussion (TFC, Fortress Forever) | dropped, thrown and hand-held conc, prime timer, double and triple conc, juggling, trimp and down-trimp, pipe and detpack jumps |
| Climb (KZ) | long jump, count jump, perfect bhop, prestrafe variants, multi bhop, weird and drop bhop, ladder jump, double duck, stamina |
| Defrag weapons | rocket, grenade, plasma climb, BFG, haste, slick, groundboost, hard-landing slide |
| Modern first person | slide hop, wallrun and kick, lurch, superglide, mantle boost, grapple, skiing, corner boost, air hop, slam into slide, Karlson slide, rail boost, circle-jump flying, saved-up doorframe launch (Schedule I), Mirror's Edge kick glitch, wall boost and sidestep boost, limp glide (PEAK), wall-jump chain (Tremulous), oil slide and slam storage (ULTRAKILL), air-dash hop (Cyberpunk 2077), glide that turns fall speed, jetpack side push (Natural Selection), arm running (Gorilla Tag), melee jetpack jump (No Man's Sky), grapple-cancel glide (Palworld), coptering (Warframe), blip, two-tick hop, sneaking strafe, TNT and pearl cannon, riptide (Minecraft) |
| 3D platformer | backwards long jump (low ceiling, stairs, lift), hyper speed walking, Pedro spot, parallel universes, wall kick, dive, broad jump, superswim, superslide, ESS turning, bomb hover, item sliding, bullet-time bounce, freeze and store, zigzag, zip-zag, cruise boost, hyper jump, kick with cooldown reset (Sonic Heroes), spindash re-charge (Sonic Adventure DX), bullet jump, speed zoomer, hover climb, boosted uppercut, zoom walk, vehicle fling (Jak), long jump attack, Iron Boots backhop (Twilight Princess), HESS and megaflip (Ocarina, Majora), shove into speed (Spyro 3), hoverslide, hyper hover (Sunshine), moonkick, lag travel (Donkey Kong 64), scan dash, floaty jump, endless spin (Metroid Prime), ultra jump (Pseudoregalia), dive boost (A Hat in Time), giant Raz (Psychonauts), homing dash, space program, slingshot (Sonic Frontiers), turf-surf flying (Donkey Kong Bananza), aerial stab (Crimson Desert) |
| 2D | dash, super, hyper, ultra and delayed ultra, wallbounce, corner boost, lift boost, slope physics and direction-held air limit (Sonic, 1991), spindash, drop dash, shinespark, mockball, backwards take-off (Super Mario Bros.), wall ejection, wavedash, coyote time, jump buffer, left+right speed (Zelda II), moonfall, arm pumping (Super Metroid), zip (Mega Man), hoik (Terraria), stacked lines (Line Rider), wolf run, wolf slope jump, big toss, dive-kick slide (Symphony of the Night), super speed (A Link to the Past), super wavedash, moonwalk (Melee), throw recoil (Celeste), hook, hammer flying (Teeworlds), launch pad jump, downhill jump chain (N++), side jump, backflip, lying flight (Soldat), roll through enemies (Donkey Kong Country), full-speed airdash, ceiling boost (Dustforce) |
| Vehicles | drift, donut tyre (uberbug, nosebug, nose slide, bug slide, Sunrise uber slide), speedslide, wall bang, seam boost, wiggle, bobsleigh, wall dash (Kirby), wheel-on-wall climb, ice slide, turbo, reactor, air control, reverse-speed glitch (Big Rigs), backwards boost (Burnout), snaking, slide-charge release (F-Zero X), coasting, mini-turbo, boost reserve, immunity carry (Mario Kart DS), flip, wavedash and stall, respawn that keeps speed (Nations Forever's Starbug), speed from riding close to walls and your own trail (Armagetron), cap that creeps up (Boost Vector EX, Sonic Advance 2), eightfold downhill (Diddy Kong Racing), supergrinding (Mario Kart Wii), triple tap (Mario Kart 64), perpetual coaster (RollerCoaster Tycoon 2), nose-down pod (Episode I Racer), impulse ramps, cart ramming (Dwarf Fortress), wheelie glitch (Gran Turismo 3), kerb boost (GTA Online), plate-edge double boost, crash cancel (F-Zero GX), one-wheel hop (Rocket Racing), double volt (Elasto Mania), board recall (Skate 3), ice boat (Minecraft), pump track |
| Air | lift/drag plane, stall, elytra glide, wingsuit, space flying, hover, downwind cart, pump foil, flap gliding (Kerbal Space Program), gravity drive (Space Engineers) |
| Stuck and squeezed launches | gate launch (GTA 5), swing set (GTA 4), tree launch and scooter launch (GTA 6), stuck launch and stuck jump, crushed-object launch ("super physics deformation"), brute launch (gauss shots saved up while stuck), partner-and-cube launch (Portal 2), long-tick launch (Euro Truck Simulator 2), crushed-tank launch (World of Tanks), spinning while paused (El Matador), ragdoll cannon, kraken drive, pause launch (Dark Messiah), pause boost (old Half-Life 2), plain depenetration |
| Launches by other forces | prop boost and prop flying, teleporting onto a held object (Half-Life: Alyx, model), gravity-gun and energy-orb jumps, crouch-spam in water or push zones, crouch-spam out of bounds, frozen-time impulses |
| Void and clipping | void clip, save/load clip, crouched-load elevator, blast-assisted clip, prop clip, terrain clip, tunnelling, noclip |
| Other exploits | mega jump (GTA 3), horse tilt and ghost tilt (Skyrim), stacked speed buffs (up to 8 in Oblivion, no limit in Morrowind), lost or doubled bonuses, stale speed after a stat change, state kept over load, animation-locked dash (New Vegas), number overflow (Quake 2 speed sign flip), slow-fall tapping, frame-rate physics, lost weight (Lethal Company), Ditman (Resident Evil 4), animation zip (Elden Ring), poopwalk, skipped run-up (Dark Souls), binoboost (Dark Souls II), list warp (Second Life), slowed into warp, cloak trick (EVE Online), Absorb Speed chain (Oblivion Remastered), near-200 speed (Caves of Qud), two controllers (Pokémon Scarlet), leftover time buff (Warrior Within), stored tilt, wrong balance point, passenger push (Roblox) |
| World pieces | wedges, crushers, closing doors, swing sets, tippable scooters, the void, low ceilings, stairs, portals, boosters, conveyors, moving platforms, gates, water, ice, gravity zones, wind and updraft zones, slow-motion zones, bounce pads, cannons, tubes, ropes, magnets, wave tiles, closing walls, half-pipes, rails, catapults, jump pads, shootable boosters, set-speed and reverse-speed zones, slide and slick surfaces, one-hop and multi-hop blocks, key-limiting zones, no-explosive zones, pickups |

### More glitches from a web search

Five searchers looked for tricks the catalogue lacked and brought back 93 finds, some of them twice. I read the published code behind 19 and had 10 more pages checked. The table shows the ones with the most interesting causes; the rest are in the catalogue. "Test" is my own small model next to a control, unless it says otherwise.

| Glitch | Why speed grows | Test |
|---|---|---|
| **Speed zoomer** (Jak 3) | the limiter cancels a share of each tick's push, and that share grows with speed. Above 71 m/s it passes 100%, so drag pushes you forward | 90 → 291 m/s in 6 s; with the share capped at 100%, no gain |
| **Hover climb** (Jak II) | each trick is a small jump added to your rise; the end of the old trick wipes the "already used" mark (the searcher's reading of the code) | climbs for ever at one trick per 0.2 s; once per jump, you land within a second |
| **Left+right** (Zelda II) | both keys together read a wrong row: +48 per frame, with a limit that counts only when hit exactly | 24 becomes 127 at most, then flips to backwards; an ordinary limit gives 8 |
| **Moonfall** (Super Metroid) | a special turn leaves you "neither rising nor falling", and only "falling" has a top speed | read in the code: 16 pixels per frame after 147 frames, normal cap 5 |
| **Zip, hoik, stacked lines** (Mega Man 2, Terraria, Line Rider) | a wall pushes you out into the next wall, again and again | zip: 16 pixels per frame, walking 1.4. Eight lines: 5 → 61 per frame; 4.5 if direction is rechecked |
| **Wallrunning** (Doom) | long steps are split in half, but each blocked half slides you the whole step | 747 → 1,212 u/s, only running north along a north-south wall |
| **Shove into speed** (Spyro 3) | being pushed out moves you; changing action on that frame reads the move back as speed | half a metre in one frame = 15 m/s |
| **Limp glide** (PEAK) | the 15% speed loss per tick is switched off while you are limp | 1.1 → 50 units/s in 5 s if the glider keeps pushing. In the version I read it no longer does |
| **Eightfold downhill** (Diddy Kong Racing) | steep slopes pull eight times as hard down as up | the same 25° hill three times: 10 → 65; ordinary slope 8 |
| **Supergrinding** (Mario Kart Wii) | a second speed has no limit of its own and loses only 0.2% per frame | a push of 0.1 per frame settles at 50. What pushes is still a guess |
| **Perpetual coaster** (RollerCoaster Tycoon 2) | track pieces pay and charge different amounts for the same height | the searcher's sums: up to 39% more per loop |
| **Slowed into warp** (EVE Online) | warp needs 75% of your *current* top speed, so a friend lowers your top speed | 36 s becomes 9 s |
| **Lost weight** (Lethal Company) | walking speed is divided by your load, and the load is subtracted once too often | ×1.9 for 50 lb, ×21 for 100 lb, backwards above 105 |
| **Saved-up time** (Source servers) | unused ticks pile up, at most 24, and can be spent at once | 0.36 s of movement in one tick; the distance covered stays the same |
| **Stored tilt** (Roblox) | nothing keeps you upright while you jump; the correction then kicks you off a wall | not tested, player research |
| **Animation zip** (Elden Ring) | walking on the frame where the block pose repeats; only a belief | model: 995 ÷ (repeats + 1.92) fits the wiki's six values |

**What they needed:** 58 of the 93 fit the forms unchanged. For the other 35 the searchers named something missing or doubtful. That is 62%, below the 80% the experiment asks for, although I had asked for odd ones. General additions to eleven of the forms close these gaps and are now in the tables above. Each still has to show a second use in step 1, or it goes again.

### New ideas of my own

On top of the glitches from games, I invented 27 mechanics and glitches, and an attacking agent added five. They come from asking what a rule could get wrong:
- it reads an **old** value, or checks **too rarely**
- it goes out by one law and **back by another**, or **pays twice**
- it **overshoots**
- it treats **your own past** as somebody else

I ran a small simulation or calculation for 25 of the 27 (not speed parcel or ballast glide). An agent then simulated all 27 without my scripts and found that the key setting's ordinary value removes the gain every time. I retested three of the agent's own five. These are tiny models: they show that speed grows, not that it is fun.

**Glitches.** "Closest thing" is what a web search found; finding nothing does not prove that nobody did it.

| Idea | What you do | In the tests | Closest thing found |
|---|---|---|---|
| **Kerb running** | run with only part of your foot on an edge; friction counts the foot, your push does not | top speed ×4 with 25% of the foot on, ×10 with 10% | Jak and Daxter: ledge edges have a fifth of the friction |
| **Ghost ride** | your run from 4 s ago is solid; time each loop to 4 s, land on it and take 25% of its speed | 10 → about 150 m/s in a minute; with loops 5% off, 24 at most | games where you stand on your past self, none that adds speed |
| **Closing walls** | bounce between two walls that move together, leave before you are crushed | 8 → 72 m/s if you leave with 0.4 s left | a physics classic (Fermi acceleration), no game |
| **Look away** | the speed limit checks now and then, only along your view; flick your view aside at each check | limit 10: averages 27 m/s with 15 ms error, 15 with 50 ms | one-direction limits such as Quake's |
| **Gravity seam** | gravity points to a plane; after crossing, press as late as you dare to turn it round | +3.8 m/s at 100 ms late, +10.6 at 300 ms, a loss after that | late-switching buzzers, no game |
| **Tailwind turn** | drag works against where you were going a moment ago; turn 90° to 270° in that time and it pushes you | 36 m/s after 4 s instead of 8 | badly timed shake dampers in buildings, no game |
| **Fold** | a 2D zone turns all your speed into its plane, then gives the depth part back as well | +22% at 45°, +32% at 60° per zone | nothing with this cause |
| **Leapfrog** | throw a ball that starts with your speed, swap places with it, take over its speed | plus the full throw speed per swap | small swap games such as Block <-> Swap |
| **Border pump** (agent) | a zone edge changes only speed straight across it: go in head-on, turn inside, slip out flat | 10 → 39 m/s in 8 loops; no turn, no gain | nothing in one quick search |
| **Flyby sling** (agent) | let an oncoming magnet swing you round | 12 → 16 to 19 m/s; a standing magnet gives nothing | space probes at planets |
| **Average limiter** (agent) | the limit reads the average speed of you and the balls you threw; litter to go fast | limit 10 becomes 23 to 28 | nothing in one quick search |
| **Blind spot circle** | the limit compares you with where you were 1 s ago; circle, then burst out straight | 0.2 to 0.45 s of free speed | Pokémon GO's distance counter |
| **Body swap pump** | into a light body momentum is kept, into a heavy one speed is kept | × the mass ratio per cycle | jam games with size change |
| **Reel pump** | pulling a rope in spins you up, letting it out costs nothing | ×1.25 per cycle for 10 m to 8 m | Worms' ninja rope, honest version |
| **Overwind** | a drift bonus counts every degree your path turns and never wraps at 360 | 5 circles pay for 1800° | GTA's stunt money |
| **Full buffer** | every jump press in the air is saved up and fires on landing | 5 presses = 25 times the height | Schedule I's doorframe launch |
| **Glue whip** | friction so strong that one tick overshoots and throws you back | ×1.5 per touch | a known coding bug, not a move |
| **Tail chase** | your own trail pushes you, most when it is fresh | 10 → 30 m/s in tight circles, with free turning | Armagetron's wall riding |
| **Pebble springboard** | a pad stores the speed of the last hit and ignores mass; shoot a pebble at it, then step on | 40 m/s from a 0.1 kg pebble | trampoline double bounce |
| **Wave tiles** (agent) | bounce on tiles that rise and sink in a wave; pick the rising one | 8 → 35 m/s in 14 landings, agent's run only | a ball on a shaking table |
| **Folded rope** (agent) | hold a heavy folded rope and let go just before it snaps tight | 10 → 18.6 m/s; 100 ms late gives 9, agent's run only | whips, falling chains |

**Mechanics.** Most exist in some game or in real life, but were missing from the catalogue:
- **Wind-layer loops:** cross between moving and still air and gain up to twice the wind per loop. Albatrosses and record model gliders do it.
- **Polarity flip:** a magnet pulls you in; switch as you pass and it pushes you out.
- **Light and heavy:** heavy downhill, light uphill (Tiny Wings, Exo One).
- **Half-pipe pump:** stand up at the lowest point (skate.).
- **Sail:** several times faster than the wind on ice, as real ice boats do.
- **Ballast glide:** sink and rise, and let fins turn both into forward speed. Real underwater gliders do this; I found no game that does.
- **Speed parcel:** give all your speed to an object, take a short cut and catch it on the other side. My favourite for puzzles.
- **Telescopic legs:** vault, wedge or push off by changing your leg length.
- **Odometer:** a boost for every 20 m, paid only if you press on the mark. The rhythm speeds up with you.
- **Same hill twice:** a recall puts you back up the slope and keeps your speed.
- **Moving limit:** the cap sits 5% above your recent best (close to Boost Vector EX). Used as a background rule for a whole course.

**Earlier ideas that stay:** overflow hop, ghost surf (the last ramp stays with you as an invisible plane), crab hop, beacon spiral, bank shot (one surface's impact is paid back by the next), pressure launch, echo strafe, coil landing, late bill, radius pump and aimed ejection.

**How they ship**
- Every idea is a row like any other. Many have two settings: **wild** grows without end, for the sandbox; **tuned** is a skill with a limit, for courses.
- A dozen are tuned and played by hand first: kerb running, ghost ride, closing walls, look away, gravity seam, fold, leapfrog, border pump, polarity flip, light and heavy, wind-layer loops and half-pipe pump.
- Tailwind turn, blind spot and tail chase need very sharp turning, so their cards suggest a partner: a rope, a banked wall or the speed parcel.
- I search again before anything gets the **new** badge. Whether they are fun is for you to judge.

**Every game you named gets a one-click preset and a badge.** Most carry the glitch's own name above. These reuse rows:

| Your link | Preset |
|---|---|
| NFS Heat and GTA 5 · GTA 6 · World of Tanks | gate launch · tree and scooter launch · crushed-tank launch |
| El Matador · PEAK · Satisfactory | spinning while paused · ragdoll cannon · tube cannon |
| Crysis · Doom · Fallen Times | circle-jump flying · rail boost · air hop |
| Half-Life: Source · Portal 1 · Portal 2 | bhop and back hop · back hop with the air limit of 60 · bhop with the Portal 2 air limit |
| Oblivion · Morrowind | stacked speed buffs · the same plus tunnelling |
| Bloodthief · Grey-Box Testing (your two "embraced speed bugs" videos) | slam into slide · prop flying with a held box |

`research/coverage.json`, written in step 1, maps every link and every catalogue entry to its rows, and CI fails if one is missing.

### Momentum Mod: rulesets are rows too
A ruleset is a body, a clock, an order and a list of rows. Each also gets a training zone and a course.

| Ruleset | Variants |
|---|---|
| Surf, Trick Surf | tricks are recorded sequences of zones |
| Bhop | CS:S, Half-Life 1 |
| Climb | Momentum, KZT, 1.6 |
| Rocket Jump, Sticky Jump | TF2 rules |
| Ahop | Half-Life 2 and Portal accelerated hops |
| Conc | Fortress Forever rules |
| Defrag | CPM, VQ3, Vintage |
| Parkour | wallrun, slide, air jump, lurch, scramble |

- **Run styles** (rows of Controls; low gravity is a Body value): normal, sideways, half-sideways, W-only, A/D-only, backwards, low gravity.
- **Training aids are rows too:** a few general gauges (best-angle bar, timing bar, charge bar, fuse timer, radius ring, landing calculator, statistics) that a row points at any value. Strafe trainer and sync, jump stats, snap-angle bars, energy speedometer, conc timer, sticky charge, blast radius and bounce calculator are special cases.
- **Practice tools:** saved locations, stage restart, practice noclip, ghosts, split comparison.

## Modes
- **First run** (about 5 minutes, the default start): one downhill course that adds a block at a time with one instruction, a ghost to copy and assists on. Halfway you drag one slider and feel the hop cap turn into the back hop. It ends with stacking two blocks to beat your own time.
- **Sandbox:** endless surf, stairs and flat zones, plus loops, water, walls, gates and 2D. Place and scale pieces, edit the stack live, control time, watch graphs, share by link.
- **Speedrun:** 17 courses: one for each of the 10 Momentum Mod style modes, two in 2D, two for cars, one for planes, one for stuck launches and void clipping, one mixed. Splits, medals, run styles, ghosts and replay files. Categories: glitchless, fixed stack, open stack (any mix of built-in rows at their original values, strength up to 1; no noclip, teleport or load tricks), clip (the same with void and load tricks), open sliders (your own values and blocks, on its own board) and unranked anything-goes. Records are local and re-simulated before they count.
- **Puzzle:** 24 levels in 4 chapters. Limited slots, blocks and sometimes locked sliders: pick the stack, tune a slider, fix the order, combine two families, or change one value to turn a known trick into the one you need. Ghost ride and speed parcel get levels of their own.
- **Lab:** a practice room per block from one template, with a demo to race and the slider that turns the trick on and off. About 12 headline tricks get hand-built rooms.

**Presentation:** three.js with procedural graphics and sound; no assets, maps or music from the games. First person, third person and 2D side view. Shake, blur and speed-based FOV are off by default; keys and gamepad can be remapped. HUD in u/s, m/s or km/h. Each card shows a plain name, the glitch name, game, its general forms, formula, sources and a badge: **source code**, **documented** or **model**.

**Stack:** TypeScript, Vite 8, three.js 0.188 (`WebGLRenderer`), Preact, Vitest, fast-check, Playwright, GitHub Actions to Pages. MIT licence. Rules are written again from reading, never copied; that includes GPL code, Valve's SDK and decompilations. Repos built on leaked code are not used.

## Build order

Each step uses its own branches and pull requests, merged as they pass, with no AI attribution. Before each wave I watch any video it depends on that I have not yet looked at.

1. **Repo and research.** Create the repo and import the research (locations below) into `research/`, each entry with its verdict. Write version 1 of the form and slider list as a file that can check rows. Then turn the 500 rows, which are still text and partly use forms merged since, into data files that pass it, with a source and badge per number. Write the missing base rows; faulty rows stay marked until fixed. Write the three reviews, preregistration, `reports/plan.md` and README; review and fact-check them, then push before any result exists.
2. **Two parts:**
   - **2a. First playable, live on Pages.** Rule card, Controls, Pull, Kick, Blast, Ground check, Hit response, Action, Clock, World pieces, Thrown things and Hands (auto-hop and auto-strafe first), with a person body that can crouch and swept collision. Snapshots, replays, the cross-browser check and the no-names test. Rows for walking, sprinting, crouching, jumping, bhop, surf, back hopping and rocket jumping. The slider card with game marks, opened from a trick or from an empty form, and one small map.
   - **2b. All forms in.** Turn, Memory, Spring, Carried along, Move to a place, end-point collision, box bodies with spin, 2D lock, in-game saves and ledger, proven with a rough test car and 2D runner. The other basics: climbing, ladder, mantle, swimming. Then the backwards long jump, the gate launch, kerb running as the first new glitch, and the first run.
3. **Wave 1:** live label, family view, morph, make-your-own, search bot, dashboard, rewind, one timed course and three puzzles to test those modes early. Then rows, each with the world pieces it needs, for sticky, grenade and conc jumping, stuck launches, void clipping, the other person tricks, and the Momentum Mod rulesets, styles and training aids with their courses.
4. **Wave 2:** 2D runner, cars, plane, remaining world pieces, presets, more courses and puzzles.
5. **Wave 3:** remaining exploits and web finds, my own ideas (the tuned dozen first), glitch finder, remaining bodies, sandbox editor, lab rooms, more courses and puzzles.
6. **Balance:** medals, remaining levels, full play-through and fixes.
7. **Experiments**, after listing every change to the preregistration since step 1 with date and reason, then tagging it. Then a review of methods and results.
8. **Paper (PDF), poster, X image, final README and docs**, then an independent audit of every claim.

Progress, experiment and learnings files are updated throughout. Rough estimate of my running time: first playable in about 3 hours, everything in 14 to 20 hours, about 4 to 5 of them experiment compute.

## Experiments (preregistered in step 1)

- **Validation, not a hypothesis:** for source-code entries, the row must give the same path as a separate test-only version of the rule, written from the original source by an agent that has not seen the rows, within a tolerance set in advance.
- **Are the general forms really general?**
  - At the start of step 7, freeze the forms and their slider list, and report how much was added since version 1.
  - Then draw exactly 30 glitches at random from a public list named in the preregistration, skipping games already in `research/`. Two AI raters who did not work on the design write rows for each and run them.
  - A glitch fits only if the rows reproduce the described gain without new code, without a new slider and without typing in the final speed. It fails if fewer than 24 of 30 (80%) fit; the 95% interval is reported.
  - An earlier version of this framework would have scored 1 of 26 by this rule. In the last web search about 62% fit without a change. So failure is a real possibility and will be reported.
- **Is the predicted root cause the real one?** For each source-code block the preregistration names the predicted cause and two rival explanations; other things the trick plainly needs, such as the jump itself, are not rivals. Set each to its ordinary value in turn: neutral for a number, and for a choice a value named in the preregistration. For air strafing that is measuring total speed instead of speed along your keys. A fix removes the gain if under 10% of it is left. A block fails if the predicted fix does not remove the gain or a rival fix does. The hypothesis fails if more than 20% of blocks fail. This shows the cause in our simulation, not in the original game.
- **Do blocks with different root causes combine better than blocks sharing one?** 32 blocks named in the preregistration, 4 from each of 8 causes: 48 same-cause and 448 different-cause pairs, 20 seeds each. All work on one body and one course, none replaces an exclusive part or a value set by another chosen block, and none reaches the safety limit alone.
  - Score: `log(S_ab·S_0 / (S_a·S_b))`; 0 means the two speed-ups multiply. S is the highest speed held for a full second in a 5 s run from 5 m/s, counted as at least 1 m/s; median over seeds, half of them in each stack order.
  - The test is repeated with added speed, `S_ab − S_a − S_b + S_0`; if the two disagree, the result is called inconclusive.
  - Pairs that hit the safety limit stay in, counted at the limit, and their number is reported.
  - Result: the average score of different-cause pairs minus that of same-cause pairs. It fails unless this is above 0 and shuffling the cause labels among the 32 blocks gives a gap this large less than 5% of the time. A 95% interval, made by resampling blocks, is reported with it.
- **Controls:** empty stack, neutral blocks, random inputs. **Sensitivity:** tick rate, strength and search budget (5,000 tries per run by default), with 4 seeds instead of 20.
- **Bot skill:** before any pair is run, a block where the bot reaches under 80% of a recorded reference run is swapped for one from a reserve list. Pair searches start from the best solo run of each block. Negative results are reported.

## Key files

- **Code, no names allowed:** `src/sim/{world,schedule,channels,collide,dmath,replay,snapshot,ledger}.ts` · `src/forms/*.ts` (one per form) · `src/forms/vocabulary.ts` (the versioned list of values, directions, events and conditions) · `src/rows/{schema,registry,morph,nearest}.ts` · `src/finder/*` · `src/modes/{firstrun,sandbox,speedrun,puzzle,lab}/*` · `src/render/*` · `src/ui/*`
- **Data, where every name lives:** `data/tricks/*.json` (one per family) · `data/{bodies,controls,world,thrown,hands,aids,rulesets}/*.json` · `data/levels/*.json`
- `tests/*` · `research/*` · `experiments/*` · `reports/*` · `docs/*`

**Main sources**, each re-read when its rows are built:
- Shooters: [Valve's Source code](https://github.com/ValveSoftware/source-sdk-2013), [Half-Life](https://github.com/ValveSoftware/halflife), [Half-Life physics notes](https://github.com/Matherunner/hldoc), [Quake](https://github.com/id-Software/Quake), [Quake 3](https://github.com/id-Software/Quake-III-Arena), [Fortress Forever](https://github.com/fortressforever/fortressforever), [Titanfall-style parkour](https://github.com/5xp/parkour), [Apex measurements](https://github.com/ixbh/ApexRuntime), [Mirror's Edge research](https://github.com/dragon-fish/parkour-game), [Torque3D](https://github.com/TorqueGameEngines/Torque3D)
- Platformers: [Mario 64](https://github.com/n64decomp/sm64), [Sunshine](https://github.com/doldecomp/sms), [Galaxy](https://github.com/SMGCommunity/Petari), [Wind Waker](https://github.com/zeldaret/tww), [Ocarina](https://github.com/zeldaret/oot), [Breath of the Wild](https://github.com/zeldaret/botw), [SpongeBob](https://github.com/bfbbdecomp/bfbb), [Celeste](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs), [Sonic 2](https://github.com/sonicretro/s2disasm), [Super Metroid](https://patrickjohnston.org/bank/90)
- Vehicles: [Trackmania validator](https://github.com/Skycrafter-dev/ForeverValidator), [F-Zero GX](https://github.com/karamzov123/fzero-gx-decomp), [F-Zero X](https://github.com/inspectredc/fzerox), [Mario Kart Wii](https://github.com/vabold/Kinoko), [Mario Kart 64](https://github.com/n64decomp/mk64), [Rocket League](https://github.com/ZealanL/RocketSim), [elytra](https://github.com/PrismarineJS/prismarine-physics)
- New ideas: [late braking turns unstable](https://ruk.usc.edu/bio/udwadia/papers/Time%20delay%20control%202007.pdf), [self-oscillation](https://arxiv.org/pdf/1109.6640), [ball between closing walls](https://www.physicsforums.com/threads/superball-between-two-walls.347572/), [dynamic soaring](https://www2.whoi.edu/staff/prichardson/wp-content/uploads/sites/75/2018/11/Richardson-2012-RCSD-High-speed-Dynamic-Soaring.pdf), [Schedule I launch](https://steamcommunity.com/app/3164500/discussions/3/830459135855215166/), [Starbug](https://tmnf.miraheze.org/wiki/Bugs), [Boost Vector EX](https://steamcommunity.com/app/3832030), [Armagetron walls](https://wiki.armagetronad.net/index.php?title=Grinding), [Tiny Wings](https://www.macworld.com/article/212903/tiny_wings.html)
- Web finds: [Jak](https://github.com/open-goal/jak-project), [Zelda II](https://github.com/FiendsOfTheElements/z2disassembly), [Mega Man 2](https://github.com/plasticsmoke/megaman2-disassembly-ca65), [Line Rider](https://github.com/conundrumer/lr-core), [Doom](https://github.com/id-Software/DOOM), [Diddy Kong Racing](https://github.com/DavidSM64/Diddy-Kong-Racing), [OpenRCT2](https://github.com/OpenRCT2/OpenRCT2), [Space Engineers](https://github.com/KeenSoftwareHouse/SpaceEngineers), [Symphony of the Night](https://github.com/Xeeynamo/sotn-decomp), [DDNet](https://github.com/ddnet/ddnet), [Tremulous](https://github.com/GrangerHub/tremulous), [Big Rigs remake](https://github.com/xonotic/xonotic-data.pk3dir), [Spyro 3](https://tasvideos.org/7871S), [Elden Ring zips](https://soulsspeedruns.com/eldenring/zipping), [Terraria hoiks](https://terraria.wiki.gg/wiki/Hoik), [Minecraft](https://www.mcpk.wiki/wiki/Jump_Cancel), [EVE warp](https://wiki.eveuniversity.org/Acceleration), [Roblox tilt](https://glitchingdocs.gitlab.io/tips/j-frames.html). Every other link is in the search reports
- Stuck launches: SourceRuns on [save/load and void clipping](https://wiki.sourceruns.org/SaveLoad-buffer.html), [stuck launching](https://wiki.sourceruns.org/Stucklaunching.html), [stuck jumping](https://wiki.sourceruns.org/Stuckjumping.html), [super physics deformation](https://wiki.sourceruns.org/Super-Physics-Deformation.html) and [brute launching](https://wiki.sourceruns.org/Brute-Launching.html); [Box2D](https://box2d.org/posts/2024/02/solver2d/), [Bullet](https://github.com/bulletphysics/bullet3/blob/master/src/BulletDynamics/ConstraintSolver/btContactSolverInfo.h) and [Unity](https://docs.unity3d.com/ScriptReference/Physics-defaultMaxDepenetrationVelocity.html) push-out; [Euro Truck launches](https://forum.scssoft.com/viewtopic.php?t=343115); GTA 6 [tree](https://gta6bugs.com/bugs/gta-6-swingset-glitch-car-launched-tree) and [scooter](https://cut.pro/en/blog/gta-6-scooter-glitch-fly-2026) launches

## Verification

- **Special cases only:** the simulation never sees a name, no listed game or glitch name is in `src/`, every catalogue entry loads as plain data, sliders used by a single game are listed, and rows that type in their own result are listed and badged.
- **Forms:** every slider at neutral changes nothing (for Hit response, neutral is a plain solid wall). Random valid values never crash or give NaN. Morphing at 0% and 100% equals the two originals exactly, and steps in between run without errors.
- **Stacking:** every row runs with every other without crashing or NaN. Snapshot and restore equals running on.
- **Glitch proofs:** a bot gains speed with each speed block on. Whether setting the traced cause to neutral removes the gain is left to the experiment, never to a build check, so the experiment can fail.
- **Web finds:** each row in the table reproduces its test number, and its control removes the gain.
- **My own ideas:** each gains speed with its key setting and none with the ordinary value, and the tuned dozen reward better timing or aim with more speed.
- **Numbers that must appear without being typed in**, each at its game's own tick rate and collision style:
  - Half-Life 2: one 250-up blast lifts a standing player 0 units and two lift them; a jump leaves the ground at 151 u/s standing and 155.5 crouched; a stuck player in the void sits at 4.5 u/s until noticed, then blasts add up.
  - Back hop from 352 with limit 209: 495, 781, 1353, 2497, then the top speed of 3500.
  - Crouched dry-air TF2 rocket: 805 u/s at most.
  - Lurch at 260 u/s. Apex: 60° turns 43.0° for free, 90° turns 51.1° and leaves 227.8. Titanfall 2 has a smaller limit: 38.7° leaving 253, and 40.5° leaving 219.
  - Backwards long jump: about 4,600 after 1 s with 5 units of headroom, and no gain at 60.
  - Quake 3 jump height: 48.5 u at 8 ms ticks, 54.6 at 3 ms, 36.5 at 2 ms. Overbounce from about 5% of heights, not most of them.
  - Trackmania pull with no hit, right after the pull: 600 → about 616 km/h, a loss at 300, and no gain with very fine substeps.
  - With traction off, hops along the slope's normal keep all of its pull; with Tribes traction about 92 to 93% over 5 s.
- **Stuck launches:** each push-out style matches its formula for a set depth, position-only push-out never adds speed, and a body wedged for a minute with everything pushing on it stays finite.
- **Levels:** every course and puzzle ships a solution replay that CI re-runs; solutions are re-recorded whenever the rules version changes. A bot also tries puzzles without the intended block; failing is evidence, not proof.
- **Determinism:** same replays, same hash in Node, Chromium, Firefox and WebKit.
- **Sharing:** Playwright makes a custom block, reloads from the link and gets the same replay.
- **By hand:** I play every mode in the built-in browser on the live page, read the logs and fix what I find.

## Limits to know about

- **What stays code:** collision, the schedule, saving and loading, drawing (including seeing through a portal), timers and the search bot. They know no game or glitch.
- **No published cause:** World of Tanks, NFS Heat, PEAK, Big Rigs, Burnout, Kirby's wall dash, El Matador, Fallen Times, the Satisfactory cannon, Doom's rail boost and Alyx flying. The framework can express launches like those in your videos, but the real cause is a guess, so they ship as models.
- **PEAK:** the drag that vanishes while limp may also be behind the ragdoll cannon in your video. That is my guess, not traced.
- **Finds without a known cause** (Elden Ring's zip, Sonic Frontiers, turf-surf flying, Gran Turismo 3, GTA Online kerbs, binoboost and others) ship as models too, or not at all if they would only be a typed-in speed. Leftover time buff was seen in search results only.
- **Typed-in results for now:** Apex mantle boost, Dark Messiah's pause launch, old Half-Life 2's pause boost, Bloodthief's slam into slide, PEAK's extra speed per ragdoll switch, and the Burnout curve fitted to your clip. All are badged **model** and none counts as proof.
- **Partly known:**
  - Skyrim's horse tilt and the New Vegas dash have documented steps but no known engine cause.
  - Whether back hopping works in Half-Life: Source is unconfirmed.
  - Super Mario Sunshine's speed limit of 80 is only a default that the disc may replace. Odyssey's movement code is not public yet.
- The GTA 6 launches are described only by fan sites, with no numbers. Your explanation (stuck, then thrown while getting unstuck) is what I will model. SourceRuns also gives causes for its stuck launches as theories.
- Your "Sonic the Hedgehog" link is the 1991 game, not Sonic '06 as first assumed.
- The Black Mesa void-clip guide on speedrun.com is blocked for me; I only saw search excerpts of it. Paste its text if you want that part closer to the real thing.
- Momentum Mod's current version is closed source. Exact values come from its public 0.8.7 code, docs and changelogs; anything newer and unpublished is marked as a model. Parkour and Trick Surf exist only in that older code.
- Your two Reddit links (the speedrun thread and the GTA 6 list) are blocked for me. Paste their text any time and I will add those glitches.
- "Everything stacks" means every combination runs, not that each is useful.
- Online leaderboards need a server and are not included.
- Your CLAUDE.md asks for your name, lab and email on the paper, so your email will be public in the repo.
