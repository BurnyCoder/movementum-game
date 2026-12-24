Nothing was written, cloned, installed or changed. Every simulation is my JavaScript port of the decompiled code, not an emulator run. MODEL marks inference.

**Shorthand:** fv = forward speed (negative = backwards), vy = vertical speed, H = headroom minus Mario's 160 height, ny = floor normal y. SM64 runs at 30 frames/s with 4 quarter steps per frame.

## A. Corrections to existing rules

**sm64-blj**
- The code allows one long jump **per frame**, not one per two frames. A needs a fresh press, so real input tops out at 15/s. Pausing to refresh the press gives 30/s. CODE `act_long_jump_land`, `common_landing_cancels`; DOCUMENTED (SDA) for 30/s.
- The window is 5 landing frames. Z must be held, or the A press is deleted. CODE
- The seed speed is about −14.1 to −15.8, not −16. Air drag (0.35) and the +2 recovery below −16 set that balance. MEASURED
- With the stick neutral, landing applies no friction to negative speed. With the stick held on a floor under 15° (default surface), it multiplies by 0.98. CODE
- When the landing timer expires, stick held → walking with the stored speed intact; stick neutral → fv = 0. CODE `act_long_jump_land_stop`
- What wipes the speed (CODE):
  - an air "hit wall" result with fv ≤ 16, which also covers out-of-bounds, hitting a ceiling while falling, and *facing* a wall
  - entering a slide (cut to 100)
  - entering water (÷4)
  - Shindou/iQue versions, which zero negative speed on landing
- Backing into a wall does **not** register, because the test uses facing, not motion. CODE `perform_air_quarter_step`

**sm64-hyper-speed-walk**
- The "submerged steep slope" is a **60-unit band**. The slide flag needs y &gt; water − 40, and the water plunge needs y &lt; water − 100. CODE
- Break-even slopes are 40.3° (default), 24.0° (slippery) and 12.0° (very slippery). MEASURED
- Speed is kept because a blocked ground step only stops movement. The heading still turns 11.25° per frame. CODE

**sm64-wallkick**
- Any fv &gt; 16 against a real wall enters the air-hit-wall state, including ≥ 38. The hard knockback comes later.
- The first-frame kick lasts exactly **1 frame**, not 3. A missing return makes the state run twice in one frame.
- Four later frames follow, and those kicks leave at fv 24. The first-frame kick keeps full incoming speed. CODE `act_air_hit_wall`

**sm64-parallel-universe**
- Only floors and ceilings wrap (16-bit cast). Walls and water boxes use floats, so copies have no walls, and moving-object surfaces unload. CODE `surface_collision.c`

**sm64-quarter-steps**
- A blocked ground step keeps speed. An upward ceiling hit cancels that quarter's movement and zeroes vy only.
- The first floor in list order within 78 units above Mario wins, not the highest one. CODE

**P13-tunnelling:** confirmed. Backing through a wall happened at −434 against a predicted 400. MEASURED

**10k glitch (missing list)**
- It does not grow each frame, and the threshold is not 20,000.
- The slide loss factor turns negative at 9,100 / 9,500 / 9,700, depending on surface.
- That gives **one** reversed frame (30,000 → −62,700), then the 100 cap returns it to about −90. MEASURED from `update_sliding`

**Pedro spot (missing list):** a floor–ceiling gap of 160 or less blocks horizontal movement on landing but keeps speed. A moving floor or ceiling with a gap of 0–150 squishes instead. CODE

**sms-movement**
- Tick rate is settled at **120 ticks/s**: 4 per rendered frame, each doing one quarter step. CODE `TMarDirector::direct` (dt = 600/30, minus 5 per tick)
- "Overspeed decays five times slower" is a unit error. It is −0.2 per tick, or 0.8 per 1/30 s against SM64's 1.0. CODE
- The broad jump **is reachable**: A during turbo dash with fv &gt; 59 assigns fv 80, vy 30. CODE `TMario::running`
- Air speed is clamped to 80 by **magnitude**, so a backwards jump loop is capped. Roof contact zeroes speed. CODE `jumpProcess`
- Running resets negative speed to 0. CODE `doRunning`
- Wall jump *assigns* fv 24, so there is no first-frame bonus. It works at any point in the wall slide. CODE

