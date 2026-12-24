# Report: 3D adventure and platform games other than Mario

No files were written. Labels are CODE, DOCUMENTED, MEASURED (my script) and MODEL (guess). TWW runs at 30 Hz, OoT at 20 Hz.

## A. Corrections to existing rules

- **oot-ess-hess**: the turn rate of 6.59°/frame is wrong. `Math_ScaledStepToS` also applies the ×1.5 update-rate factor. The real rate is 0x708 = 9.89°/frame = 198°/s, halved in water (CODE, MEASURED). `Math_StepToF` is not scaled, so deceleration stays 8.0/frame.
- **oot-superslide**: a negative invincibility timer or a replaced action is not the whole story. The missing link is the put-away wait state, which holding shield keeps alive (B2).
- **oot-bomb-hover**: blast growth 8/frame and radius 80 are now CODE, not placeholders. Add a 10-frame blast that can hit again each frame.
- **tww-superswim**:
  - The reversal test is 135°, not 180°. A flip just over 135° still charges −2.12/frame, against −3 at 180°.
  - Letting go of the stick permanently multiplies speed by 0.6–1.0, depending on animation phase.
- **bfbb-cruise-boost**:
  - Minimum speed is 0.1 (`zMain.cpp` default, ini can override), not 5.
  - The source line multiplies by last dt. That would turn 7 u/s into the 0.1 minimum. Two sibling functions divide, so use division. This function is only 86.7% matched, so that is strong inference, not proof.
  - The 18.9 u/s falling cap limits the step, not stored velocity, so speed survives the fall.
- **bfbb-hyper-jump**: TASVideos says it turns horizontal speed into jump height, anywhere you exceed walking speed (DOCUMENTED). The jump code has no horizontal term (CODE), so the cause is elsewhere, probably in the undecompiled player update.
- **sonic-spindash / sadx-spindash-rebuff**: a new charge starts at max(current speed, 2.0), not at a fixed base (CODE).
- **crash-zipzag**: treat −6.2×max after 90 frames as an upper bound. It needs about 174° of error every frame. A greedy 8-direction policy gave −4.9×; alternating back-left/back-right gave −3.8× (MEASURED).
- **crash-slide-spin-jump**: a TASVideos post gives NTSC slide 18.43×9 frames, spin 12.29×12 (average 14.92); PAL slide 22.53×8, spin 15.02×9 (average 18.55). Our PAL spin count of 10 differs from its 9.
- **botw-bullet-time-bounce / windbomb**: the ×20 now has a plausible code basis (C6).

## B. Ordered frames

**B1. Wind Waker superswim (CODE)**
1. Save old stick and advance the animation.
2. Read the stick, add camera angle.
3. Check water entry.
4. Run the swim action:
   - If the stick is more than 135° from facing, facing and travel angle both snap to it. Otherwise facing eases by diff/17, clamped to 6.6–27.5°/frame.
   - accel = 3·stick·cos(new − old facing).
   - target = 18·stick². If target &lt; speed, ease down. Else if accel ≠ 0, add it, with an upper cap only. Else decay 2%, clamped to 0.5–2.0/frame.
5. Displacement = speed × (0.6 + 0.4·|cos(π·frame/end)|) / (1 + 0.35·air used).
6. Move, collide, clamp to the surface.

Negative speed grows because the cosine is negative after the snap and there is no lower clamp. Land movement floors that cosine at 0, which is the missing guard.

**B2. Ocarina superslide (CODE)**
1. Invincibility timer steps toward 0.
2. Copy speed to the actor, apply gravity, move (×1.5), collide.
3. Damage/shield check: a shielded blast sets speed −18 and yaw = facing. If the timer is ≥ 0, it also starts the recoil action (−8/frame).
4. Floor check.
5. Read stick, run the action.

Chain:
- Pressing A on a grabbable object starts `WaitForPutAway`, which never writes speed.
- It ends only when the upper-body action finishes, and the shield upper action never finishes while R is held.
- So −18 lasts as long as R is held.

