**Scope and evidence.** Nothing was written, cloned or installed.
- CODE = source I read. DOCUMENTED = a page or data dump says so. MEASURED = my script. MODEL = my guess.
- TF2 "CODE" is 5xp/parkour, an open Momentum Mod fork that recreates TF2, not Respawn's code. The Mirror's Edge (ME) facts come from an analysis document based on decompiling the retail game; I read only the document.
- I skipped GitHub re-uploads of ULTRAKILL's game source.
- speedrun.com and overwatch.fandom refused access, so I skipped them.

## (A) Corrections by id

**lurch**: Momentum's fixed push is its own variant. TF2/Apex form, on a new direction-key press in the air:
- `target = |v|·normalize(lerp(v, w·|v|, k))`, `v += clampLength(target − v, 0.7·sprint)`.
- k = 0.7 until 0.2 s after the last jump, then linear to 0 at 0.5 s (CODE `PerformLurchChecks`, `RedirectVelocity`; DOCUMENTED ApexRuntime).
- Clamp: 170 u/s in TF2, 209 in Apex. No lurch above about 1100–1300 u/s in Apex (DOCUMENTED).

**tf2-slide-hop** (CODE):
- Entry needs 200 u/s and ends below 125. Boost = clamp(400 − speed, 0, 150).
- The 2 s cooldown restarts on every slide entry, boosted or not. Constant hopping therefore never regains the boost.
- Decay is ×0.7 per second plus 50 u/s².
- Missing skip penalty: jumping within 0.1 s of landing costs 12 u/s (never below 450) and gives 0.75 jump height.
- Missing refund: jumping before the duck finishes removes the boost. A boosted jump at 298–350 u/s is raised to 350.
- Apex: +172.5 capped at 460. Jumping within 1.0 s of landing costs up to 100 u/s, never below 299 (DOCUMENTED).

**tf2-wallrun-kick** (CODE):
- Up speed is raised to 230, not added.
- Out push is 205, scaled down to 0.2× when both look and input point into the wall. Input push is 75.
- Falling off a wall gives +70 outward and 0.2 s of coyote time, and the coyote wall jump adds 205 more.
- So crouch kick, edge boost, end boost and forced end boost are one mechanic: 70 + 205 = 275. This fills four review.missing items.
- `upWallBoost` is a top-up to 250, only after a jump. The same wall is allowed only from lower height.

**tf2-grapple**: values to add (DOCUMENTED, cvar dumps): accel 1000; speed ramp 50→800 over 1.5 s; pull delay 0.2 s; initial impulse 350, with initial vertical speed ×0.4; detach loss 300 with a 430 floor; airborne-on-rope speed 420 and accel 650.

**superglide**: confirmed. It is a slide-jump at mantle exit. Jump must fall in the last 0.15 s, crouch exactly one user command later. Result: 460 horizontal plus a fresh jump.

**me-wallboost**: replace the model (DOCUMENTED, `WallRunJump.StartMove`). With p = wall normal · view direction (2D):
- along-wall speed × (0.1 + 0.9(1 − p)); outward = 120 + 400p; height = 100 + 60p.
- This is two tricks. Looking slightly INTO the wall (p &lt; 0) multiplies speed. Looking away (p → 1) sets about 520 uu/s whatever you had, which helps only slow players.

**me-sidestep-boost**: replace the model (DOCUMENTED, `TdMove_DodgeJump`): v = ±600·right + 0.3·v, vz = 300, with the direction fixed in world space at entry. Turn 90° and it becomes forward speed, skipping the slow acceleration curve.

**me-kickglitch**: I found no platform object in the documented logic. Kicking from a wallrun rotates velocity 33° off the wall and multiplies it by 1.2. The animation end forces at least one frame of Walking state, and jump is legal on that frame (DOCUMENTED). A trainer's source jumps on the first tick where physics equals Walking (CODE `kickglitch.cpp`).

**tribes-ski**: the 16.2 m/s sketch misses the key term. With forward held downhill, Torque's `Player::updateMove` adds `move·J·(move·n)` sideways plus `J·n.z` up. Pointing straight downhill, that is a jump exactly along the surface normal (CODE; Torque3D gates it behind `jumpTowardsNormal`). See D.

**karlson-rigidbody** (CODE):
- Holding jump disables counter-movement, slide brake and speed clamp together.
- The 20 limit is per look axis, so turning in the air gains speed without limit.
- Crouch push has no cooldown.