**smo-long-jump-roll**
- `PlayerActorHakoniwa.cpp`, the main player file, is an empty stub, and `ObjUtil` has only a header. So roll control, vector and the long-jump mover are **not readable**.
- Treat roll boost and vector rules as constants plus MODEL.

**signed-clamp-pattern**
- Add three siblings: the late cap (travel happens before the cap), the facing-based wall test, and "assign instead of multiply".
- Sunshine is the ready-made fixed variant.

## B. The ordered frame (SM64, CODE)

1. Clear moving surfaces, then move platforms and reload them.
2. Apply platform displacement to Mario: x, z and yaw only, **never y**.
3. Detect object collisions.
4. Update Mario:
   1. Read buttons and stick. Push out of walls (radius 50 at +60, then 24 at +30). Find floor, ceiling and slope flags. Decrement the wall-kick and double-jump timers.
   2. Handle special floors and object interactions.
   3. Run the action loop. An action that switches state can run the new state in the **same frame**.
5. Set Mario's platform, only if he is within 4 units of the floor.
6. Check instant warps.

**Ground quarter step (×4)**
1. next = position + ny × velocity/4.
2. Push out of walls: radius 24 at +30, then 50 at +60.
3. No floor → stop, speed kept.
4. More than 100 above the floor → leave the ground.
5. Ceiling under 160 → stop, speed kept.
6. Otherwise snap to the floor.

**Air quarter step (×4)**
1. next = position + velocity/4.
2. Push out of walls: radius 50 at +150 and at +30.
3. No floor → "hit wall", or landed if already low enough.
4. At or below the floor → landed. Horizontal movement applies only if the gap exceeds 160.
5. Head above the ceiling: rising → vy = 0 and this quarter is cancelled; falling → landed or hit wall.
6. Ledge grab check.
7. Wall counts only if within 45° of dead ahead.

Landing breaks the loop. Gravity applies **after** all four steps: long jump and slide kick 2, default 4, terminal 75.

**Sunshine tick:** input → current planes → ride platform → collision → state machine (one quarter step plus gravity 0.8) → nozzle force. Nozzle recoil therefore acts on the next tick. CODE `playerControl`, `perform`

## C. Hidden state and timing

**Backwards long jump**
- Order on a landing frame: steep push-off → slide check → timer → A press → left ground → friction → ground step. Pressing A therefore skips friction. CODE
- The long jump multiplies by 1.5 and caps only at +48. CODE `set_mario_action_airborne`

**What holds Mario in place**

| Setup | Condition for a 1-frame hop | Label |
|---|---|---|
| Low ceiling | H &lt; 7.5 (= 30/4) | MEASURED |
| Elevator | rises ≥ 7.5/frame; basic elevator tops out at 10 | MEASURED, CODE |
| Stairs, slopes | floor rises under each quarter step | MEASURED |
| Pedro spot | gap ≤ 160 | CODE |

The elevator works because its vertical speed is never given to Mario. He starts below the floor and lands on the first quarter step.

**Endless stairs:** steps are 51.2 deep and 25.6 high (26.57°). The warp shifts Mario by (−205, +410), exactly 8 steps, and is disabled at 70 stars. CODE

**Slopes limit themselves:** speed is wiped when the floor rise per quarter exceeds 108, so the maximum is about 432/tan θ. MEASURED

**Other speed that survives (CODE)**
- Dive-slide rollout keeps negative speed.
- Walls and turning do not touch negative walking speed. Only +1.1 per frame does.
- A crouch slide allows a long jump only in its first 30 frames.
- Forward air speed above 32 still gains +0.15 per frame with the stick forward.

**Position tricks (CODE, position not speed)**
- Ledge grab probes 60 units into the wall and needs a ledge more than 100 above.
- Ledge climb adds +14 forward.
- Letting go gives −60 back, y −100, fv −8.
- Ground pound raises y by 20 − 2t for 10 frames.
- Object push moves Mario to the hitbox edge without updating his floor.

**Punch:** A held on the first frame gives a jump kick. With negative speed, it recovers +8 per frame. CODE