**B3. ESS and HESS (CODE)**
- One idle frame costs 8 (−18 → −10).
- Then `TurnInPlace` runs. It never writes speed, and the source marks this as a bug.
- Entry needs stick magnitude &lt; 20 and more than 4.4° to turn. It ends when the turn completes.
- Full −18 needs the hit to land during TurnInPlace with a negative timer, from roll frames or Nayru's Love.

**B4. Megaflip (CODE)**
- The flip sets a flag that skips air control. A normal fall clamps to ±6 at once.
- With a negative timer, the blast sets −18 mid-flip and nothing reduces it.

**B5. Bomb hover (CODE)**
- An airborne hit starts a *grounded* recoil action.
- The floor check then finds: no ground, action not airborne, sword still active. It restores last frame's position and zeroes speed, every frame.
- Vertical velocity keeps falling but never shows. A new backflip resets it.

**B6. Cruise boost (CODE unless marked)**
1. Animation callbacks run before the old position is saved.
2. The bowl callback therefore reads last frame's *total* displacement, turns it into velocity along facing, and sets a bowling flag.
3. Normal running writes a separate displacement register, not velocity.
4. Total step = velocity step + running step + platform motion + push-out.
5. Only the toss-end callback clears the flag. The cruise bubble swaps the animation, so that callback never runs.

Both buttons must land on the same frame, because the cruise launch whitelist of 37 animation states has no bowl state.

**B7. Crash 1 zigzag (CODE)**
1. Pick an acceleration row and a direction from the raw D-pad.
2. Air: speed += accel·cos(error), upper cap only. Heading turns at most 11.2°/frame. Beyond 174.4° of error it brakes instead.
3. Ground: heading snaps, and more than 90° stops you.
4. Velocity = speed × scale(raw buttons) × heading, with scale 1.277 on diagonals.

Alternating wins because the diagonal bonus follows the *buttons* while travel follows the *lagging heading*.

## C. Hidden state and timing

1. **Superswim animation aliasing** (CODE + MEASURED). Animation rate grows with |speed|, so the phase wraps.
   - Phase freezes near |v| ≈ 806 and 1634.
   - It alternates near 392 and 1220, which produces net drift while charging. Drift peaked at 1,792 units in frames 400–450, against about −90 per 50 frames early on.
2. **Shallow-water charging** (CODE). Air drains only when the floor is ≥175 below the surface, and swimming needs depth &gt;90. Between those depths charging has no time limit.
3. **Superswim target button** (CODE). Holding Target with the stick against the travel angle zeroes negative speed in one frame.
4. **OoT second speed register** (CODE). On ice or hover boots, real speed chases commanded speed by only 0.35/frame.
5. **OoT sword-active flag** (CODE). It also skips the airborne speed clamp.
6. **BotW time factor** (CODE for each fact, MODEL for the link to the tricks).
   - `getInvDeltaTime` returns 1/(time factor × dt). A body moved by target position in 0.05 slow motion gets ×20 velocity.
   - Bodies can opt out of the global time factor.
   - The slow-motion multiplier drops instantly but recovers by about doubling each frame: 0.05→0.1→0.2→0.4→0.8→1.
   - This fits the ZSR page: some contacts escape slow motion and act about 20× stronger, and cancelling on the first contact frame is best (DOCUMENTED).
7. **BotW freeze** (CODE; that this *is* Stasis is MODEL).
   - Freezing stores velocity, zeroes it, multiplies mass by 1000 (or 20), and removes gravity. Unfreezing restores the stored velocity.
   - Frozen bodies refuse time-factor changes.
8. **Stasis bounce** (DOCUMENTED). The crate must hit the shield on frames 3–7 of the ground jump.
9. **SADX launch pad** (DOCUMENTED, TAS). Breaking the spindash just before a pad keeps launch speed through the knock-out animation.

## D. Script results against community numbers

