# Quake / GoldSrc / Source person movement at source depth

Everything was done read-only: no files written, nothing cloned or installed.

**Labels**
- CODE: I read it in the source.
- DOCUMENTED: a page says so.
- MEASURED: output of my in-memory node script. These are reduced ports of the published formulas, not the real games.
- MODEL: inference.

Units are game units (u) and u/s.

## A. Corrections to existing rules, by id

1. **hl2-old-jump-boost.** The sprint branch is not "about 1 u/s".
   - SourcePauseTool models the 2004 build as `v += viewForward × forwardMove × p`, with p = 0.5 (0.1 if sprinting or ducked) and **no cap** (CODE, `autojump.cpp`).
   - That adds +95 per hop running, +75 walking, +32 sprinting and +6 ducked (arithmetic). Growth is linear.
2. **accelerated-back-hop.** The link that matters is a **cap mismatch**.
   - Speed is earned under one cap and checked under a lower one: sprint 352, run 285, walk 225, crouch 209 (165 without suit).
   - If you keep sprinting, 352 stays 352 and nothing grows (MEASURED).
3. **portal-fling / Portal air movement.** Do not use an air cap of 30. SourcePauseTool's help text sets Portal to `airaccelerate 15`, wishspeed cap 60, and surface friction not reset each tick (CODE, `tas.cpp`).
4. **q3-skimming.**
   - Any non-zero `pm_time` restores the velocity from before the collision: hard landing 250 ms, knockback, or water jump (CODE, `PM_SlideMove`).
   - It does not preserve fall speed on open flat ground, because `PM_StepSlideMove` steps up, presses down and clips against the floor. It does if there is no headroom to step (MEASURED).
   - It is mainly a **wall and lip** effect.
5. **slope-landing-conversion, edgebug.** Both need the fall to hit the floor *during* a move. If the ground probe finds the floor first, the fall speed is deleted or left untouched instead. This is a chance set by frame rate (section D).
6. **q3-overbounce, QuakeWorld weak jumps and the Quake 2 landing lock** share one cause: a probe landing that leaves fall speed in place (CODE).
7. **ducktap.**
   - The hop cap is only called from `PM_Jump`, so ducktaps bypass it (CODE).
   - Standard form always costs one friction tick, so payoff depends strongly on frame rate.
8. **timestep-dependence.**
   - GoldSrc truncates frame time to whole milliseconds, so 72 fps runs at 0.936 real speed.
   - The slowdown applies to engines before roughly build 6027. Later ones carry the remainder (DOCUMENTED, hldoc).
9. **source-ramp-bug.** The current public SDK defaults to fixed behaviour (`sv_wallbug 0`): it nudges off the plane instead of getting stuck. Offer the old behaviour as a toggle (CODE).
10. **bhop-cap.** `player_limit_jump_speed` is declared but unused in the current public SDK (CODE).
11. **friction-skip-bhop.** Early presses behave differently per engine (C1). "Press on the landing tick" is only true for GoldSrc and Source.

## B. Full tick order per engine

All CODE.

**GoldSrc** (`PM_PlayerMove`)
1. Clamp inputs. The 3D norm counts upmove; +use on the ground gives ×1/3.
2. dt = integer msec.
3. Reduce timers.
4. Stuck check. If stuck, **return with velocity untouched**.
5. Categorize: v.z &gt; 180 means air; 2u probe; normal z ≥ 0.7 means ground. Origin snaps, v.z is kept.
6. Store fall speed if in the air.
7. Duck or unduck. Unduck re-categorizes mid-tick.
8. Ladder.
9. Half gravity plus base velocity.
10. Jump: hop cap, v.z = 268.3, extra half gravity.
11. If grounded: v.z = 0, then friction (edge friction traced 16u ahead).
12. Walk or air move.
13. Categorize again.
14. Second half gravity.
15. If grounded, v.z = 0. Fall damage check.

- There is no downward step snap. Descending more than 2u per tick leaves the ground.