**dark-messiah-pause-launch**: replace both models with pauseboosting.
- SourceRuns documents it for Half-Life 2 based games: stand on a physics object with some speed and spam pause. Each pause roughly doubles speed. It is mainly an old-engine trick.
- The Dark Messiah tutorial binds a mouse button to `pause`. That both are the same trick is my inference (MODEL).

**deadlock-corner-boost**: the current data dump has `citadel_corner_boost_strength 0.6` and a dedicated corner boost sound (DOCUMENTED). It now looks like a tuned feature, not only an exploit. `citadel_wall_jump_fatigue_recovery` is 1, while the wiki says 1.25 s.

**deadlock-slide-hop**: the window has two sides. Jumping before 0.5 s of slide is penalised, except on the first slide. After 0.75 s (1.0 s after a dash jump) friction jumps from 0.1875 to about 3.19 (0.69 after a dash jump).

**doom-eternal-rail-boost**: keep as MODEL. The routing document separates ramp stacks, "stuck" slope boosts, dash boosts, "Xiae" boosts and rail boosts.

**gauss-ballista-boost, fallen-times-air-hop, alyx-flying**: still unsupported.

**crysis-circle-jump**: no change beyond the earlier verdict.

## (B) Ordered ticks

**TF2 (CODE, 5xp)**
1. Half gravity (skipped on a wall).
2. Jump check, before friction: skip penalty, slide refund, round-up to 350.
3. Ground only: slide friction or normal friction.
4. Move:
   - wall: friction 4/s, then accelerate toward 340;
   - ground: accel 2500;
   - air: accelerate 500 toward cap 60, move, then lurch.
5. Categorise ground. Landing resets air jumps and starts a slide if crouched, so the boost lands on this tick.
6. Half gravity.

**Apex mantle exit (DOCUMENTED)**
1. Grab phase: jump leaves the wall.
2. Pull phase (last 0.3 s): jump is ignored until the last 0.15 s.
3. Jump accepted, then crouch one command later gives the slide boost.
4. Lurch window restarts.

**Mirror's Edge (DOCUMENTED)**
1. Controller: input, then acceleration, then move requests.
2. Timers.
3. Automatic moves (wallrun, climb, vault, grab).
4. Pre-physics: velocity snaps along the wall, size unchanged.
5. Physics, in sub-steps of at most 0.05 s. Walking zeroes vz. Falling uses V = V0 + 2a·dt, so real gravity is 1600, not 800.
6. Move tick.

**Tribes (DOCUMENTED plus Torque CODE)**
1. Jump, if contact was within 256 ms.
2. Jet.
3. Gravity.
4. Ground force, only on the tick after contact.
5. Move, then remove velocity into the surface.

**Karlson (CODE)**
1. Extra gravity.
2. Counter-movement (returns early if airborne or jump held).
3. Jump.
4. If crouched, grounded and jump-ready: down force 3000·dt and return.
5. Per-axis cap, then input force. Air: ×0.25 forward, ×0.5 sideways.

**Deadlock**: order not public. Known states: ground dash sets velocity, air dash adds an impulse, dash jump sets 611 u/s in a window 0.3–0.5 s after the dash starts and still works off a ledge.

## (C) Hidden state and timing

- **Lurch clock** is keyed to the last jump of any kind, including wall jumps and superglides. Mantles and ziplines do not stop it (DOCUMENTED).
- **Deadslide** is the duck transition: jumping up to 33 ticks at 165 fps (0.200 s) loses exactly the boost; 36 or more keeps it (DOCUMENTED).
- **Extended slidehop** works because waiting past 0.1 s avoids the skip penalty's height cut (CODE).
- **Apex jump fatigue**: height ×0.3 until 0.14 s on the ground, full at 0.735 s. Coyote jumps and falls do not fatigue (DOCUMENTED).
- **Spring jump**: if already rising fast, an air jump adds 0.5 of its speed instead of replacing it (CODE `DoAirJump`).
- **Side jump**: the air jump reuses the lurch function with k = 1 and target speed 180 (CODE).
- **ME landing**: after a jump, landing speed is clamped to take-off speed − 65 uu/s. Walking off a ledge has no such clamp. Speed above 720 survives only in the air.
- **ME landing frame**: holding forward gives one frame of 6144 uu/s² acceleration, worth 0–3.7 km/h depending on sub-frame timing.
- **ME early kicks are better** because the camera still points into the wall (p &lt; 0) and is then pulled out with a 0.2 s time constant.
- **ME Walking frame** also clears the 2 s timer that blocks re-using the same wall.
- **ME coil** lifts the body 60 uu at 240 uu/s and lasts until landing. It gives no speed.
- **ME slide** has no time limit, but leaving it halves speed.
- **ME skill roll** ends near 11 km/h and needs 1.6 s to return to 21.4 km/h, so the claimed roll boost is not supported.
- **Pause in Source** (public SDK 2013): `ProcessUsercmds` runs commands at once with buttons cleared, and `RunCommand` sets frame time to 0. `PostThinkVPhysics` then replaces 0 with 0.1 s (about 6.7 ticks) when computing the physics-shadow target. `VPhysicsShadowUpdate` adds shadow velocity only when touching a physics object. That matches the "stand on a prop" requirement. The link to doubling is my inference (MODEL).
- **Deadlock zipline drop**: crouching off removes air drag for 2 s, then drag is 0.25 instead of 0.2. A normal jump is allowed for 0.14 s. The data has matching drag-suppress and drop-speed fields.
- **Deadlock short-slide penalty** may be extra air drag after a slide jump. The slide data has fields for exactly that (MODEL).

