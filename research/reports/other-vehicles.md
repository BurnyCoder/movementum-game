Read-only throughout: no files, clones or installs. My sims are simplified: flat plane, no walls. Figures marked "best" come from an input search, not typical play.

**Provenance flag:** `wipeout-hover` rests on phoboslab/wipeout-rewrite, which derives from leaked source. I did not read it. Replace that rule with a generic hover spring-damper or drop it.

## A. Corrections by id

1. **fzgx-snaking: cause confirmed, trigger added.** MEASURED ablation, average forward km/h at max-acceleration setting:

| Machine | Straight | Best weave (15–31 frame half-period) | Slip relief off | Limiter reads \|v\| instead of nose component | No slide-turn input |
|---|---|---|---|---|---|
| Fat Shark | 1026 | 1671 | 666 | 1666 | 765 |
| Black Bull | 988 | 1668 | 748 | 1662 | 869 |
| Blue Falcon | 952 | 1403 | 788 | 1402 | 913 |

   - It is loss cancellation. It is not a projection cap like air strafing; I tested that idea and it failed.
   - At human rhythm it needs the slide-turn state (all four corners sliding), not just L/R.
2. **fzgx-core.** Setting accelerator gain equal to 95 % of loss gives a closed form for the throttle-release speed: `v = 216·cbrt(3.78·(36+40·tsf)/(0.6+ap))` km/h. Mass cancels.
3. **mk-snaking (DS part wrong).** It counts four D-pad press *edges*: away, toward, away, toward. Each press must come at least 10 frames after the last counted one. That is 30 frames minimum from first counted press to ready. (CODE)
4. **mk-mini-turbo.**
   - Starting a boost of the same type never adds time; it only raises the timer. (CODE, DS and Wii)
   - In Wii, if several boost types run at once the last in the table wins, not the strongest: a ×1.3 zipper overrides a ×1.4 mushroom. (CODE, `KartBoost::calc`)
5. **rl-dodge-speedflip.** The dodge is applied along the car's forward direction *flattened to world-horizontal and renormalised*. It is full strength and horizontal at any nose pitch. (CODE)
6. **elytra: the 3.2 vs 3.5 question is settled as 3.2.** The documented climb recipe gives +3.5 blocks per cycle at 3.2 and +21.2 at 3.5. The wiki extract says about 3. (MEASURED)
   - The claim that losses prevent energy gain is wrong for eased pull-ups. A fixed two-angle cycle breaks even; easing the nose down gains height.
7. **satisfactory-hypertube.** Header constants cannot produce the gain. 110 cm/s² over 4 m at 15 m/s adds 0.29 m/s; about 3.05 is needed. Keep 1.203 as an empirical multiplier.
8. **gta3-mega-jump.** Truncation makes the multiplier depend on blend: ×120 at 0.1, ×124 at 0.25, ×127 at 1.0. (MEASURED from the existing excerpt)
9. **backwards-accel.** I found no text source tying it to Burnout. Name the block after the Half-Life 2 limiter.
10. **kirby-wall-dash.** WiKirby calls it "Spin Dash" and gives no speed for it.

## B. Ordered ticks (CODE)

**Rocket League (RocketSim, 120 Hz)**
1. Demolished: return early.
2. Wheel raycasts; tyre friction computed from *last* tick's engine, brake and grip values.
3. Ground = at least 3 wheels touching (anything).
4. Engine, steer, grip curves, sticky force.
5. Air torque if fewer than 3 wheels; otherwise flipping ends.
6. Jump → auto-flip → double jump or dodge → auto-roll.
7. Suspension, stored friction impulses.
8. Boost.
9. Position step.
10. Clamp to 2300 uu/s, *after* moving.

**Mario Kart DS (`AdvanceKartMotion`)**
1. Speed-limit goal (×1.3 in boost).
2. Limit rises at once, or falls ×0.951 per frame.
3. Drift, input, charge.
4. Forward speed.
5. Boost timers.
6. Gravity.
7. Rotate velocity from the nose by the slide angle.
8. Clamp to limit.
9. Steering loss (skipped while drifting).
10. Hop, move, collide.