**Source** (`ProcessMovement` → `PlayerMove` → `FullWalkMove`)
1. Clamp inputs. Reduce duck, duck-jump and jump timers.
2. Stuck check only every 0.2 s in single-player or 1.0 s in multiplayer, but every tick once stuck.
3. With `sv_optimizedmovement 1` (default), **no categorize at tick start**. Last tick's ground entity is reused and only cleared if v.z &gt; 250.
4. Duck, which may re-categorize.
5. Ladder.
6. Half gravity.
7. Jump, or v.z = 0 plus friction.
8. Walk move (snaps down up to 18u) or air move (cap 30).
9. Categorize: threshold 140. Surface friction becomes 1, or 0.25 if airborne with 0 &lt; v.z ≤ 140.
10. Half gravity.
11. Landing check. Store buttons.

**QuakeWorld** (`PlayerMove`)
1. Snap to the 1/8u grid.
2. Categorize with a 1u probe. v.z is kept.
3. Jump: **v.z += 270**.
4. Friction.
5. Ground or air move, with full gravity before the air move.
6. Categorize.

**Quake 2** (`Pmove`)
1. Duck.
2. Categorize with a 0.25u probe. If v.z &lt; −200 at that moment, start the landing lock.
3. Decrement the timer in 8 ms units.
4. Jump, blocked by the lock. v.z += 270 with a minimum of 270.
5. Friction, move, categorize.
6. Truncate velocity to 1/8 u/s.

**Quake 3** (`PmoveSingle`)
1. Split into steps of at most 66 ms.
2. Save previous velocity. Releasing jump clears the held flag.
3. Duck.
4. Ground trace, 0.25u. Rising with v·n &gt; 10 counts as a kickoff.
5. First landing with previous v.z &lt; −200 sets `pm_time` = 250.
6. Drop timers.
7. Walk move: jump **sets** v.z = 270 and runs the air move in the same tick. Otherwise friction, accelerate, clip, **rescale to the old 3D speed**.
8. Air move: accel 1. Gravity uses the average of old and new v.z.
9. Ground trace.
10. **Round velocity to integers.**

**TF2** (`tf_gamemovement.cpp`)
- Ground threshold is 250, and the hop cap is 1.2× on 3D speed.
- One air-current condition redirects 25% of blocked wall speed along the wall.

## C. Hidden state and timing

1. **Jump buffering differs** (CODE).
   - QuakeWorld and Quake 3 only set the "held" flag when a jump fires. Release in mid-air, press again and hold: the hop is frame-perfect.
   - GoldSrc latches the button if pressed in the air. Source compares with last tick's buttons. In both, an early press is wasted.
   - Alternating press and release every tick gives 50% perfect hops, 50% one tick late (MEASURED).
2. **HL2 single-player auto duck-jump** (CODE).
   - The tick after a jump, the hull shrinks and its base rises 36u without pressing duck.
   - A floor within 36u then pulls you down, zeroes v.z and blocks jumping for up to 200 ms.
   - Holding duck avoids this and also keeps the lower 209 cap.
3. **Small pushes can vanish in Source** (CODE).
   - A grounded player pushed to 0 &lt; v.z ≤ 250 loses the vertical part, unless the pushing code clears the ground entity first.
   - `VelocityPunch` does clear it.
4. **Stuck ticks bank speed** (CODE).
   - GoldSrc and Source return before gravity, friction and collision. Outside pushes therefore accumulate until release.
   - This is the clearest source-level version of "velocity builds while stuck".
5. **Push-trigger toggling** (DOCUMENTED, hldoc; that engine part is closed).
   - Leaving a push field converts its base velocity to real velocity: v += (1 + dt/2)·b.
   - Rapid duck/unduck enters and leaves repeatedly.
6. **GoldSrc crease loss** (CODE). The crease direction is not normalised, so speed along it is multiplied by sin² of the angle between the planes. Source and Quake 3 normalise it.
7. **Quake 2 lock detail** (CODE). The lock returns before the release check, so letting go of jump during it is not registered.
8. **Additive jumps** (CODE). QuakeWorld and Quake 2 add 270 to existing upward speed. Quake 3 overwrites it.
9. **Duckbug** (DOCUMENTED, hldoc). Unduck onto a slope and slide off in the same tick. It cancels fall damage and needs v·dt &gt; 2·cot(slope angle).