| Quantity | Script | Community | Verdict |
|---|---|---|---|
| Superswim charge | −3/frame: −450 at 5 s, −900 at 10 s | 3/frame | match |
| Best release, neutral | 63% of air | about 2/3 | match |
| Best release, ESS hold | about 50% | none found | new |
| Best distance, neutral | 455,860 units (4.6 quadrants) | none found | – |
| Best distance, ESS | about 402,000 | none found | – |
| Superswim ESS loss | 0.157–0.167/frame | 0.11 | **mismatch** |
| Superslide | −18 = 540 u/s, 3× run | −18 | match |
| ESS ladder | −10, −8, −6, −4, −2 | MM guide −10 to −2 | match |
| Hover per backflip / sidehop | 21 / 6.75 units | none found | – |
| Hover, hostile lock-on | 16.8 / 5.1 units | none found | – |
| Ice coast from −18 | 52 frames, 708 units (normal: 45) | none found | – |
| Cruise boost, run 7, repeated | 7, 14, 21, 28… u/s | "stackable" only | direction matches |
| Air zigzag, flip every 1/2/3 frames | 1.265 / 1.241 / 1.202 | earlier review 1.265 | match |
| Ground zigzag | 0.903 | 0.903 | match |
| Spindash 2→10 | 20 frames | none found | – |
| Spindash re-charge | average 9.99, against 6.39 over 2 s for one dash | "faster", no number | direction matches |

- **Neutral versus ESS**: neutral has the higher ceiling but depends on release phase. Around frame 500 it ranged from 207,000 to 441,000 (mean 348,000), while ESS averaged 395,000. ESS is the reliable choice.
- **Cruise boost stacking** assumes velocity is not wiped on the ground. That code is not decompiled.
- **Spindash**: the seed and the 2.0 minimum are CODE. The +0.4/frame and cap of 10 come from two reimplementations, which disagree on the base (2 versus 5). The simulation also assumes you can re-press every frame, which is probably why the TAS alternates B and X (MODEL).

## E. General chains and sliders

**1. Signed charge** (superswim, zipzag)
- Adds: accel × cos(error), negative when reversed.
- Missing limit: a cap on one side only.
- Re-trigger: flip again.
- Held: displacement cancels while alternating.
- Pays out: stop flipping.

| Slider | Original | Range |
|---|---|---|
| accel per frame | 3 | 0–20 |
| snap angle | 135° | 90–180; at 180 it never charges |
| lower cap | none | none to −18 (fixes the glitch) |
| release decay | 2% clamped 0.5–2 | 0–10 |
| charge budget | 900 frames | 60–unlimited |
| phase loss at release | 0.6–1.0 | 1.0 removes luck |

**2. Unwritten-speed state** (superslide, ESS, HESS, megaflip)
- Adds: an external hit sets speed.
- Missing limit: friction lives in specific actions, and the current action has none.
- Held: a button or an unfinished turn keeps the state alive.
- Pays out: moving while "waiting".

| Slider | Original | Range |
|---|---|---|
| hit speed | 18 | 5–100 |
| friction per action | 8, or 0 in the bugged state | 0–10 |
| hold condition | shield, or turn left | any button |
| turn rate | 198°/s | 20–720; slower means a longer ESS |
| second-register chase | 0.35 on ice | 0.05–8 |

**3. Position freeze with re-jump** (bomb hover)
- Sliders: freeze on/off, jump velocity 5.8, gravity −1, blast radius 80, growth 8, duration 10 frames.

**4. Displacement re-read** (cruise boost)
- Adds: velocity = last displacement / dt, on top of a separate running step.
- Missing limit: a minimum, but no maximum.
- Re-trigger: bowl again.
- Held: the flag that a swapped animation never clears.
- Sliders: re-read gain 1 (0–1.5; above 1 is exponential), running share 1 (0 stops stacking), minimum 0.1, include push-out on/off.
- With push-out included, 1 unit of depenetration in one 60 Hz frame gives 60 u/s. This is the bridge to the "stuck in wall" glitch family.

