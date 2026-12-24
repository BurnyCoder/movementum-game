# Depth report: speed from explosions, recoil and damage

Labels: **CODE** = read by me. **DOCUMENTED** = a page says so. **MEASURED** = my script. **MODEL** = inference.

I wrote no files. The scripts assume a flat floor and no air control. Speeds are u/s, heights are units, and TF2 and HL2 ticks are 15 ms.

## (A) Corrections to existing rules, by id

**1. `rj-ground-vs-air`, `basic-rocket-jump`, `crouch-hull-scale`, `blast-impulse-self` (TF2): the airborne Soldier scale is 6 in dry air, not 10.**
- `CTFPlayer::OnTakeDamage` multiplies self blast damage by 0.6 when airborne and not `FL_INWATER`. Only afterwards does `ApplyOnDamageModifyRules` store the damage used for force. (CODE)
- So the force is D×0.6×10 in dry air, D×10 in water, D×5 on the ground.
- Maxima at D=90: 540 standing and 805 ducked. The 1000 cap is not reached in dry air. The "1289 u/s, 1038 u" ideal is wrong for dry air.
- `tf2_rocket_jump` in momentum-modes already had this right, so the two families contradicted each other.
- `abounce.sp` and Momentum's `mom_player.cpp` carry the same 0.6. (CODE)
- `FL_INWATER` is set from water level 1 (wet feet) and updated in player think. (CODE)

**2. `hl2-explosion-boost`, `hl2-smg-grenade-boost`: the vertical part is normally lost from the ground.**
- The upward push is clamped to exactly 250. The start-of-move test for leaving the ground is strictly `&gt; 250`. (CODE)
- One blast on a grounded player therefore never lifts them. vz is zeroed and friction acts on the rest.
- Vertical survives if any of these holds:
  - you are already airborne
  - two blasts land before the next move
  - jump is processed on that move (+160 adds)
  - a duck or unduck finishes that tick (threshold 140)
  - physics moved you (threshold 140)
- The push uses base damage, copied before difficulty scaling. Difficulty does not change it. (CODE)

**3. `hl2-prop-boost`: the missing formula, from `CBasePlayer::VPhysicsShadowUpdate`. (CODE)**
- Condition: the physics shadow touched an object, and |shadowVel − v| ≥ 10 (5 on rideable physics ground).
- Then v += shadowVel − clamp(shadowVel·v̂, ±|v|)·v̂, halved on alternate ticks.
- There is no cap. It is skipped on a jump frame and with `sv_turbophysics`.
- The gravity gun moves a held object at up to 1000 u/s, less for heavy ones.

**4. `damage-boost`, `hl-explosion-falloff`, `hl-handgrenade-boost`, `hl-satchel-boost`: Half-Life uses two different blast positions.**
- Falloff uses the pulled-out origin: 0.6×(D−24) along the surface normal, plus 1 up. That is 45.6 u for D=100 and 75.6 u for D=150.
- Direction uses `Center()`, computed from absmin/absmax. `CGrenade::Explode` writes `pev-&gt;origin` directly without relinking. (CODE)
- So direction should still use the resting spot. (MODEL: engine relinking is closed source.)
- Using one position for both makes a ducked player beside a floor grenade fly down instead of up (see D).
- Falloff distance goes to a random body point (view offset × 0.5–1.1). The effect is only 1–2 damage. (CODE, MEASURED)
- Damage is cut by armour and truncated to an integer before the push. (CODE)

**5. `trimp`: the single-clip formula s·sin(2θ)/2 is only the first tick.**
- While charging, the air cap is 750 and acceleration is up to 112.5 per tick. Forward speed refills on the ramp, so vz climbs toward 750·tanθ. (CODE inputs, MEASURED)
- Ramp length therefore matters. Without a charge the single-clip rule stands.

**6. `blast-jump-state`: your own grounded blast loses the state.**
- The flag is set after move n. The think before move n+1 still sees a ground entity and clears it, then you leave the ground. (CODE)
- A speedshot flight thus has no Market Gardener crit and no Mantreads control. jumpqol's `keepblaststate` patches exactly this.
- Enemy blasts keep the state, through a separate flag checked during movement.