**Sunshine (CODE, code defaults)**
- Turbo: speed +0.5 per tick to 32, then a hold of more than 120 ticks. Then fv is **set** to 60 every tick.
- Broad jump lands in the run state with the dash flag still on, so it can repeat.
- Dive slide: A with fv &gt; 30 assigns fv 60, vy 20. Diving again cuts to at most 48.
- Running into a single tall wall with A gives vy 52 and fv 50, above the normal 24.
- Hover: vy = (target − y) × 0.03, and fv × 0.95 per tick.
- Nozzle recoil adds to speed with a cap of +99 only. There is no negative cap.
- Releasing A above vy 20 multiplies vy by 0.75 per tick.
- The hard-landing slip still has a "B held" gate and names the broad jump, but its A press leads only to an ordinary jump. This looks like a leftover of the BLJ route. MODEL for the intent.

**Odyssey (CODE)**
- Long jump: launch 12, gravity 0.48, initial speed 14, max 23, min 2.5, acceleration 0.25. The chain counter runs to 3 within 15 frames and, in the files I read, only selects the animation.
- Cap catch grants a 10-frame action window. The cap-jump permission resets on landing.
- Wall jump assigns 8.6 horizontal and 23 up, and ignores input for 25 frames.
- Dive assigns 20 horizontal and adds 28 up on top of any upward speed.
- Slopes limit speed by vector length: 22 sliding, 35 rolling.
- Rolling constants: start 20, boost 30, re-boost +6 (max add 3), interval 15 frames. A controller shake triggers the re-boost.

**Galaxy (CODE, Petari)**
- Walk speed is a 0–1 scalar. Above 1, the over-speed inertia constant is 0.8.
- Long jump **assigns** 16.5 forward and 15 up, so it cannot compound.
- Gravity halves while A is held or while falling.
- Jumping adds the platform's movement for that frame, including upward. It is scaled 0–1, but I saw **no size cap**. SM64 gives none of this.
- A ceiling within 160 units removes upward speed and returns 60–90% of it downward.

## D. Script results against community numbers (MEASURED)

**1-frame hops for 1 second, from −16**

| Presses/s | Stick back | Neutral | Growth per second |
|---|---|---|---|
| 10 | −547 | −656 | ×38.5 / ×57.7 |
| 15 | −4,603 | −4,953 | ×323 / ×438 |
| 30 (pause) | – | about −2.74 million | ×1.9e5 |

**Growth against headroom at 15/s, stick back**

| H | Air frames | After 1 s |
|---|---|---|
| &lt; 7.5 | 1 | −4,603 |
| 8–14 | 4 | −244 |
| 16–24 | 5–6 | −54 to −58 |
| 31 | 7 | −30 |
| ≥ 50 | 11+ | no growth |

**Compared with community figures**

| Quantity | Mine | Community | Match |
|---|---|---|---|
| Gain per repeat | 47–50% | 45–50% (SDA) | yes |
| Last finite speed | 2.2876e38 | about 2.294e38 (SDA) | 0.3% off; start value differs |
| HSW time to one full wrap | about 13 h default, 4 h slippery, 1.3 h very slippery | "12 hours", no source found | same order only |
| Pause BLJ under low ceiling | works | SDA says it does not | **mismatch, unexplained** |

**Other results**
- One full wrap per quarter step (speed 262,144) takes 25–26 jumps: about 1.7 s at 15/s, 2.5 s at 10/s.
- Endless stairs, 400 trials each, stick back:

| Press spacing | Escaped |
|---|---|
| every frame | 0% |
| every 2 frames | 42% |
| every 3 frames (10/s) | 82%, median 12 jumps |
| every 4 frames | 0% |
| every 5 frames | 94% |

- Minimum landing speed that then grows (stick back): 119–127 on flat ground, 45–48 at 10°, 32 at 20°, 25 at 30°, 21–22 at 37.9°.
- Pedro spot: −4,280 after 30 frames, position unchanged.
- SM64 jump heights at fv 0 / 32: single 242 / 338, double 364 / 480. Triple 630; backflip, side flip and wall kick 512; long jump 240.
- Sunshine from code defaults: standing jump 281, standing spin jump 608, turbo spin-up 1.54 s, broad jump about 1,520 units in 0.63 s.
- Odyssey from code defaults: single 105–137, triple 325, crouch, turn or cap-frame jump 528, long jump about 156.