## D. Script results against community numbers

| Quantity | Script | Community or documented | Match |
|---|---|---|---|
| Back hop, crouch cap, from 352 | 495, 781, 1353, 2497 | 495, then +286, +579, about 1360 | First two yes; third off by 7 |
| Back hop, walk / run cap | 479 / 419 | 479 / 419 | Yes |
| Back hop, no suit, from 225 | 285 | 285 | Yes |
| Backwards circle jump, by cap: sprint, run, walk, crouch | 636, 703, 763, 779 | "over 700" | Yes, if sprint is released |
| GoldSrc speed at 72 / 501 fps | 0.936 / 0.501 | 0.936 / 0.501 | Yes |
| GoldSrc cap on (320, 0, −800) | (131.3, 0, −328.3) | Same | Yes |
| Q3 jump height at 125 / 91 / 333 fps | 48.5 / 44.6 / 54.6 | 125 beats 90; 333 has lowest gravity (search snippets only) | Direction only |

**Back hop tolerance (MEASURED)**
- Each late ground tick keeps 94%.
- From 352, the first hop gives 495, 453, 413, 376 or 341 with 0–4 late ticks.
- Growth needs a minimum speed of 238, 272, 316, 447 or 954 at 1, 2, 3, 5 or 8 late ticks. At 12 it is impossible.
- 3500 per axis is passed on hop 5.
- Sprint circling reaches 95% of its 494 u/s steady speed in 15 ticks (0.22 s).

**HL2 duck-jump lock (MEASURED)**

| Ledge height | Ground ticks, duck released | Speed kept |
|---|---|---|
| 0 | 0 | 100% |
| 2–20 | 1 | 94% |
| 30 | 4 | 78% |
| 40 | 8 | 61% |
| 50 | 12 | 48% |
| 55 | 13 | 45% |

With duck held, every height gives 0 ground ticks. I found no community figure to compare.

**Contact or probe landing.** P(contact) = max(0, 1 − probe/(v·dt)). Monte Carlo agrees with the formula.

| Case | P(contact) | Mean edgebug window at 320 u/s |
|---|---|---|
| HL2, 160 fall, 66.7 tick | 17% | 0.07u |
| Source, 268 fall, 66.7 tick | 50% | 0.60u |
| GoldSrc, 580 fall, 100 fps | 65% | 0.68u |
| GoldSrc, 580 fall, 250 fps | 14% | 0.01u |
| GoldSrc, 1000 fall, 100 fps | 80% | 1.02u |

- Edgebug is impossible above fps = v/2 (290 fps for a 580 fall). This agrees with community advice to lower the frame rate.
- Jumpbug is the mirror image: chance per fall = min(1, 2/(v·dt)). It is certain at 1000 fps up to 2000 u/s, matching the SourceRuns page.

**Quake 3 (MEASURED)**
- Overbounce at 125 fps: 43 of 1009 integer drop heights (4.3%), against 45.3 expected from 0.25/(v·dt).
- A 346u drop rebounds at 720. With 300 u/s forward, it becomes 743 horizontal.
- Strafing for 2 s from 320 with rounding: 755 at 3 ms, 708 at 8 ms, 690 at 4 ms, and **no gain at all at 1 ms**. Without rounding, all give about 714.
- Skimming: 600 u/s into a wall leaves about 0 without the timer and 600 with it.

**QuakeWorld and Quake 2 (MEASURED)**
- Random drops at 77 fps give a weak jump 30% of the time, averaging 18 instead of 270.
- ezQuake's source fixes this by clipping first and by `ktjump` (CODE).
- The Quake 2 lock hits 12% of jumps at 8 ms and lasts 144 ms.

**Others (MEASURED)**
- Source's 0.25 factor keeps 76% of the v² gain per hop in HL2 (356 rather than 367 from 320). It costs nothing at `airaccelerate 100`.
- Ducktap steady speed: 611, 678, 760, 1092 and 2184 at 72, 100, 125, 250 and 1000 fps. The GoldSrc hop cap is 544, which drops you to 354.
- Contact landing at (320, −268) on a downhill slope of 10, 20, 30 or 40° gives 356, 369, 356 or 320 horizontal.
- Ladder maximum is 400 u/s, or 100u of launch height.
- Toggling a 100 u/s push field every 2 ticks gives about 5,000 u/s² at 100 fps and 50,000 at 1000 fps.