**7. `speedshot`: confirmed, with a window of one tick.** A blast on the landing tick keeps 1000 of 1000 u/s. One tick later the walk clamp leaves 240. (MEASURED)

**8. `c-tap`: the open tick count is filled.** Jump is accepted 0–13 ticks after pressing duck. (CODE: 0.2 s, strict comparison)

**9. `rocket-jump-quake`: use 28 u, not 24.** Straight down at your feet, the distance to box centre is 28 u. That gives 53 damage and 424 u/s. (MEASURED; the QDQ article also says about 53.)

**10. `rocket-jump-q3`: add the following. (CODE)**
- Kick-off threshold is 10 u/s, and jump SETS vz to 270. The jump must therefore come before the blast.
- Missiles advance only on server frames.

**11. `gauss-boost`: now read in source.** Recoil direction includes punch angle. Single player restores the old vz. The rule stands.

**12. `conc-drop` (Fortress Forever): farther is stronger all the way to the 280 u edge.** A conc with exactly zero horizontal offset divides 0 by 0. (CODE)

## (B) Ordered path from blast to moved player

**TF2 / Source SDK 2013 (CODE)**
1. Player command: think (blast state may clear) → movement → weapon fire, sticky detonation and caber in PostThink.
2. A new rocket first moves next tick (16.5 u per tick) and explodes 1 u off the surface.
3. `RadiusDamage` handles others first, then the shooter with radius 121. Falloff is linear to 50%, using the nearer of centre and origin.
4. ×0.6 if an airborne, dry Soldier. ×0.75 for pipes, stickies, cannon and caber.
5. Force = D × hull factor × scale, capped at 1000. The ducked hull counts as 55 high (×1.49). Weapon push multipliers come after the cap.
6. Direction = centre − (blast centre − 10 z). Added to velocity after health loss.
7. Next move: vz &gt; 250 leaves the ground before friction, clamp and jump. Otherwise vz is wiped and horizontal speed is clamped.
8. On that same move, a standing jump adds 289, but a ducking jump SETS 289 and discards the blast's vz.

**HL2 (CODE):** same frame order. Scale is 5 standing and 10 ducked, cap 1000, upward part capped at 250, start-of-move threshold 250.

**Half-Life (CODE for the game DLL):**
- Damage → armour → integer cast → push (5 or 10 per point, cap 1000) → health.
- Every move begins with a ground check. vz &gt; 180 means airborne.
- Straight up, that needs more than 36 damage standing or 18 ducked.
- Jump SETS vz to 268.3, after the bunnyhop cap. Jumping after a boost can therefore cost horizontal speed.

**NetQuake (CODE)**
- The rocket is appended to the entity list and moves in the frame it is fired.
- `FL_ONGROUND` is not cleared by a blast. The next frame applies friction to all three axes, then jump still ADDS 270.

**QuakeWorld (CODE):** vz &gt; 180 means airborne, so after a normal rocket you can no longer jump. A blast of 180 or less can still be added to a jump.

**Quake 3 (CODE)**
- Player move → fire → missiles on the next server frame, with a 50 ms head start.
- Knockback = 5 per point, capped at 200 points, applied before self damage is halved.
- It also starts a 50–200 ms timer: no ground friction, and pre-collision velocity is restored.

**Fortress Forever / QWTF conc (CODE)**
- Velocity is SET with no line-of-sight test, and the ground flag is not cleared.
- FF ground threshold is 180, but effectively unlimited on the tick when jump is newly pressed.
- A jump right after a conc should then overwrite the vertical part. (MODEL)

## (C) Hidden state and timing

1. **Entity-list order (TF2).** Removing an entity moves the last one into its slot, so a rocket can be simulated before its shooter. The same input then gives 402 u instead of 605. (CODE, MEASURED) jumpqol's `sync` option exists to remove this randomness.
2. **The 250 = 250 coincidence (HL2).** The clamp and the threshold share one number. Raising the clamp slightly makes every grenade a launcher.
3. **One shared timer (Quake 3).**
   - Knockback and hard landing share `pm_time`. Landing faster than 200 u/s downward resets it to 250 ms without clearing the knockback flag, so friction stays off longer.
   - Conversely, a blast during a landing timer does not set the knockback flag. (CODE)