## E. General chains with links and sliders

Each chain has five links: **adder → limit gap → re-trigger → holder → release**.

**1. Backwards long jump**
- Adder: ×1.5 per jump. Gap: cap only on +48. Re-trigger: 5-frame window plus a fresh press. Holder: ceiling, elevator, slope, stairs or tight gap. Release: hold the stick at timer expiry, or switch to a normal jump (×0.8).

**2. Hyper speed walk**
- Adder: slope pull minus 1.1 per frame. Gap: cap only on positive speed. Re-trigger: every frame. Holder: blocked ground steps in the water band. Release: turn away.

**3. Late cap (10k)**
- Adder: loss factor below zero. Gap: movement happens before the cap. Re-trigger: none. Release: one huge frame.

**4. Assigned-speed chain (Sunshine)**
- Adder: speed is *set* (60 or 80). Limit: works. Re-trigger: landing flag still on. This is fast but bounded.

**5. Platform inheritance (Galaxy)**
- Adder: platform movement on takeoff. Gap: no size cap. Re-trigger: next jump. MODEL for repeated use.

**Speed → travel**
- Passing walls: quarter step &gt; 100, so speed &gt; 400.
- Wrapping: each quarter must land on a multiple of 65,536, so full speed = 262,144 × k / ny.
- Wrapped floors plus a rotating platform: at 65,536 distance, a yaw of 0x100 per frame moves Mario 1,608 units/frame. MEASURED

**Sliders** (originals CODE; useful ranges MODEL unless measured above)

| Slider | Original | Useful range | Beyond the range |
|---|---|---|---|
| Jump multiplier | 1.5 | 1.0–2.0 | ≤ 1.02 never grows with stick back; &gt; 2 leaves the level in a few hops |
| Forward cap | +48 | 20–200 | very high = forward version of the glitch |
| Backward cap | none | off, or −16 to −1000 | equal to forward cap = Sunshine fix |
| Quarter steps | 4 | 1–16 | wall-pass threshold is 100 × steps |
| Long-jump vy | 30 | 10–60 | holder threshold is vy ÷ steps |
| Landing window | 5 frames | 1–15 | 0 removes the glitch |
| Presses/s | 15 | 5–30 | above 30 adds nothing at 30 Hz |
| Backward recovery | 2 | 0–10 | high kills multi-frame hops first |
| Landing friction | 0.98 | 0.6–1.0 | &lt; 0.67 cancels ×1.5 if applied each hop |
| Elevator speed | 10 | 0–30 | &lt; 7.5 gives nothing |
| Headroom | – | 0–60 | ≥ 50 gives nothing |
| Slope angle | – | 0–38° | steeper starts a slide |
| Floor snap | 78 | 20–200 | small ends slope speed early |
| Wrap size | 65,536 | 2,000–65,536 | smaller makes copies reachable sooner |
| Slope pull | 1.7 / 2.7 / 5.3 | 0–10 | higher lowers the break-even angle |
| Walk recovery | 1.1 | 0–5 | 0 stores speed forever |
| Tick rate | 30 | 30–240 | Sunshine's 120 with one step each closes the multi-step landing effect |

For a game, use a wrap size near 4,000 and a slope pull about 10 times larger. The originals take seconds to hours. MODEL

## F. New techniques and combinations

- **Flat-ground backwards long jump:** it sustains itself above roughly 120 speed, with no stairs. MEASURED
- **Stick switch:** hold back until about 50–75, then go neutral to grow faster. MEASURED
- **Press rhythm on stairs:** success depends on matching the press rhythm to the hop length, which makes a good skill mechanic. MEASURED
- **Wall behind plus low ceiling:** charges in place, then passes through the wall at about 400–434. MEASURED
- **Pedro charging pad:** charge at exactly zero displacement, then choose the release. MEASURED
- **Store and aim:** charge, land with the stick held, then steer at 11.25° per frame for 1.1 speed per frame. CODE
- **Backward dive-slide rollout:** carries stored speed over a gap. CODE
- **Turbo broad-jump chain and dive-rollout chain** (Sunshine): speeds of 80 and 60. CODE for the transitions, not simulated as a chain.
- **Shell hyperspeed:** same break-even slopes and no slide check, but a wall hit ends the ride. CODE
- **From SDA** (DOCUMENTED): wind hyperspeed, grinding on repeated ledge falls, and object push through a door.