**Discarded run:** my first Quake 3 port omitted the step-up code and showed timer landings turning fall speed into forward speed. That was an artefact.

## E. General chains and sliders

Useful ranges and "beyond" columns are MODEL unless section D measured them.

| Chain | Adds speed | Normal remover | Why it is skipped | Player times | Payout |
|---|---|---|---|---|---|
| Projection strafe | Accel along the wish direction | Speed limit | Limit tests the projection, not total speed | Turn rate | ~√t growth |
| Hop | Nothing | Ground friction | Jump runs before friction | Press tick | Keeps speed |
| Correction overshoot (back hop) | Cap excess applied along the view | The cap itself | Sign follows view, not velocity | Face backwards, swap to low cap | Doubles the excess |
| Landing conversion | Fall speed | v.z zeroed on landing | Contact clip happens first | Tick phase, slope | One-off boost |
| Energy-preserving clip (overbounce) | Fall speed | Clip to the floor | Rescale to old 3D speed | Drop height | Bounce or dash |
| Collision amnesia (skimming) | Nothing | Wall clip | Timer restores old velocity | Trigger the timer first | Passes lips and corners |
| Banked impulse | Repeated pushes | Friction, gravity, collision | Tick returns early | When to come free | Launch |
| Field toggling | Base velocity | Field exit | Exit converts it to velocity | Hull toggle rate | Fast linear gain |

| Slider | Original | Useful range | Beyond it |
|---|---|---|---|
| Tick length | 15 ms Source, 8 ms Q3, 10 ms GoldSrc | 2–30 ms | Short kills contact tricks; long makes them common |
| Air wishspeed cap | 30 (Portal 60) | 10–120 | High feels like free steering |
| Air accel | 10 (Portal 15, Q3 1) | 1–1000 | Saturates once accel per tick exceeds the cap |
| Ground probe depth | 2 / 1 / 0.25u | 0–8u | 0 removes overbounce; deep removes edgebugs |
| Air-to-ground v.z threshold | 140 / 180 / 250 | 0–400 | Low gives rampslides; high glues you down |
| Rising surface factor | 0.25 | 0–1 | 0 removes control while rising |
| Overshoot gain | 1 | 0–2 | 0 = 2004 style without a cap; above 1 grows faster than doubling |
| Cap ratio, earned to checked | 352/209 | 1–3 | 1 switches the back hop off |
| Boost fraction p | 0.5 / 0.1 | 0–1 | Raises both the push and the cap |
| Hop cap factor / penalty | 1.7 / 0.65 | 1–∞ / 0–1 | ∞ gives the original uncapped hop |
| Jump rule | set / add / add with minimum | choice | "Add" enables weak and boosted jumps |
| Jump buffer | latch or hold | 0–200 ms | Large makes hopping automatic |
| Collision-amnesia timer | 250 ms | 0–1000 ms | Long makes walls harmless to speed |
| Velocity rounding | 1 u/s (Q3), 1/8 (Q2) | 0–4 | Coarse changes gravity and blocks small accel |
| Blocked-speed redirect | 0 (TF2 0.25) | 0–1 | 1 converts all of it along the wall |
| Overbounce rescale | on | 0–1 blend | 1 is lossless |
| Stuck bank | unlimited | 0–max speed | Needs a safety clamp |
| Per-axis speed clamp | 3500 | up to 20,000 | Per-axis makes diagonals √2 faster |

## F. New techniques and combinations

MODEL unless noted.

