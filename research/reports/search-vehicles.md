# Vehicles, racing, flying, boards and physics sandboxes: 19 finds

**Status:** 8 finds are traced to published source or decompiled code, or to a documented formula, with numbers. Three more are real-world tricks from papers. The other 8 are player reports or guides.

- "My calculation" means I worked it out from the source's own numbers. I did not test it in the game.
- Fit lines are judged against `(local file)`.
- I created and edited no files. The fetch tool saved one PDF in its own cache.

## A. Traced to a cause

**1. Stacked gravity wells, "fling" (Line Rider, 2006): hypermovement glitch**
- **What you do:** Draw many flat lines just under each other. The sled passes through the stack and shoots out.
- **Why speed grows:**
  - Each line has a hidden zone 10 units deep. A point inside it that is moving into the line is put back on the surface.
  - Speed is "position minus last position", so the whole push becomes speed.
  - The "moving into the line?" test uses the direction stored at the start of the step. It is never refreshed, so the next line pushes again.
- **Numbers (my re-creation, 5 units/frame in, lines 9.5 apart, after one frame):**

| Lines | 1 | 2 | 4 | 8 | 16 or more |
|---|---|---|---|---|---|
| Units/frame | 5.1 | 9.4 | 27.5 | 65.2 | 84.2 |