## G. What stays unknown and why

- **Ukikipedia** returned 403, so I skipped it. I saw only search excerpts. The exact lobby setup and side-stair setup were not simulated.
- **Pause BLJ under a low ceiling:** my model disagrees with SDA. Real pillar geometry may leave H above 7.5. MODEL
- **Sunshine numbers** are code defaults. The game loads parameter files that may override them. Rocket and hover recoil default to 0 in code, so the real thrust is in data I did not read.
- **Odyssey:** main player logic and utilities are not decompiled. Constants can be overridden by game data. Roll boost acceleration, vector and exact long-jump distance are open.
- **Galaxy:** many fields are unnamed, and I did not confirm its tick rate or read its wall and spin code fully.
- **"12 hours"** for hyper speed walking has no source I could open.
- **Simulation limits:** no animations, object interactions or cell-loading effects. Express elevators were not checked.

## H. Sources

**SM64:** https://github.com/n64decomp/sm64/tree/master/src/game
- `mario.c`: `execute_mario_action`, `update_mario_inputs`, `set_mario_action_airborne`
- `mario_step.c`: `perform_ground_quarter_step`, `perform_air_quarter_step`, `apply_gravity`
- `mario_actions_moving.c`: `act_long_jump_land`, `common_landing_cancels`, `update_walking_speed`, `update_sliding`, `update_shell_speed`
- `mario_actions_airborne.c`: `act_long_jump`, `common_air_action_step`, `act_air_hit_wall`
- `mario_actions_stationary.c`: `act_long_jump_land_stop`
- `platform_displacement.c`, `object_list_processor.c`, `interaction.c`, `behaviors/elevator.inc.c`
- https://github.com/n64decomp/sm64/blob/master/src/engine/surface_collision.c: `find_floor`, `find_ceil`, wall search
- https://github.com/n64decomp/sm64/blob/master/levels/castle_inside/areas/2/collision.inc.c

**Sunshine:** https://github.com/doldecomp/sms/tree/main/src
- `System/MarDirectorDirect.cpp`: `direct`
- `Player/MarioPhysics.cpp`: `walkProcess`, `jumpProcess`
- `Player/MarioRun.cpp`: `running`, `doRunning`, `catching`, `slopeProcess`, `jumpSlipEvents`
- `Player/MarioJump.cpp`: `broadJumping`, `rocketing`, `stayWall`
- `Player/MarioMove.cpp`: `checkController`, `addVelocity`, `playerControl`
- `Player/WaterGun.cpp`: `TNozzleBase::emit`, `TNozzleTrigger::emit`
- `Player/MarioInit.cpp`: default parameters

**Odyssey:** https://github.com/MonsterDruide1/OdysseyDecomp/tree/master/src/Player
- `PlayerConst.cpp`, `PlayerStateLongJump.cpp`, `PlayerContinuousLongJump.cpp`, `PlayerStateHeadSliding.cpp`, `PlayerStateNormalWallJump.cpp`, `PlayerActionSlopeSlideControl.cpp`, `PlayerStateSlope.cpp`, `PlayerCapActionHistory.cpp`, `PlayerCounterAfterCapCatch.cpp`, `PlayerInput.cpp`

**Galaxy:** https://github.com/SMGCommunity/Petari/tree/master/src/Game/Player
- `MarioJump.cpp`: `tryJump`, `trySquatJump`, `procJump`
- `MarioEnforce.cpp`: `doEnforceJump`
- `MarioMove.cpp`, `MarioConst.cpp`

**Community pages**
- https://kb.speeddemosarchive.com/Super_Mario_64
- https://tasvideos.org/GameResources/N64/SuperMario64 (general text only)
- https://gbatemp.net/threads/the-ctrl-v-game.439474/post-7385708 (search excerpt only)