1. **Backwards circle jump into back hop.** Circle at sprint, release sprint, crouch and jump backwards. Starting at 779 instead of 495 saves more than one hop.
2. **Ledge-safe hop.** Hold duck when landing on raised floors to avoid the jump lock.
3. **Ducktap under a hop cap.** Jump below the cap, ducktap above it.
4. **Zero-length ground tick** (DOCUMENTED, hldoc). On newer GoldSrc, a very high frame rate at landing gives dt = 0, so no friction.
5. **Hard landing, then lip skim.** Fall faster than 200 u/s, then cross low walls for 250 ms.
6. **Horizontal overbounce into strafe jumping.** 300 becomes 743, then hop.
7. **Phase-tuned landing.** Changing drop height by a few units selects contact or probe. A visible "tick phase" meter could make this learnable.
8. **Duck-jitter in a push field.** Needs a clamp or a cooldown slider.

## G. Still unknown

- **Portal's air move.** SourcePauseTool's values imply holding S brakes 39 u/s per tick, against 28.5 in HL2. SourceRuns says S can be held in Portal because its air accel is lower. These conflict, and I did not find Portal's code in the public SDK.
- **HL:Source back hop.** The wiki's game list omits it. The tool's test shows only ordinary strafing.
- **Third back hop.** 1353 (mine) against about 1360 (wiki) is unexplained.
- **Date of the HL2 limiter.** One forum post suggests around build 4104. I did not confirm it.
- **HL2 grenade and damage pushes.** I did not trace whether they clear the ground entity.
- **Overbounce heights.** I had no community table to compare. q3df.org and quake3world.com returned 403, and I skipped them.
- **Not re-read or simulated this round:** KZ formulas (prestrafe, stamina, count and weird jumps), CPM air control and double jump, Portal 2's air limit, water, and the hldoc ladder page. First-round rules stand unchecked.

## H. Sources

**Code**
- GoldSrc: [pm_shared.c](https://github.com/ValveSoftware/halflife/blob/master/pm_shared/pm_shared.c) — `PM_PlayerMove`, `PM_CheckStuck`, `PM_CatagorizePosition`, `PM_UnDuck`, `PM_Jump`, `PM_PreventMegaBunnyJumping`, `PM_FlyMove`, `PM_LadderMove`
- Source: [gamemovement.cpp](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/gamemovement.cpp) — `PlayerMove`, `FullWalkMove`, `CheckJumpButton`, `Duck`, `FinishUnDuckJump`, `CategorizePosition`, `TryPlayerMove`, `ClipVelocity`
- Source: [player.cpp](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/server/player.cpp) — `VelocityPunch`
- TF2: [tf_gamemovement.cpp](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/tf/tf_gamemovement.cpp)
- QuakeWorld: [pmove.c](https://github.com/id-Software/Quake/blob/master/QW/client/pmove.c) — `PlayerMove`, `JumpButton`
- ezQuake: [pmove.c](https://github.com/QW-Group/ezquake-source/blob/master/src/pmove.c) — `PM_CheckJump`
- Quake 2: [pmove.c](https://github.com/id-Software/Quake-2/blob/master/qcommon/pmove.c) — `PM_CatagorizePosition`, `PM_CheckJump`, `PM_SnapPosition`
- Quake 3: [bg_pmove.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c) — `PM_WalkMove`, `PM_GroundTrace`, `PM_CheckJump`, `PmoveSingle`
- Quake 3: [bg_slidemove.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_slidemove.c) — `PM_SlideMove`, `PM_StepSlideMove`
- [SourcePauseTool](https://github.com/YaLTeR/SourcePauseTool) — `spt/features/autojump.cpp`, `tas.cpp`, `playerio.cpp`, `spt/strafe/strafestuff.cpp`

**Pages**
- [hldoc](https://github.com/Matherunner/hldoc) — `source/duckjump.rst`, `game.rst`, `triggers.rst`, `surfing.rst`
- SourceRuns: [Accelerated Back Hopping](https://wiki.sourceruns.org/wiki/Accelerated_Back_Hopping), [Backwards Circle Jumping](https://wiki.sourceruns.org/wiki/Backwards_Circle_Jumping), [Edgebug](https://wiki.sourceruns.org/Edgebug.html), [Jumpbug](https://wiki.sourceruns.org/Jumpbug.html), [HL2 bunnyhop restriction thread](https://forums.sourceruns.org/t/hl2-bunnyhop-restriction/2845)