**5. Raw-input bonus with lagging heading** (zigzag)
- Sliders: diagonal scale 1.277 (1–2; at 2.0 the ratio is 1.94), turn rate 11.2°/frame (1.5–180), flip period 1–8 frames.
- Slower turning is *faster*: 3°/frame gives 1.275, 48° gives 1.089, instant gives 0.903.

**6. Seeded charge** (spindash)
- Adds: +0.4/frame.
- Missing limit: each charge starts from current speed, so nothing is lost.
- Sliders: seed fraction 1 (0 = fixed base; best average falls to 7.66), step 0.4, cap 10 (none = unlimited), roll drag 0.008.

**7. Time-rate mismatch** (bullet-time bounce, windbomb; MODEL)
- Adds: velocity computed in slow time, then spent in normal time.
- Sliders: slow factor 0.05 (0.01–1), recovery frames 5, share of bodies that ignore slow motion, cancel delay in frames.

**8. Freeze and store** (stasis)
- Sliders: impulse per hit, freeze time, frozen mass multiplier (20 or 1000), restore old velocity on/off.

**9. Decay restart / cooldown cancel** (Heroes kick, glider pumping, dive boost)
- Adds: the strong first frames of a move.
- Missing limit: decay or cooldown belongs to the move, and switching away clears it.
- Sliders: cooldown 32 frames, reset on switch on/off, decay curve.

**10. Gain above 1** (item sliding, see F)
- v′ = gain·v − constant. Sliders: gain 1.2 (0.9–1.5), constant 9. The threshold is constant/(gain − 1) = 45. Below it speed dies; above it speed explodes.

## F. New techniques and combinations

- **TWWHD item sliding** (DOCUMENTED). Positive speed v′ ≈ 1.2v − 9; negative with neutral stick ≈ 1.2v + 9. From 46, speed passes 1000 in 38 frames (MEASURED). It can lead into a superswim.
- **BotW bow-lift smuggle slide** (DOCUMENTED). Flicking the stick left and right while carrying an object gains speed toward Link's back. More than 1 neutral frame ends it. It looks like chain 1, but the cause is unpublished.
- **BotW super launch** (DOCUMENTED). Opening the paraglider on a lag frame doubles speed. Crash similarly stretches some slide or spin frames ×1.5 during lag. Both suggest a "lag frame" block.
- **BotW skew bounce** (DOCUMENTED). A slope tilt is stored during a shield surf and spent later as a launch elsewhere.
- **BotW cryo bounce** (DOCUMENTED). A rising ice block replaces the enemy; the gain is horizontal only.
- **Glider and Tulin pumping** (DOCUMENTED). Closing and reopening the glider near the end of a gust keeps gust speed.
- **Majora's Mask rolling HESS** (CODE). Rolling into a blast counts as a block without a shield. OoT's matching check is broken and never fires.
- **A Hat in Time slope dive cancel** (DOCUMENTED). Works at any point of a slope slide and carries its speed, unlike the dive boost, which must follow landing.
- **Sonic Heroes** (DOCUMENTED). Light dash sets 15 units/frame. Switching to Tails and back clears the kick cooldown and also cancels the light dash while keeping speed.

Untested combinations worth building (MODEL):
- superslide onto ice (chain 2 + second register)
- shallow-water charge with an unlimited budget
- cruise boost read during a wall push-out
- freezing an object during bullet time so it keeps the slow factor

## G. Still unknown

- **Superswim ESS 0.11**: 0.111 = 3 × 2/54 exactly, but a stick value of 0.037 is below the 0.05 threshold in the code. Unresolved.
- **BFBB hyper jump, and whether velocity is wiped on the ground**: `zEntPlayer_Update` and `zEntPlayer_Move` are not decompiled.
- **BotW trick formulas**: only the physics layer is decompiled. No player, bomb or bullet-time call site was found.
- **TotK launches**: sources describe a plank-and-Recall launch, since patched, but give no speeds. The best glitch encyclopedia loads its data by script, so I could not read it.
- **Sonic '06 super speed**: no usable source. The decompilation has no movement code.
- **Sonic Heroes kick impulse and decay**: not decompiled and not published.
- **A Hat in Time**: no numeric values found.
- **Warframe**: the wiki gives 14.5 m/s for bullet jump and 3 s of aim glide, but I found no friction value.
- **Crash N. Sane Trilogy**: no technical source for its zigzag.
- **HESS window**: the code allows about 2 frames. The MM guide gives both 1–2 and 1–6.
- **Tarzan-style swinging**: nothing new beyond round one.