**Mario Kart 64**
1. Slide-side steering counter.
2. Mini-turbo starts on leaving the drift.
3. Force = v_target²/25 + bonus, less turn penalty.
4. Linear drag.
5. Cap at 108 km/h.

**F-Zero GX (`car_phys_update`)**
1. Restart check.
2. Surfaces; momentum copied into body and thrust frames.
3. Steer torque.
4. Slide flags.
5. Four corner grips, measured at *half* the thrust yaw.
6. Engine: target, loss, slip relief.
7. Thrust along full yaw (≤45°).
8. Yaw limit (0.05 rad/frame grounded).
9. Air pitch, gravity.
10. Drag 8v², overflow check.
11. Move, rotate.

**F-Zero X (`Racer_UpdateFromControls`)**
1. Split velocity on body axes.
2. Damp ×0.997 / 0.996 / 0.94.
3. Boosts and pads.
4. Lean side force.
5. Grip subtraction.
6. Thrust, only below 2000 km/h.
7. Cap at 3000 km/h.

**Mario Kart Wii (`KartMove::calc`)**
1. Turn, drift, wheelie.
2. Standstill charge.
3. Boosts.
4. Acceleration. Airborne branch returns early: no acceleration, no steering loss.
5. Limit rises at once, falls 3 per frame.
6. Clamp, move.

**Elytra (20 Hz)**
1. Gravity minus level lift.
2. Falling → forward (10 %).
3. Pitch up: forward → climb (0.04, ×3.2).
4. Turn 10 % toward look.
5. Drag 0.99 / 0.98.

## C. Hidden state and timing

- **RL stall.** Opposite yaw and roll with no pitch gives a zero dodge direction. No impulse and no torque, but the flip state still damps vertical speed ×0.65 per tick (0.15–0.65 s). (CODE)
- **RL wall dash.** On a wall, the flattened side component points into the wall, so the wheels re-grip immediately. (CODE geometry; name mapping is MODEL)
- **RL wavedash window.** Landing within 18 ticks of the dodge avoids all vertical damping. (CODE)
- **RL dodge clock.** The 1.25 s timer starts only when the held jump ends. (CODE)
- **MKDS prolonged rocket boost: cause found.** All boosts share one timer. An item boost sets a flag that restores full speed off-road, cleared only when that timer reaches 0. A mini-turbo refreshes the timer but not the flag, so chaining keeps off-road immunity.
  - A mushroom has its own timer that clears the flag. That fits MarioWiki listing only rocket starts and dash panels. (CODE: `StartKartBoost`, `AdvanceKartBoost`, `AdvanceKartBoosts`)
- **MKDS.** Steering costs about 12 % speed only when *not* drifting. (Early return: CODE; 12 %: DOCUMENTED)
- **MK64.** The bonus climbs 20 % per tick for 31 ticks but decays only 1 % per tick. After a full charge pulse the counter restarts at 10, so the next needs 8 ticks, not 18. (CODE; I assumed exponential approach)
- **FZGX.** Response is zero on the frame boost is pressed, so that frame costs no engine loss. Pressing boost during lockout adds a frame. (CODE)
- **FZGX accelerator tap.** Re-pressing past 0.97 clears all sliding and grants full grip for the machine's grip frames. (CODE)
- **F-Zero X.** Sliding faster than 8 units/frame (173 km/h) charges a store for up to 100 frames, which then raises thrust as it drains. (CODE)
- **Crash Team Racing.** Powerslide, hang-time and start boosts *add* to reserves; super engine only raises them to a floor. The fire cap rises only for a higher level, or when reserves are empty. Above "sacred fire" speed, any boost off a super pad lowers it. (CODE)
- **Diddy Kong Racing.** Releasing A sets an "empowered" flag, but its only readers in `racer.c` select particles. The car's boost uses the same 2.0 drive factor either way. The claimed speed gain must come from elsewhere. (CODE, that file only)
- **MKW standstill boost.** 75 frames' hold → 30-frame boost, 1 frame of leeway. (CODE)