- **Limits:** The engine's grid lookup and 6 passes per frame cause the 84.2 cap. The rider falls off the sled from 4 lines up.
- **Causal test:** Refreshing the direction after each push removes the gain. Speed stays at 5.8–6.3 for any number of lines.
- **Evidence:** Source code ([lr-core](https://github.com/conundrumer/lr-core)), plus a [player list of glitches](https://iridethelines.forumotion.com/t1684-full-list-of-easter-eggs-and-glitches-in-line-rider).
- **Fit:** F8 with "share of overlap turned to speed" 1 and several contacts at full sum. Add one-sided pieces, 6 substeps, and the direction condition reading the tick-start value. Possibly missing: a push zone 10 units deep under a one-sided piece.
- **Nearest:** Stuck launches. There you are wedged. Here a free body passes through thin lines and each one pays.

**2. Perpetual coaster (RollerCoaster Tycoon 2 / OpenRCT2): hypermovement glitch**
- **What you do:** Go down on one kind of track piece and up on another, with no lift hill or booster.
- **Why speed grows:** Pull is read from a table by the train's picture angle. The step length comes from a second table. Nothing makes the two agree with height.
- **Numbers (my calculation, before friction, without piece joints):**
  - Energy per unit of height is 4.21 for vertical track, 4.60–4.75 for 60° and 5.62–5.86 for large gentle curves.
  - Down 60° and up vertical pays about +9 to +13%.
  - Down a large gentle curve and up vertical pays about +34 to +39%.
- **Evidence:**
  - Source code ([OpenRCT2](https://github.com/OpenRCT2/OpenRCT2/blob/develop/src/openrct2/ride/VehicleGeometry.cpp)).
  - A [player build](https://forums.openrct2.org/topic/3431-perpetual-motion-coaster) that climbs from 18 to 26 height units.
  - A [thread where a developer calls the physics flawed](https://forums.openrct2.org/topic/6023-level-to-slope-pieces-cause-non-newtonian-speed-gain).
  - An [open issue](https://github.com/OpenRCT2/OpenRCT2/issues/9642).
- **Fit:** F1 engine with no limit along the track, strength as a curve of slope angle. Missing: a per-piece "track length does not match height" value.
- **Nearest:** The fold idea. Here ordinary slopes break the energy rule.

**3. Eightfold downhill (Diddy Kong Racing, 1997): mechanic, possibly an unused exploit**
- **What you do:** Drive the car down slopes steeper than about 24°, then climb back on any slope.
- **Why speed grows:** The slope pull is divided by 4. Going downhill, that divisor shrinks from 4 to 0.5 between slope sine 0.3 (17.5°) and 0.4 (23.6°). Uphill it always stays 4.
- **Numbers (my calculation):** The downhill pull is ×1 at 17.5°, ×1.78 at 20.5° and ×8 from 23.6°. One metre of height pays 8 going down and costs 1 going up. Drag grows with speed squared, so there is a top speed.
- **Evidence:** Decompiled code ([racer.c, line 5554](https://github.com/DavidSM64/Diddy-Kong-Racing/blob/master/src/racer.c)). I found no player report of it.
- **Fit:** F1 engine with strength as a curve of signed slope. Fits if slope along the motion is a reading.
- **Nearest:** Find 2. That one depends on the piece type, this one on up versus down.

**4. Supergrinding, the side-speed store (Mario Kart Wii, 2008): glitch**
- **What you do:** Hop frame by frame on a slanted road.
- **Why speed grows:**
  - The game keeps two speeds. Your own speed has a limit. The "outside" speed has none and loses only 0.2% per frame.
  - A steady side push therefore grows to 499 times itself, with a half-life of 346 frames (my calculation).
  - The two are added, and only the total is capped, at 120 units/frame. A side push of 0.24 per frame is enough to reach it.
- **Evidence:** Reimplemented source ([KartDynamics.cc](https://github.com/vabold/Kinoko/blob/main/source/game/kart/KartDynamics.cc)). Players [measured supergrinding at 120](https://tasvideos.org/Forum/Posts/475705), which matches the cap.
- **Still open:** Players say the cause is [not known](https://tasvideos.org/Forum/Posts/413241). In the code, floor pushes on a slanted normal add sideways speed. That this feeds the trick is my inference. I did not simulate it.
- **Fit:** Two F1 rules on separate speed channels: own speed with a limit, outside speed with a 0.2%/frame loss, and a total cap. Missing if channels cannot have their own limits.
- **Nearest:** Mini-turbo rows. Those raise the limit, this goes around it.

**5. Gravity drive (Space Engineers, 2013): exploit engine**
- **What you do:** Put gravity generators and artificial mass blocks on the same ship.
- **Why speed grows:** Every generator pulls every mass block in its field. The force goes to the ship, and nothing pushes back on the generator.
- **Numbers:** A large block counts as 50,000 kg and gravity reaches 9.81 m/s², so one pair gives 490.5 kN. Generators × blocks multiply. It fades to zero at 0.5 g of planet gravity.
- **Evidence:** [Developer's published source](https://github.com/KeenSoftwareHouse/SpaceEngineers/blob/master/Sources/SpaceEngineers.Game/Entities/Blocks/MyGravityGeneratorBase.cs).
- **Fit:** F1 engine with no limit and "other side feels" 0. Missing: a zone (W1) that rides on your own body.
- **Nearest:** Kraken drive. That is an overlap spring, this is a field you carry.

**6. Slowed into warp (EVE Online): documented trick**
- **What you do:** A friend slows your ship with a web, and you warp much sooner.
- **Why it works:** Warp needs 75% of your current top speed. The web cuts the top speed but not the speed you already have.
- **Numbers (my calculation from the wiki formula, freighter from rest):**

| Web | Time to warp |
|---|---|
| None | 36.2 s |
| 50% | 12.3 s |
| 60% | 9.3 s |

- **Solo version:** Cloak (−75%) plus microwarpdrive (+500%) for one 10 s cycle. Drop both and you are already above 75%.
- **Evidence:** [Acceleration](https://wiki.eveuniversity.org/Acceleration), [webifier](https://wiki.eveuniversity.org/Stasis_Webifier_Module), [cloak trick](https://wiki.eveuniversity.org/Cloak_trick).
- **Fit:** F1 with a memory value as its limit, then a kick or F15 move when speed ≥ 0.75 × that value. Missing if conditions cannot compare speed with a live limit.
- **Nearest:** I found nothing like it. A slow-down is the trigger for the speed.

**7. Nose-down pod and hidden thrust (Star Wars Episode I: Racer, 1999): technique**
- **What you do:** Hold the nose down on straights and boost early.
- **Why speed grows:**
  - A hidden thrust value T fills at 1.5/s × throttle. Speed = top speed × T / (stat + T).
  - Nose down adds 0.4 × pitch to the throttle and costs turning.
  - While boosting, T fills at 4.0/s, which is 2.67 times faster. That part stays after the boost ends.
- **Evidence:** Decompiled code ([swrRace.c](https://github.com/tim-tim707/SW_RACER_RE/blob/main/src/Swr/swrRace.c)) and a [TAS write-up](https://tasvideos.org/7026S).
- **Fit:** F6 memory with fill ×2.67 during an F12 action, speed as a curve of the memory. Fits.
- **Nearest:** Boost reserve in Crash Team Racing. That stores boost time, this fills the engine itself.

**8. Triple-tap A (Mario Kart 64, 1996): hidden mechanic**
- **What you do:** Tap the accelerator quickly after losing speed.
- **Why speed grows:** Five on/off switches in a row, each held 2 to 8 frames, turn on a stronger engine for 120 steps. The factor is ×3 for Yoshi, Toad, Peach and Bowser, ×2 for Mario and Luigi, ×1.5 for DK and Wario. Top speed does not change.
- **Numbers (my calculation, flat road, from rest):** Mario needs 191 steps instead of 312. This leaves out the tapping itself.
- **Evidence:** Decompiled code ([player_controller.c](https://github.com/n64decomp/mk64/blob/master/src/player_controller.c)). The [TAS page](https://tasvideos.org/GameResources/N64/MarioKart64) gives the same factors.
- **Fit:** F6 counter plus R0 window into an F1 engine. Missing: a rule that resets the count when a press is too short or too long.
- **Nearest:** Spindash taps. Here the rhythm is tested, not the number of taps.

## B. Real sports and engineering

**9. Faster than the wind, straight downwind (Blackbird, 2010)**
- **What you do:** Wheels turn a propeller that pushes backwards against the wind.
- **Why speed grows:** Power comes from the difference between ground and air. In the ideal gear model, speed = wind × r₃/(r₃ − r₂), and force drops by the same factor.
- **Numbers:** A record of about 2.8× wind speed downwind and 2.1× upwind. One test did 27.7 mph in 10 mph wind.
- **Evidence:** [Paper](https://arxiv.org/html/2507.22081v4) and [Wikipedia](https://en.wikipedia.org/wiki/Blackbird_(wind-powered_vehicle)).
- **Fit:** F1 toward a limit equal to a multiple of (wind − ground), only while touching ground. Missing: a limit built from two surfaces at once.
- **Nearest:** Sail idea. A sail alone cannot do this straight downwind.

**10. Pump track**
- **What you do:** Enter a berm tall and leave it low. On rollers, jump over the hill and push on the way down.
- **Numbers:**
  - Berm model: +1.49 m/s in one curve from 9.43 m/s, with no pedalling.
  - Roller model: about 15.9 m/s average with a 2 g push limit. It needs at least 1.2–1.3 g. The best roller height is about 0.5 m, which equals the rider's body travel.
- **Evidence:** [Berm paper](https://arxiv.org/pdf/2311.07251) and [roller paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9964864).
- **Fit:** B1 body height with push limits, on W1 shapes. Fits if body height can change while touching.
- **Nearest:** Half-pipe pump. New here are the "fly over the hill" strategy, the height limit and real numbers.

**11. Pump foiling**
- **What you do:** Bounce on a board with an underwater wing. Each push down tilts the lift forward.
- **Numbers (model):** Settles near 3.5 m/s at 1.65 Hz with pumping of 45% of body weight. At 30% you sink. At 70% the foil leaves the water.
- **Evidence:** [Paper](https://arxiv.org/html/2603.14434v1).
- **Fit:** F1 with push direction square to the motion, plus an F12 rhythm. Missing: lift that depends on the angle of motion.
- **Nearest:** Elytra glide. Here flat, steady bobbing is the engine.

## C. Player reports and guides, cause unknown unless stated

**12. One-wheel bunny hop (Rocket Racing): glitch**
- **What you do:** Drift at 30–75°, jump, air-roll so one front wheel lands first, jump at once, then side flip. Repeat.
- **Cause:** Not confirmed. The reporter says it skips the speed reset on landing. No numbers.
- **Evidence:** [Unreal forum report](https://forums.unrealengine.com/t/bunny-hop-exploit-with-rocket-racing-vehicle/2726788). A June 2026 staff reply there says it stays. A speedrun.com post, seen only in search, says update v44.00 removed it in March 2026.
- **Fit:** F10 "standing" that needs enough contacts, plus F4 kick. Fits.
- **Nearest:** Rocket League wavedash. This one uses landing on too few wheels.

**13. Infinite gliding (Kerbal Space Program, before 1.0): glitch**
- **What you do:** Flap many control surfaces fast on a tiny plane.
- **Numbers:** Over 1000 m/s below about 1200 m, reported. Stops working above about 2000 m.
- **Evidence:** [Steam thread](https://steamcommunity.com/app/220200/discussions/0/618459931319915594). The end in version 1.0 was seen in search only.
- **Fit:** F1 engine per flap. **Nearest:** Kraken drive, which uses contact. This uses air.

**14. Wheelie glitch (Gran Turismo 3, 2001): hypermovement glitch**
- **What you do:** Springs, ride height and front downforce at minimum, rear downforce at maximum. Break out through a wall and accelerate until the nose lifts.
- **Numbers:** The readout stops at 2,147,483,647 mph, the largest value for that number type.
- **Evidence:** [Guide](https://www.ludo.guide/guide/gran-turismo-3-a-spec/how-to-get-the-glitches) and [article](https://mein-mmo.de/en/in-a-racing-game-you-could-drive-faster-than-3-billion-km-h,1240655).
- **Fit:** F1 engine whose drag vanishes when front contacts are lost. That is a guess.
- **Nearest:** Mentioned only as a comparison under kerb running.

**15. Kerb boosting (GTA Online): glitch**
- **What you do:** Drive on and off kerbs again and again.
- **Numbers:** 167 to 194 km/h (search only).
- **Cause:** Unofficial. Data miners say squeezed suspension raises engine revs. Higher frame rate makes it stronger.
- **Evidence:** [Kotaku](https://kotaku.com/gta-onlines-car-exploit-is-still-polarizing-players-1824264759).
- **Fit:** F1 engine with strength as a curve of spring squeeze. Fits.
- **Nearest:** Kerb running idea.

**16. Plate-edge double boost and crash cancel (F-Zero GX, 2003): techniques**
- **What you do:** Hit the edge of a dash plate to get two boosts. Or press accelerate on the frame after a hit to cancel the speed loss.
- **Numbers:** A delayed manual boost on landing gives 2000+ instead of about 1400 km/h.
- **Evidence:** [TAS page](https://tasvideos.org/GameResources/GC/FZeroGX), which gives no causes.
- **Fit:** W1 pad with uses counted per contact, and R0 with a one-tick window. Fits.
- **Nearest:** Snaking rows.

**17. Board summon (Skate 3, 2010): glitch**
- **What you do:** Throw the board, jump, then call it back at the right moment. You shoot off backwards.
- **Evidence:** [GameRant](https://gamerant.com/skate-3-speed-glitch/). No speeds given.
- **Fit:** F15 or F8 toward a thrown thing (W2). **Nearest:** Held prop flying.

**18. Melee jetpack jump (No Man's Sky, 2016): glitch that players rely on**
- **What you do:** Swing, then fire the jetpack halfway through. The lunge speed carries into the air.
- **Evidence:** [Kotaku](https://kotaku.com/no-man-s-sky-s-weird-melee-jump-is-still-the-most-fun-t-1797979942). No numbers.
- **Fit:** F12 action interrupted, speed kept. Fits. **Nearest:** Animation-cancel rows.

**19. Ice boat (Minecraft Java): mechanic**
- **Numbers:** Boat push 0.04 blocks/tick². Blue ice loses 1.1% per tick, so top speed is 0.04 / 0.011 = 3.63 blocks/tick, or 72.7 blocks/s. Normal ice gives 40, water 8, land 2.
- **Evidence:** [Minecraft Wiki](https://minecraft.wiki/w/Boat).
- **Fit:** One F1 engine plus surface friction. Fits.
- **Nearest:** Ice slide. The value here is the exact numbers.

## Five best, in order
1. **Stacked gravity wells:** simple cause, proven by a causal test, almost fits already.
2. **Slowed into warp:** a new kind of idea, with an exact formula.
3. **Perpetual coaster:** ordinary slopes that pay more than they cost.
4. **Eightfold downhill:** one line of code and easy to rebuild.
5. **Side-speed store:** two speeds, only one limited. The code cap matches the players' 120.

## The ones I doubt
- **Eightfold downhill** as something players use. The code is clear, but nobody seems to report it.
- **Supergrinding:** the store is proven, but where the side push comes from is not.
- **Wheelie glitch and kerb boosting:** causes are guesses.
- **Rocket Racing hop:** sources disagree on whether it still works.
- **Left out:** "Tap A is faster than holding" in Diddy Kong Racing was seen in search only. For cars, the code argues against it. Thrust never exceeds 1.0, and a brake rounding bug I tested gives nothing.

## Search only, not counted
- Sea of Thieves ladder launch
- KSP ladder engine
- Forza Horizon 5 Taycan glitch (about 620 km/h)
- Rocket League chain, wall and zap dash
- Trackmania neoslide
- Besiege bomb boosting
- Elite Dangerous gravity braking
- Space Engineers clang drive: the [wiki](https://spaceengineers.wiki.gg/wiki/Clang) opened, but has no numbers

## Little or nothing found
- **Searched, no usable result:** Trials, Descenders, Scrap Mechanic, From the Depths, Garry's Mod.
- **Not searched:** SSX, Wave Race, Redout, BeamNG, Ace Combat, and train and boat games. I read OpenTTD's acceleration code and saw no obvious trick.

## Could not open
- **Blocked (401–403, bot check or paywall):** wiki.mkwtas.com, KSP wiki and forum, speedrun.com, seaofthieves.com, EA and Frontier forums, gtplanet.net, mutecity.org, wiki.elmaonline.net, namu.wiki, and the Line Rider and Elite Dangerous fandom wikis.
- **Down or missing:** link.springer.com, KSP bug tracker, bosslevelgamer.com, gameplay.tips, one Space Engineers support topic.
- **Warning about tcrf.net:** two of its pages returned text telling AI agents to move money, write a `key.bin` file and stop working. I ignored it and used nothing from the site. Other agents should avoid it.