## (D) Script results

**Superglide** chance = 1 − |gap·fps − 1|, floored at 0. This is the trainers' own formula, so it is not an independent test. Human spread is my assumption; aim is perfect.

| fps | spread 5 ms | 10 ms | 15 ms |
|---|---|---|---|
| 30 | 88% | 76% | 65% |
| 60 | 76% | 55% | 40% |
| 144 | 48% | 27% | 18% |
| 300 | 26% | 13% | 9% |

**Lurch** at 260 u/s, clamp 212.3, against ApexRuntime's captures:

| Press angle | Mine | Published |
|---|---|---|
| 15 / 30 / 45 / 60° | 10.5 / 21.1 / 31.9 / 43.0° | 10.5 / 21.1 / 31.9 / 43.0° |
| 90° | 51.1°, 227.8 u/s | 51.0°, 227.5 |
| 120° | 54.2°, 177.4 | 54.3°, 177.0 |
| 90° at 460 u/s | 27.3° | 27.0–27.4° |

Mismatch: a back press at 299 gives 87–90 by script and 82 measured. ApexRuntime's 60 fps clamp of 217.6 explains it.

**Tap strafe through 180°**, Apex clamp, from 460 u/s:

| Tap angle | Taps | Speed left |
|---|---|---|
| 30° | 9 | 460 |
| 45° | 7 | 410 |
| 90° | 5 | 211 |

Many small taps are lossless. Apex captures also show constant speed over 15–23 taps.

**Slide-hop balance, TF2**, 60 Hz: perfect strafing settles near 1590 u/s, half efficiency near 810, quarter near 460. With a 0.1 s slide per hop the perfect figure falls to about 700. I found no community steady-speed figure to compare.

**Apex fatigued hop**: strafing gains about 45 u/s per hop and the penalty removes it, so speed cycles between 299 and about 344.

**Wall-kick chain, TF2**, realigning with lurches (three forward taps, no loss):

| Ticks on wall | Gain at 500 u/s | Gain at 800 u/s | Steady speed, 205 kick | Steady speed, 275 kick |
|---|---|---|---|---|
| 1 | +79 | +47 | 1352 | 1500 |
| 2 | +50 | −1 | 791 | 911 |
| 3 | +23 | −46 | 596 | 701 |
| 4 | −1 | −88 | 495 | 592 |
| 5 | −24 | −126 | 463 | 524 |

This agrees with the community grouping of 1, 2–3 and 4–5 tick kicks. It assumes the 75 input push points along travel.

**Skiing**, 5 s from rest, Tribes 1 constants, m/s:

| Slope | Run | Hop, no key | Hop, forward held | Frictionless |
|---|---|---|---|---|
| 10° | 11.3 | 0.3 | 17.7 | 17.4 |
| 20° | 12.0 | 9.3 | 32.2 | 34.4 |
| 30° | 13.1 | 13.9 | 45.8 | 50.2 |

A purely vertical hop throws away half the slope gain, because the jump itself pushes back uphill. A jump along the normal keeps all of it. No community figure was found.

**Mirror's Edge**:
- Jump apex 124 uu and 0.7875 s airtime (retail 1.24 m, 0.775–0.800 s).
- Dodge from rest 21.6 km/h (retail 21.60). From 5.91 and 8.42 km/h: 23.37 and 24.13, both exact. From 9.89: 24.57 against 24.42.
- Kicks from 26 km/h looking 7.8°, 12° and 17.9° into the wall: 29.3, 30.9 and 33.2. The cited retail kicks read 29.86–35.78. The document leaves two readings (38.98 and 33.99) unexplained.
- At a constant p = −0.2 the chain grows about 18% per kick: 30.6, 36.2, 42.7, 50.4 (MODEL beyond the first).