## D. Script results vs community figures

| Test | MEASURED | Community | Match |
|---|---|---|---|
| Elytra level glide ratio | 10.10 | 10.06 | yes |
| Elytra minimum airspeed, 30° up | 7.22 m/s | 7.2 | yes |
| Elytra rocket, level | 33.46 m/s | 33.5 | yes |
| Elytra climb recipe (dive 32.5°, lose 60, snap +50°, ease 0.5°/tick) | +3.5 blocks per 16.3 s | about 3 | yes |
| Same recipe, losing 70 | +0.3 | 60–70 advised | upper end barely works |
| Elytra best eased cycle | +0.60 m/s climb | none found | – |
| MKW charge frames | 55, then 61 | 270 / 570 thresholds | yes |
| MK64 straight | 70.6 km/h | not found | – |
| MK64 chained | 80.6 ceiling; 75–78 with 4–8 % turn penalty | not found | – |
| Hypertube 1–5 entrances | fit gives 53.7…112.4 km/h | 54…113.9 | within 1.5 % |
| Hypertube 14 entrances | 593 km/h; 2310 m at 45° | wiki distance fit 2059 m; example 1.7 km | wiki inconsistent |
| FZGX release speed, mid setting | sim 1235–1350; closed form 1065–1211 | 1100–1300 by weight | trend yes; sim about 100 high |
| FZGX release speed, max speed | sim 1270–1455; closed form 1129–1373 | same guide | same |

**FZGX shaking.** Alternating every frame made 6 of 8 machines grow until the 9990 reset. TASVideos describes "shaking" the same way. Crazy Bear gained nothing. At mid setting, only Black Bull (+16–19 %) and White Cat (+13 %) beat driving straight. Some best paths were up to 1250 m wide; Blue Falcon's was 42 m.

**MKDS snaking, relative to straight** (mini-turbo frames per kart not found, so swept):

| 50-frame cycle | Straight path | 15° weave |
|---|---|---|
| 20 boost frames | 1.13 | 1.09 |
| 40 boost frames | 1.25 | 1.21 |
| boost outlasts cycle | 1.30 | 1.26 |

**Limit memory.** Removing it matters little in DS (1.152 → 1.138, 42-frame cycle). In MK64 at 70 ticks it halves the gain (79.5 → 75.1).

**Rocket League kickoff (33 boost, best flip timing)**

| Spawn | Boost only | Front flip | Speedflip 30° | Speedflip 45° |
|---|---|---|---|---|
| Diagonal | 2.317 s | 1.992 | 1.958 | 2.008 |
| Straight | 3.142 s | 2.600 | 2.592 | 2.667 |

- Mismatch: a guide claims 0.1–0.15 s saved over a front flip; I get 0.01–0.03 s. My model gives the front flip ideal late timing and a free landing. With early flips (0.2–0.35 s, full boost) the gap is 0.23–0.31 s.
- One wavedash from 1410 uu/s cuts 8000 uu from 5.68 to 4.31 s; two reach supersonic, 3.97 s.
- A stall during a 600 uu fall extends it from 1.36 s to 2.06–2.31 s. Fall speed settles at 10 uu/s.

**F-Zero X, side force only, engine off (idealised instant yaw).** Held lean settles at 4.6 units/frame with the nose straight, but 24.9 (537 km/h) alternating ±10°. This game *is* a projection cap.

## E. Chains and sliders

Ranges are my suggestions unless marked original.

**1. Loss cancelled by sideslip (F-Zero GX)**
- Adds: engine reserve grows each tick.
- Should limit: loss proportional to speed. Fails because sin²(slip angle) scales it away.
- Player: alternates thrust yaw while sliding.
- Pays out: forward speed.
- Sliders: `slipRelief` 0.4 stock, 2.0 max setting [0–4]; `thrustYaw` 45° [0–90]; `gripYawFraction` 0.5 [0–1]; `slideGrip` 0.2 [0–1]; `quadDrag` 8 [0–30]; `overflow` reset / cap / wrap.
- On foot: run reserve, body lean as thrust yaw. 2D: thrust angle against travel angle.