4. **Server frame phase (Quake 3).** At 20 Hz a floor rocket explodes 0–50 ms after the click, depending on phase. At 125 Hz it is 0–8 ms. (MEASURED)
5. **Velocity rounding (Quake 3).** At 8 ms per move, gravity 800 acts as 750, raising a rocket jump from 357 to 381 u. (MEASURED)
6. **Stale grenade bounds (Half-Life).** See A4.
7. **Unsaved charge timer (Half-Life gauss).** Quickgauss: the start time is not saved, so a loaded game reads as full charge. (DOCUMENTED)
8. **Push-trigger exit (Half-Life, Source).** Each exit converts the whole push into real velocity, ×(1 + dt/2). Rapid duck/unduck re-enters every other frame. (CODE in Source; DOCUMENTED for Half-Life)
9. **Charge lock (TF2).** Nothing can end a shield charge in its first 10% (0.15 s). (CODE)
10. **HL2 frag fuse** is checked every 0.1 s, so detonation is quantized. (CODE)

## (D) Script results against community numbers

| Case | Script | Community | Match |
|---|---|---|---|
| TF2 grounded, pitch 89°, stand / crouch | 416.3 / 591.3 | bcheck 416.3 / 591.3 | exact |
| TF2 best single crouch rocket jump | 605 u | "576 to 691 max" (Mapper's Reference) | consistent; table seen only in a garbled search summary |
| Same source, "448 vertical" | 344–376 standing | 448 | **no match**, condition unknown |
| TF2 caber, stand / crouch (hand calculation) | 472 / 728 | first-round reviewer | same |
| Quake self damage, straight jump | 53 | about 53 (QDQ) | match |
| HL2 two frags, standing | 1130–1250 | "1200–1400" (forum, via search summary) | roughly; 125 damage from the SourceRuns wiki, 250 radius assumed |

**TF2 jump timing (jump + duck, ticks after firing):**

| Jump tick | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Apex, dry | 560 | 582 | **605** | 402 | 128 |

- Jumping slightly after the shot is best, then there is a two-tick cliff. Firing 8 ticks after the jump gives 376.
- With the in-water factor, the best is 1005.
- Best range from a 240 u/s run, no air strafe: pitch 66°, about 1200 u.
- A grounded blast falls below 250 at about 51 u horizontal distance standing and 67 u ducked.

**HL2 (400 forward, 400 up requested):**

| Situation | First-move result | Apex |
|---|---|---|
| Grounded, one blast | 376 forward, 0 up | 0 |
| Jump on that tick | 400, 401 | 137 |
| Two blasts in one tick | 800, 496 | 208 |

**Half-Life, D=100 floor grenade 24 u away:**
- Standing: 222 sideways, 426 up. Ducked: 605 sideways, 706 up.
- With the pulled-out position used for direction, ducked would give 550 *down*.

**Quake family, straight down:**
- NetQuake best is 284 u, jumping 2 frames after the click at 72 fps. One frame later is still 276, two frames later 97.
- Quake 3: 381 u with jump and click together at 125 Hz, 166 u if the jump is late.

**Conc**
- FF drop conc at 100 / 200 / 280 u: lateral 690 / 1080 / 1176, vertical 1035 / 1620 / 1764.
- QWTF peaks at 1440 at 240 u.
- FF hand-held, by time after the jump: 0 s → 1101 up, 0.1 s → 773, 0.2 s → 445, apex → 0.

**Trimp while charging:**

| Slope | First tick | After 5 ticks | Limit |
|---|---|---|---|
| 30° | 325 | 428 | 429 |
| 40° | 369 | 569 | 621 |

**Push trigger, 200 u/s, alternating frames:** 2000 u/s after 200 ms at 100 fps, or 20 ms at 1000 fps. (MODEL of the hldoc equation)

## (E) General chain of swappable links

source → distance and falloff → direction → state multiplier → cap → write mode → ground gate → what amplifies it later

| Link | Slider | Originals | Useful range | Beyond the original |
|---|---|---|---|---|
| Source | base power | 90 TF2, 100–120 Quake family, 100–150 HL | 0–500 | the cap hides it unless also raised |
| Source delay | projectile speed, fuse | 900–1100 u/s; 3–3.8 s | 100–5000 | slow means pogo-style timing; instant removes timing skill |
| Falloff | floor at edge | 0.5 TF2, 0 HL and Q3 | −1 to 1 | negative means farther is stronger, like conc |
| Falloff reference | box / centre / random point | per game | choice | box reference makes hugging the blast free |
| Direction bias | upward offset | 10 TF2/HL, 24 Q3, 0 Quake | −50 to 100 | high values send every blast up |
| Reference split | direction uses old or new blast spot | old in HL | toggle | new spot pushes ducked players down |
| Ground multiplier | on-ground scale | 5 | 0–20 | equal to air removes the need to jump |
| Air multiplier | dry / wet | 6 / 10 | 0–30 | wet above dry makes puddles launch pads |
| Crouch multiplier | hull factor | ×1.49 TF2, ×2 HL | 1–4 | quickly saturates the cap |
| Cap per blast | total / upward | 1000 / 250 (HL2) | 100–5000 | a low cap makes many small blasts better than one big one |
| Write mode | add / set / multiply | add; set (drop conc); ×2.74, ×4.10 (hand-held) | choice | multiply grows exponentially |
| Ground gate | vz needed to leave | 10 Q3, 180 HL/QW, 250 TF2/HL2 | 0–400 | above the cap, blasts only slide you |
| Jump mode | add / set | add NetQuake, TF2 standing; set Q3, HL, TF2 ducking | choice | set makes a late jump destroy the boost |
| Friction pause | duration | 0; 50–200 ms Q3 | 0–1000 ms | long values give free ground sliding |
| Phase | blast before or after move | after | toggle | shifts every timing window one tick |
| Later amplifier | air cap, air acceleration | 30, 10; 750 charging | 30–2000 | a high cap turns ramps into tanθ launchers |

**What removes it:** friction and clamp (one grounded tick), a set-type jump, TF2 air dash (SETS velocity), another drop conc.

**Order rule:** set → add → multiply keeps everything. Multiply → set loses it.

## (F) New techniques or combinations

All follow from code. I found no community confirmation, but did not search for each one.

1. **Puddle rocket jump (TF2).** Airborne with the wet flag still set gives scale 10: 1005 u instead of 605. A search summary of a tf.gg post mentions the same 0.6 versus 1.0 rule.
2. **HL2 unduck launch.** Finish a duck or unduck on the move after the blast, and the 140 threshold lets the 250 through.
3. **HL2 double-blast lift.** Two blasts between moves give 500 up while standing still.
4. **Quake 3 hard-landing slide.** Blast, then land hard within 200 ms. A 600 u/s slide still has 600 at 200 ms after landing, against 167 without the blast. (MEASURED on the timer model)
5. **Charge trimp on long ramps**, using the refill in A5.
6. **Charge air strafe (TF2).** Ideal turning gives 1188 u/s after 1 s and 1352 after 1.5 s. Probably only Tide Turner turning allows it. (MODEL)
7. **NetQuake late jump.** The stale ground flag forgives a jump one frame after the blast.
8. **Enemy crit surf (TF2).** Pushes on others use damage after crits, so a crit rocket reaches the 1000 cap (90×3×6 = 1620). Self crits do not help. Disguised spies get no push. (CODE)

## (G) What stays unknown, and why

- **TF2 base damages.** Weapon scripts are not in the SDK. Rocket 90 is supported by the exact bcheck match. Sticky 120 is still an assumption.
- **HL2 grenade damage and radius.** The repo's `skill.cfg` lacks them and the code defaults are 0.
- **GoldSrc engine order** (grenade think versus player command) and absmin relinking: closed source.
- **TFC conc:** closed. FF's constants are its authors' fits.
- **VPhysics shadow speed:** the solver is closed, so the prop boost law has a known form but its input is not predictable.
- **Network jitter:** 0, 1 or several commands per server tick shift phases. Not simulated.
- **Pages skipped after a 403:** Valve Developer Wiki and one speedrun.com thread. The Mapper's Reference figures need a human check.

## (H) Sources

**Source SDK 2013**, base https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/
- `server/tf/tf_player.cpp`: `OnTakeDamage`, `OnTakeDamage_Alive`, `ApplyPushFromDamage`, `TFPlayerThink`
- `shared/tf/tf_gamerules.cpp`: `RadiusDamage`, `ApplyToEntity`, `ApplyOnDamageModifyRules`
- `shared/tf/tf_gamemovement.cpp`: `ChargeMove`, `GetAirSpeedCap`, `AirMove`, `AirDash`, `CategorizePosition`
- `shared/tf/tf_weaponbase_gun.cpp`: `FireRocket`
- `shared/tf/tf_weaponbase_rocket.cpp`: `Explode`
- `shared/tf/tf_weapon_bottle.cpp`: `CTFStickBomb::Smack`
- `shared/tf/tf_player_shared.cpp`: `EndCharge`, `UpdateChargeMeter`
- `shared/gamemovement.cpp`: `PlayerMove`, `FullWalkMove`, `CategorizePosition`, `StepMove`
- `shared/baseplayer_shared.cpp`: `UpdateUnderwaterState`
- `shared/takedamageinfo.cpp`: `AdjustPlayerDamageTakenForSkillLevel`
- `server/player.cpp`: `OnTakeDamage_Alive`, `VPhysicsShadowUpdate`, `PostThink`
- `server/player_command.cpp`: `RunCommand`, `CheckMovingGround`
- `server/physics_main.cpp`: `Physics_RunThinkFunctions`
- `server/entitylist.cpp`: `CSimThinkManager`
- `server/triggers.cpp`: `CTriggerPush::Touch`
- `server/hl2/weapon_physcannon.cpp`: `CGrabController`
- `server/hl2/grenade_frag.cpp`: `DelayThink`-style fuse loop and timer

**Half-Life**, base https://github.com/ValveSoftware/halflife/blob/master/
- `dlls/combat.cpp`: `TakeDamage`, `DamageForce`, `RadiusDamage`
- `dlls/player.cpp`: `TakeDamage`
- `dlls/ggrenade.cpp`: `Explode`
- `dlls/cbase.h`: `Center`
- `dlls/gauss.cpp`: `StartFire`, `Fire`
- `dlls/triggers.cpp`: `CTriggerPush::Touch`
- `pm_shared/pm_shared.c`: `PM_PlayerMove`, `PM_Jump`

**Quake**, https://github.com/id-Software/Quake
- `QW/progs/combat.qc`: `T_Damage`, `T_RadiusDamage`
- `QW/client/pmove.c`: `PlayerMove`, `JumpButton`, `PM_CatagorizePosition`
- `WinQuake/sv_phys.c`: `SV_Physics`, `SV_WalkMove`
- `WinQuake/sv_user.c`: `SV_AirMove`, `SV_UserFriction`
- https://github.com/id-Software/Quake-Tools `qcc/v101qc/client.qc`: `PlayerJump`

**Quake 3**, https://github.com/id-Software/Quake-III-Arena/tree/master/code/game
- `g_combat.c`: `G_Damage`, `G_RadiusDamage`
- `g_missile.c`: `G_RunMissile`, `fire_rocket`
- `g_active.c`: `ClientThink_real`
- `bg_pmove.c`: `PM_GroundTrace`, `PM_Friction`, `PM_DropTimers`, `PmoveSingle`
- `bg_slidemove.c`: `PM_SlideMove`

**Conc**
- https://github.com/fortressforever-2013/fortressforever-src: `ff_grenade_concussion.cpp` (`Explode`), `ff_gamemovement.cpp` (`CheckJumpButton`), `gamemovement.cpp` (`CategorizePosition`)
- https://github.com/QWTF/server `scout.qc`: `T_RadiusBounce`

**Community**
- https://github.com/bakapear/bcheck (`getVelFromAngle`)
- https://github.com/chrb22/abounce
- https://github.com/chrb22/jumpqol
- https://github.com/momentum-mod/game (`mom_player.cpp`)
- https://github.com/Matherunner/hldoc (`weapons.rst`, `damage.rst`, `explosions.rst`, `triggers.rst`)
- https://quake.speeddemosarchive.com/quake/qdq/articles/ZigZag/explosive.htm
- https://wiki.sourceruns.org/HL2weapons.html
- https://forums.sourceruns.org/t/grenade-jumping/2519
- https://wiki.teamfortress.com/wiki/Jumping
- Search summary only, page not opened: https://tf.gg/post/1010352/why-does-water-affect-explosion-jumping