**Karlson**, assuming mass 1 and a 0.02 s step:
- Crouch-sliding gains speed only above about 15°.
- Air turning takes 20 m/s to 64 m/s in 2 s.
- Each crouch press adds 8 m/s.

**Deadlock**:
- Slide-hopping from 611 u/s without strafing gives 480, 377, 296, so it dies after two hops (376 is needed to slide).
- A zipline drop at 700 u/s keeps 700 after 2 s, against 469 with normal drag.
- Mismatch: 295 u/s at gravity 800 gives a 54 u jump; the wiki says 45.
- With a 700 cap and an assumed 268 u/s impulse, the best strafe-dash angle is 45° at 611 u/s, 64° at 1000 and 77° at 2000. That fits two wiki statements but not the third (50° at low speed), where my model says 0°.

## (E) General chains

| Chain | Speed source | Limit skipped | Cancel | Gate | Payout |
|---|---|---|---|---|---|
| Exit-boost | Slide boost | Ground friction | Mantle end → jump → crouch | One command | Fresh jump + boost |
| Stacked wall exit | Fall-away push | Single-kick size | Wall end → coyote wall jump | 0.2 s | 70 + 205 |
| Redirect | Any impulse | Air accel cap | Key press after any jump | 0.2 / 0.5 s | Free turn |
| Projection | Wall kick, dash, strafe | Speed cap along one axis | Look or dash off-axis | View angle | Growth over the cap |
| Forced state | Kick ×1.2 | Needs-ground rule | Animation end → jump | One frame | Second jump |
| Late or early hop | Slide or run | Landing penalty | Slide → jump | Min and max time | Kept speed |
| Normal-jump ski | Slope gravity | Contact friction | Land → jump along normal | 256 ms | Full g·sinθ |
| Drag hole | Zipline, tether | Air drag | Drop → dash or wall jump | 2 s | Kept speed |
| Zero-time step | Shadow correction | Time scaling | Pause on prop | Touching a prop | ×2 per pause |

**Sliders (original; suggested range):**
- Lurch: strength 0.7 (0–1), full until 0.2 s (0–2), ends 0.5 s (0–5), clamp 0.7×sprint (0–unlimited).
- Slide: boost 150 (0–1000), boost cap 400 (200–3000), cooldown 2 s (0–5), restart-on-entry on/off, kept per second 0.7 (0–1.1, above 1 gains), refund on/off.
- Landing penalty: 12 u/s (−50–200, negative rewards), window 0.1 s (0–1), floor 450, height ×0.75 (0.1–1.5).
- Fatigue: height ×0.3 (0–1), recovery 0.735 s (0–3).
- Superglide: gap 1 command (0–5), input rate 60 (10–1000), buffer 0 (0–100 ms).
- Wall exit: fall-away 70 (0–500), out 205 (0–1000), coyote 0.2 s (0–1), wall friction 4 (0–10).
- ME kick: along-wall slope 0.9 (0–2), base out 120 (0–600), look bonus 400 (0–1200), allowed look-in 20° (0–60).
- Dodge: impulse 600 (0–2000), kept speed 0.3 (0–1).
- Ski: jump direction 0 vertical to 1 normal (Tribes 1 while steering downhill), ground force 40 (0–100).
- Drag hole: 2 s (0–10), drag after 0.25 (0–1).
- Pause: substitute step 0.1 s (0.015–1), gain per pause 2 (1–4), cap 3500.

## (F) New techniques and combinations

- **Beamer** (ME): turn around or sidestep off a wall climb once horizontal speed passes 1000 uu/s. **Strang**: jump on the exact frame the next move starts. Both are one-shot tools in a trainer (CODE; cause of the speed unknown).
- **Zip launch** (Deadlock): crouch on the one tick when the zipline snaps you in; 1300–5900 u/s, best perpendicular to bends (DOCUMENTED).
- **Edge boost** (Deadlock): wall jump on a vertical edge as late as possible, 1–2 ticks.
- **Slide storage / crouch storage** (Deadlock): crouch held in the air buffers a slide; crouch held before leaving the ground stores "never slide".
- **Mantle glide → superglide → wall jump** (Deadlock): about 550 u/s exit, lenient timing.
- **Dash jump cancel** (Deadlock): an ability cast during the window cancels the dash jump and leaves a normal jump.
- **ULTRAKILL** (DOCUMENTED): walk 16.5, slide 24 (cap 72), dash 49.5, slam 100, whiplash 60 u/s; dash jump costs 2 of 3 stamina, regenerating 0.7/s. Slam storage: a wall jump cancels the slam but its stored force pays out on the next landing jump.
- **Search extracts only**: Warframe bullet jump 14.5 m/s, aim glide 3 s, reset by wall latch. Overwatch Lúcio wall-jump lift changes with view pitch: 4.12, 6.54, 9.12 m/s.
- **Combinations worth testing** (MODEL):
  - ME into-wall kick, then lurch to realign, then the next wall.
  - Superglide into a zipline drag hole.
  - Normal-jump skiing with the slide boost refund off.
  - Pause doubling before a strafe dash.