**2. Projection-capped side force (F-Zero X)**
- Adds: side force. Limit reads only the body-side component. Player alternates yaw.
- Sliders: `sideForce` 1.0 lean, 5.0 double-tap [0–10]; `zeroAt` 8 / 6 units/frame [1–40]; `sideGrip` [0–2]; `limiterReads` side-component / full speed.
- 2D: a dash limited only along the facing axis.

**3. Boost raises the limit, limit remembers (karts)**
- Adds: strong acceleration to a raised limit. Should limit: the drop afterwards, which lags.
- Player: recharges before it fades.
- Sliders: `limitMult` DS 1.3, Wii 1.2 [1–3]; `limitFall` ×0.951, −3 per frame, or 1 % [instant–never]; `timerMode` max / add / replace; `chargeBy` time / press edges / slide counter; `minPressGap` 10 [0–30]; `kindFlagOutlivesSource` on/off; `conflictRule` strongest / last.
- On foot: slide-hop charge. 2D: works unchanged.

**4. Impulse now, cost later, landing cancels the cost (RL)**
- Sliders: `impulse` 500 [0–2000]; `costTime` 0.65 s [0–2]; `cancelContacts` 3 [1–4]; `flattenToWorld` on/off; `fallDamp` 0.65 [0–1]; `dampDelay` 0.15 s [0–0.65]; `zeroDirectionStillFlips` on/off.
- On foot: dive cancelled by a wall or floor touch.

**5. Asymmetric energy exchange (elytra)**
- Dive converts at 10 %; climb pays back 3.2×.
- Sliders: `climbFactor` 3.2 [1–8] (3.5 gives +1.2 m/s; 8 gives +23 m/s); `climbCost` 0.04; `easeRate` 0.5°/tick [0.1–5]; `dragH` 0.99; `dragV` 0.98.
- 2D: already 2D.

**6. Multiplying portal (hypertube)**
- Adds: ×1.203 per entrance. Should limit: friction 0.05, bends, 0.5 s same-entrance immunity; different entrances bypass it.
- Sliders: `gain` [1–2]; `immunity` [0–2 s]; `spacing`; `fpsDependence`.

**7. Corrupted multiplier on restore (GTA III)**
- Sliders: `storeScale` 127.5 [1–255]; `restoreDivides`; `blendAtSave` [0–2].

**8. Missing reaction (KSP kraken)**
- Slider: `reactionFraction` 1 physical, 0 drive.

**9. Coast is cheaper than drive (F-Zero GX)**
- Sliders: `coastLoss` 5 % [0–100 %]; `mismatchBrake` 0.15 [0–1].

## F. New techniques and combinations

- **Stall / hover** from a zero-direction dodge.
- **Terrain-immunity carry:** a special boost's flag kept alive by weaker boosts.
- **Slide-charge release** (F-Zero X): deliberate sideslip as a battery.
- **Accelerator-tap grip reset** (F-Zero GX).
- **PEAK glider + Play Dead:** glide, then ragdoll at once; forward speed spikes. The guide gives no figures. (DOCUMENTED)
- **"Snap boost"** from speedrun posts: release reverse in first gear near 3100 RPM for near-full boost from rest. The game is unidentified; do not attach it to Burnout. (DOCUMENTED, extract only)
- **Combinations to try (MODEL):** 1+9, build reserve sideways then coast; 4+3, dodge into a raised limit; 5+6, portal into glider; 2+4, alternating lean with landing cancels.

## G. Still unknown