Skipped after refusal: speedrun.com posts, the Zelda Dungeon wiki (403), the SA2 Fandom wiki (402).

## H. Sources

**Code**
- https://github.com/zeldaret/tww
  - `src/d/actor/d_a_player_swim.inc`: `setSpeedAndAngleSwim`, `procSwimMove`, `procSwimWait_init`
  - `src/d/actor/d_a_player_main.cpp`: `execute`, `setNormalSpeedF`, `setSpeedAndAngleNormal`, `posMoveFromFootPos`
  - `d_a_player_HIO_data.inc`, `JUTGamePad.cpp`
- https://github.com/zeldaret/oot
  - `z_player.c`: `Player_UpdateCommon`, `func_808382DC`, `func_8083AA10`, `Player_Action_WaitForPutAway`, `Player_Action_TurnInPlace`, `func_8083BCD0`, `func_8083DFE0`
  - `z_lib.c`: `Math_ScaledStepToS`; `z_actor.c`: `Actor_UpdatePos`; `z_en_bom.c`
- https://github.com/zeldaret/mm (`z_player.c`)
- https://github.com/bfbbdecomp/bfbb
  - `zEntPlayer.cpp`: `BbowlCB`, `BbowlTossEndCB`, `DblJumpCB`, `CalcJumpImpulse`
  - `zEntCruiseBubble.cpp`: `check_launch`; `xEnt.cpp`: `xEntApplyPhysics`, `xEntBeginUpdate`; `zMain.cpp`
  - Match status: https://decomp.dev/bfbbdecomp/bfbb
- https://github.com/wurlyfox/c1 (`src/gool.c`: `GoolObjectControlDir`, `GoolObjectPhysics`, `GoolObjectRotate`)
- https://github.com/zeldaret/botw
  - `physRigidBody.cpp`: `getInvDeltaTime`, `freeze`, `setTimeFactor`, `addToWorld`
  - `physRigidBodyMotionEntity.cpp`: `freeze`; `VFR.cpp`: `TimeSpeedMultiplier::update`
- https://github.com/LuckyLuke00/sadx-decomp (`sonic.c`: `SonicCheckStartSpin`)
- Reimplementations, not original code: https://github.com/cuckydev/SonicOnset-Source (`Spindash.cs`, `Physics.cs`, `PlayerParam.cs`), https://github.com/GurekamDhillon/sadx-sa2b-rs (`motion.rs`)

**Pages**
- https://www.zeldaspeedruns.com/twwhd/tech/item-sliding
- https://www.zeldaspeedruns.com/botw/techniques/ — `bullet-time-glitches`, `wind-bomb`, `stasis-launch`, `stasis-bounce`, `skew-bounce`, `super-launch`, `bow-lift-smuggle-slide-blss`
- https://www.zeldaspeedruns.com/totk/tech/movement
- The ZSR superswim, superslide, ESS and MM HESS guides were read earlier in this task; I no longer have their exact URLs.
- https://tasvideos.org/GameResources/GC/SpongeBobSquarepantsBattleForBikiniBottom
- https://tasvideos.org/Forum/Posts/503309 (cruise boost; URL form inferred from the post number)
- https://tasvideos.org/Forum/Posts/444682 (Crash slide and spin)
- https://tasvideos.org/4078S (SADX), https://tasvideos.org/6646S (Heroes)
- https://ahatintime.wiki.gg/wiki/Basic_Movement and https://wiki.warframe.com/w/Maneuvers (both read as search excerpts this round)