## (G) Still unknown

- **Doom Eternal**: rail-boost rule, dash speed, ballista impulse. The best page is behind a bot check.
- **Half-Life: Alyx flying**: no written source; only the physical "Height Adjust" trick is documented.
- **Fallen Times**: no written source at all.
- **Dark Messiah dagger boosts**: named in the tutorial, not explained there.
- **Neon White**: no numbers found.
- **Deadlock**: dash impulse, wall-jump speeds and slope acceleration. Field names are public; I found no value file.
- **Mirror's Edge**: beamer cause, and the community coil boost (30 against 26 km/h).
- **Not opened**: slant boost, fzzy strafe, and Titanfall's own code (leaked only).
- **Karlson**: rigidbody mass and timestep are scene settings, so its figures scale.

## (H) Sources

- https://github.com/5xp/parkour — `mp/src/game/shared/momentum/mom_gamemovement.cpp`: `FullWalkMove`, `CheckJumpButton`, `CheckPowerSlide`, `PowerSlideFriction`, `PerformLurchChecks`, `RedirectVelocity`, `DoAirJump`, `DoWallJump`, `WallRunMove`; values in `movevars_shared.cpp`
- https://github.com/momentum-mod/game — same file, original variant
- https://github.com/ixbh/ApexRuntime — `docs/MOVEMENT-MEASUREMENTS.md`, `docs/MOVEMENT-MODEL.md`, `sheets/constants.tsv`
- https://apexmovement.tech
- https://github.com/AngryGroceries/Apex_Superglide_Practice_Tool, https://github.com/Limegrass/superglide-rs
- https://github.com/TF2SR/TF2SR-Wiki — speedrun glossary
- https://github.com/Syampuuh/Titanfall2 (`pilot_base.set`), https://github.com/240hz/ApexConfigs (`cvar.txt`)
- https://github.com/dragon-fish/parkour-game — `docs/mirrors-edge-deep-research/`, files 03, 04, 05, 08, 15
- https://github.com/connorfrancey/memenu — `src/features/trainer/`: `kickglitch.cpp`, `beamer.cpp`, `strang.cpp`
- https://github.com/TorqueGameEngines/Torque3D — `Engine/source/T3D/player.cpp`: `Player::updateMove`
- https://floodyberry.wordpress.com/2008/02/24/tribes-1-physics-part-two-movement/
- https://github.com/DaniDevy/FPS_Movement_Rigidbody — `PlayerMovement.cs`: `Movement`, `CounterMovement`, `Jump`, `StartCrouch`
- https://github.com/ValveSoftware/source-sdk-2013 — `player.cpp`: `ProcessUsercmds`, `PostThinkVPhysics`, `VPhysicsShadowUpdate`; `player_command.cpp`: `RunCommand`
- https://wiki.sourceruns.org/en/Source/Pauseboosting, https://wiki.sourceruns.org/Stucklaunching.html
- https://docs.google.com/document/d/1geHlGogsYJYGLcy9iH6tw854CabpKA78t8io_Qqwo9s (Dark Messiah)
- https://docs.google.com/document/d/1RmqMuKAeif_nkbcG4293H224fvL6Gig3qy2Ir8Z5mlQ (Doom Eternal)
- https://github.com/IDemmoI/deadlock-wiki-notebooklm — `wiki_pages_en/`
- https://github.com/SteamTracking/GameTracking-Deadlock — `DumpSource2/convars.txt`; schemas `CAbilitySlideVData`, `CAbilityDashVData`, `CAbilityJumpVData`, `CCitadel_Ability_ZipLine_VData`
- https://ultrakill.wiki.gg/wiki/Movement
- Search extracts only: https://wiki.warframe.com/w/Maneuvers, https://overwatch.fandom.com/wiki/L%C3%BAcio