- **Kirby wall dash:** no public C for machine wall or charge physics. I did not read SeanMott/KAR-Decomp (19.7 MB disassembly-style output).
- **Satisfactory:** headers ship without function bodies, so the 1.2× and frame-rate cause stay hidden. The wiki only says higher frame rate gains less.
- **PEAK, NFS Heat, World of Tanks, Big Rigs, Burnout:** no code or cause found. Existing force models remain MODEL.
- **KSP:** the forum refused access. Extracts mention landing gear clipped through a panel and phantom leg forces, no numbers.
- **F-Zero X:** many machine constants load from ROM at run time; grip and slide-charge strengths unknown.
- **MKDS:** per-kart mini-turbo frames not found. If the prolonged boost works, those karts' boost must outlast the snaking cycle (inference).
- **MK64 duration:** code says 31 ticks, MarioWiki 14 frames. Possibly 60 vs 30 fps counting; unverified.
- **Double Dash and CTR drain rate:** not traced. **MK8 fire hopping, Rhino recoil, MKW start-boost overcharge:** not reached.
- **Space flying:** traced in code, not simulated.

## H. Sources

- [RocketSim](https://github.com/ZealanL/RocketSim): `Car.cpp` `_PreTickUpdate`, `_UpdateJump`, `_UpdateDoubleJumpOrFlip`; `RLConst.h`; `btVehicleRL.cpp` `calcFrictionImpulses`
- [mkds-android](https://github.com/RonyxDumb/mkds-android): `kart_motion.c` `AdvanceKartMotion`, `UpdateKartSpeedLimitGoal`; `kart_drift.c` `StartKartBoost`, `AdvanceKartBoost`, `EndKartDrift`; `kart_participant_record.c` `AdvanceKartDriftCharge`; `kart_gravity.c` `ReduceKartSpeedByTurnRatio`
- [mk64](https://github.com/n64decomp/mk64): `player_controller.c` `update_drift_state_counter`, `func_8002A79C`
- [fzero-gx-decomp](https://github.com/karamzov123/fzero-gx-decomp): `coli_b.c` `car_phys_update`, `car_phys_calc_drive_force`, `car_phys_apply_drive`, `car_phys_apply_corner_grip`, `car_phys_apply_balance`, `car_phys_apply_drag`; `car.c` `CarCalc`; `machine_table.c`
- [fzerox](https://github.com/inspectredc/fzerox): `racer.c` `Racer_UpdateFromControls`; `macros.h`
- [Kinoko](https://github.com/vabold/Kinoko): `KartMove.cc` `calc`, `calcVehicleSpeed`, `calcSpeed`, `calcMtCharge`, `calcSsmtCharge`; `KartBoost.cc`
- [CTR-ModSDK](https://github.com/CTR-tools/CTR-ModSDK): `VehFire_1_Increment.c`
- [Diddy Kong Racing](https://github.com/DavidSM64/Diddy-Kong-Racing): `racer.c` `handle_racer_top_speed`
- [prismarine-physics](https://github.com/PrismarineJS/prismarine-physics): `index.js`
- [SatisfactoryModLoader](https://github.com/satisfactorymodding/SatisfactoryModLoader): `FGCharacterMovementComponent.h`, `FGPipeHyperStart.h`
- [hoshi](https://github.com/UnclePunch/hoshi): `machine.h`, `GKYE01.map`
- Wikis: [Elytra](https://minecraft.wiki/w/Elytra), [Kinetic energy](https://minecraft.wiki/w/Kinetic_energy) (climb recipe seen only in a search extract), [Hypertube cannon](https://satisfactory.wiki.gg/wiki/Tutorial:Hypertube_cannon), [Mini-Turbo](https://www.mariowiki.com/Mini-Turbo), [MKDS glitches](https://www.mariowiki.com/List_of_Mario_Kart_DS_glitches), [WiKirby](https://wikirby.com/wiki/Glitches_in_Kirby_Air_Ride)
- Guides: [TASVideos F-Zero GX](https://tasvideos.org/GameResources/GC/FZeroGX), [TASVideos MKDS](https://tasvideos.org/GameResources/DS/MarioKartDS), [SDA F-Zero GX](https://kb.speeddemosarchive.com/F-Zero_GX), [speedflip guide](https://www.trophi.ai/post/how-to-speed-flip-in-rocket-league), [PEAK glider](https://allthings.how/peak-glider-glitch-how-to-trigger-the-ragdoll-speed-exploit/), [snap boost post](https://www.speedrun.com/posts/uo538), [GTA III excerpt](https://pastebin.com/r541pviN)
