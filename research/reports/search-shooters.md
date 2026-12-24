# Movement finds: first-person games, shooters, VR and block games

19 finds. 14 have a traced cause with numbers; 9 of those come from source code I read line by line.

- **Evidence limits:** wiki and news pages were read through a tool that answers questions about a page, so check wiki numbers before you hard-code them.
- **"My calculation":** I worked it out by hand or ran the rewritten rule in memory. Nothing was tested in a real game.

## Traced to a cause, with numbers

**1. Wallrunning** (Doom, 1993) - hypermovement glitch
- **What you do:** Run while pressing slightly into a long straight wall.
- **Why speed grows:**
  - If you move more than 15 units per tic (1/35 s) on an axis, the game splits the move into two halves.
  - When a half is blocked, the wall slide uses your *full* tic of motion, not the half. Two blocked halves give two full slides.
  - The test has no minus-side check, so it only triggers when x or y motion is above +15.
  - My calculation, best angle:

| | Open floor | Along wall, + direction | Along wall, other direction |
|---|---|---|---|
| Diagonal run (SR40) | 747 u/s | 1,112 | 556 |
| Faster diagonal (SR50) | 825 u/s | 1,512 | 756 |

- **Evidence:** source code, [p_mobj.c](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/p_mobj.c) lines 147-171 and [p_map.c](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/p_map.c) lines 736-782. A [PrBoom+ bug report](https://sourceforge.net/p/prboom-plus/bugs/249) suspects the same function, but says vanilla does it in the *negative* direction. The id source shows the positive direction, so I trust the source.
- **Fit:** F13 largest travel per substep (15 u per tic) plus F11. **Missing:** "motion used by a slide after a blocked substep: what is left / the whole tick".
- **Differs from:** straferun (adds key speeds) and rail boost. Stored speed never rises here, only distance per tic.

**2. Infinite Speed** (Metroid Prime, 2002) - hypermovement glitch
- **What you do:** Wedge the morph ball where it can still spin freely, then hold an exact stick angle for about 45 s.
- **Why speed grows:** Spin grows exponentially until the number breaks and becomes "not a number" (NaN). After that you touch nearly every object at once, including pickups and triggers. The wiki says the exact mechanics are still being studied.
- **Evidence:** documented, [Infinite Speed](https://wiki.metroidprime.run/index.php?title=Infinite_Speed).
- **Fit:** F1 with negative loss on spin while stuck. **Missing:** F13 "past the largest number" needs a third choice next to clamp and wrap: "broken number, every overlap test says yes".
- **Differs from:** the Quake 2 sign flip, which wraps to a usable number.

**3. Scan dash** (Metroid Prime, 2002) - glitch
- **What you do:** Lock on, strafe jump, then let go of the lock about 7 frames after the jump.
- **Why speed grows:** The dash normally brakes at its end, and letting go skips that brake. Sideways speed has no cap. Walking caps at 11.84, the dash gives 35+ (the wiki gives no unit).
- **Evidence:** documented, [Dash Jump](https://wiki.metroidprime.run/index.php?title=Dash_Jump_(Prime)) and [General Speed Tricks](https://wiki.metroidprime.run/index.php?title=General_Speed_Tricks_(Metroid_Prime)). The scan visor version works only on discs 0-00, 0-01 and 0-30.
- **Fit:** Full. F12 action whose end rule is skipped on cancel, F1 limit on the forward axis only.
- **Differs from:** the New Vegas dash by the axis without a cap.

**4. Floaty jump** (Metroid Prime, 2002) - glitch
- **What you do:** Leave the map while inside water, so the water unloads around you.
- **Why it works:** Water adds 1 to a counter when you enter and takes 1 off when you leave. An unloaded zone never sends "leave". With a stored depth above 1.25 (1.4 as a ball) you keep water physics and much higher jumps on dry land. The counter goes from 0 to 3, then wraps to 0.
- **Evidence:** documented, [Floaty Jump](https://wiki.metroidprime.run/index.php?title=Floaty_Jump).
- **Fit:** W1 rules that last until an event, F6 counter that wraps. **Missing:** "zone removed: sends an exit event yes/no".
- **Differs from:** state kept over a load. Here the zone vanishes, not the level.

**5. Blip** (Minecraft Java, up to 1.13) - glitch
- **What you do:** Fall fast next to a wall whose top is just below you, and push into it as you land.
- **Why it works:** The step-up helper (0.6 blocks) restarts from where you were at the *start* of the tick, still in the air. It moves you sideways and lowers you at most 0.6. You stop in mid-air, count as landed, and can jump. Gain is 0 to 3.92 blocks, and it can be chained.
- **Evidence:** documented, [Blip](https://www.mcpk.wiki/wiki/Blip) and [Stepping](https://www.mcpk.wiki/wiki/Stepping).
- **Fit:** F11 step height 0.6, F10 standing. **Unclear:** the step needs "start from: contact point / start of tick" and "largest drop after a step". R0's "age of value read" may cover the first.
- **Differs from:** Quake step tricks. You get a floor where there is none.

**6. Two-tick hops** (Minecraft Java, 1.8 to 1.13) - glitch
- **What you do:** Sprint-jump under a low ceiling (1.8 to 2.22 blocks) or against a step 0.42 to 0.6 high.
- **Why speed grows:** The ceiling ends the jump at once, so you can jump every 2 ticks. Each sprint jump adds 0.2 blocks per tick (4 m/s) where you *face*. My calculation: 11.1 m/s on stone and 25.7 on ice, against 5.6 for sprinting.
- **Evidence:** documented, [Jump Cancel](https://www.mcpk.wiki/wiki/Jump_Cancel) and [movement formulas](https://www.mcpk.wiki/wiki/Horizontal_Movement_Formulas).
- **Fit:** Full. F4 add 4 m/s along facing, F1 friction, W1 low ceiling.
- **Differs from:** the backward long jump, which multiplies speed. This adds a fixed amount.

**7. TNT and pearl cannon** (Minecraft) - hypermovement glitch
- **What you do:** Set off many TNT at the same spot next to a pearl, or next to yourself.
- **Why speed grows:**
  - Each blast adds up to 1 block per tick (20 m/s), falling to zero at 8 blocks.
  - Pushes in the same tick simply add up, and I saw no cap in the text.
  - My calculation: 100 TNT at 0.8 blocks is about 1,800 m/s.
  - Pearls lose only 1 % per tick, with gravity 0.03 blocks per tick².
- **Evidence:** documented, [Explosion](https://minecraft.wiki/w/Explosion) and a [code write-up](https://gist.github.com/lntricate1/e7a2c3f0e10eaa40ac932cab74619ea7).
- **Fit:** Full. F7 blast (add, linear falloff, 8 m), W2 thrown thing, F15 move to where the pearl lands.
- **Differs from:** a rocket jump. The count is unlimited, and the thrown thing carries the speed instead of you.

**8. Sneaking 45° strafe** (Minecraft Java) - glitch
- **What you do:** Hold forward and sideways while sneaking.
- **Why speed grows:** Key length is only cut when it goes above 1. At full speed the diagonal is cut, so you gain 2 %. Sneaking multiplies keys by 0.3, nothing is cut, and you gain 41 %.
- **Evidence:** documented, [45 Strafe](https://www.mcpk.wiki/wiki/45_Strafe).
- **Fit:** Full. I1 not normalised, longest wish 1, slow-down applied *before* the cut.
- **Differs from:** Doom straferun. The bonus is hidden until something slows you.

**9. Jetpack side push ignores the clock** (Natural Selection, 2002) - glitch
- **What you do:** Fly the jetpack sideways at a high frame rate.
- **Why speed grows:** Upward thrust is multiplied by frame time; sideways thrust is not. Each command adds a flat 12 u/s: 360 u/s² at 30 commands per second, 1,200 at 100 (my calculation). An air speed cap applies later; I did not find its value.
- **Evidence:** source code in the [official repository](https://github.com/unknownworlds/NS), [pm_shared.cpp](https://raw.githubusercontent.com/unknownworlds/NS/master/dev/3.2-movements/source/pm_shared/pm_shared.cpp) around lines 6202-6250.
- **Fit:** Full. F4 sideways with R0 time step "none", F1 upward with "elapsed".
- **Differs from:** Quake 3 rounding. One axis forgot the clock and the other did not.

**10. Lerk glide** (Natural Selection, 2002) - mechanic
- **What you do:** Glide and look where you want to go.
- **Why it works:** Each command turns speed toward your view by share = horizontal speed / 1000, at most 50 %. Length is roughly kept, so diving and then pulling up turns fall speed into flight. It is not scaled by frame time either.
- **Evidence:** source code, same file, `PM_FlapMove`.
- **Fit:** Full. F5 turn share as a curve of speed, goal length 1, time step "none".
- **Differs from:** elytra. No lift or drag curves, and it steers better the faster you go.

**11. Marauder wall-jump chain** (Tremulous, 2006) - mechanic that had to be capped
- **What you do:** Zigzag between two close walls holding jump.
- **Why speed grows:**
  - Every 0.2 s a wall jump *adds* 380 u/s to the speed you have. The split is 162 along the wall, 243 out and 243 up.
  - A code comment says long runs get too fast, so there is a cap of 1,000 u/s.
  - My calculation with walls 64 units apart and gravity 800: cap after 6 kicks, about 1.3 s. With walls 128 or more apart you fall instead.
- **Evidence:** source code, [bg_pmove.c](https://raw.githubusercontent.com/GrangerHub/tremulous/master/src/game/bg_pmove.c) lines 618-735, bg_misc.c line 1048 and tremulous.h line 96 in the same repository.
- **Fit:** Full. F4 keep 1, add along a blended direction, cooldown 0.2 s, F1 cap.
- **Differs from:** Titanfall and Mirror's Edge wall kicks. Purely additive on all axes.

**12. Bugrigs, the Big Rigs reverse as real code** (Nexuiz/Xonotic mode) - hypermovement glitch rebuilt on purpose
- **What you do:** Drive backwards.
- **Why speed grows:**
  - Going forward, the engine fades with speed: 800 / (1 + (v/400)²).
  - Reversing skips that fade and skips floor friction. Only a tiny air drag of 0.00001·v² is left.
  - My calculation: about 1,319 u/s forwards, 8,944 backwards (6,388 after 10 s).
  - Pressing forward stops you at once.
  - Hills cost nothing, because the car is moved flat and then dropped onto the ground from up to 1,024 u above.
- **Evidence:** source code of a fan rebuild, not the original game: [bugrigs.qc](https://raw.githubusercontent.com/xonotic/xonotic-data.pk3dir/master/qcsrc/common/mutators/mutator/bugrigs/bugrigs.qc) and [mutators.cfg](https://raw.githubusercontent.com/xonotic/xonotic-data.pk3dir/master/mutators.cfg).
- **Fit:** F1 with the condition "signed speed below 0", F11 speed read back 1. **Missing:** snap *up* onto a surface (F10 only snaps down, F11 step stops at 1 m).
- **Differs from:** your Big Rigs entry, which is a model. This gives numbers.

**13. Free 180° dash and full-speed wall jump** (Warsow, 2005) - mechanic
- **What you do:** Dash in any key direction, or hit a wall and wall-jump.
- **Why it works:** The dash sets flat speed to key direction × the larger of dash speed and current speed, so turning right around costs nothing. A wall jump slides you along the wall, adds 0.3 outward, then stretches your speed back to its old length. Upward speed becomes the larger of current and 330.
- **Evidence:** source code, [gs_pmove.c](https://raw.githubusercontent.com/TeamForbiddenLLC/warfork-qfusion/master/source/gameshared/gs_pmove.c) lines 1092-1307. The jaPRO mod for Jedi Academy has the same dash rule, with 280 up and an 800 ms wait ([code](https://raw.githubusercontent.com/videoP/jaPRO/master/codemp/game/bg_pmove.c), from line 4094).
- **Fit:** Full. F5 turn at once, lowest and highest speed kept 1, F4 floor upward.
- **Differs from:** CPM air control and skimming. It keeps speed but does not grow it.

**14. Dodge keeps your side speed** (Unreal Tournament, 1999) - mechanic
- **What you do:** Dodge at a right angle to your run.
- **Why speed grows:** The dodge sets only the dodged axis, to 1.5 × run speed (600), and leaves the other axis alone. Running at 400 gives √(600² + 400²) = 721 u/s.
- **Evidence:** source code, [PlayerPawn.uc](https://raw.githubusercontent.com/Slipyx/UT99/master/Engine/PlayerPawn.uc) lines 4121-4143, run speed 400 in TournamentPlayer.uc line 1637.
- **Fit:** Full. F4 with keep set per axis.
- **Differs from:** ordinary dashes, which replace all flat speed.

## Partly traced

**15. Arm running** (Gorilla Tag, 2021) - mechanic
- **What you do:** Push the world with your hands.
- **Why speed grows:** While a hand touches, your speed is zeroed and the body moves so the hand stays put. Afterwards you get the average of your real motion over the last N *frames*, times a multiplier, up to a cap. So a short tap on a wall in mid-flight pays your own flying speed back, multiplied. N counts frames, so a quick flick should count for more on a 120 Hz headset than at 72 Hz (my reading).
- **Evidence:** source code, [Player.cs](https://raw.githubusercontent.com/Another-Axiom/GorillaLocomotion/main/Player.cs). It has no shipped values for cap or multiplier.
- **Fit:** F11 speed read back, F4 multiply with a ceiling. **Missing:** a tracked hand position as an input that holds the body.
- **Differs from:** cruise boost. Real movement is averaged and multiplied.

**16. Saved-up time burst** (Source and Unreal servers) - hypermovement glitch
- **What you do:** Hold back your movement for a moment, then send it all at once.
- **Why speed grows:** The server gives each player one movement tick per server tick and lets unused ones pile up. Source caps the pile at 24, about 0.36 s at 66.7 ticks per second. An Unreal networking mode is reported to have no cap: 60 s idle would give about 6 s at roughly 11× speed. The reporter read the code and did not reproduce it.
- **Evidence:** source code for Source, [player.cpp](https://raw.githubusercontent.com/ValveSoftware/source-sdk-2013/master/src/game/server/player.cpp) lines 3103, 3248 and 3398-3420. [Forum report](https://forums.unrealengine.com/t/independent-tick-server-trusts-client-frame-delta-with-a-time-budget-that-has-no-cap-allowing-speed-bursts/2851171.md) for Unreal.
- **Fit:** **Missing** in F13: "saved time: largest bank, fill rate, most spent per tick".
- **Differs from:** clock-rate tricks. Total time is unchanged; it arrives in one lump.

**17. Air-dash hop** (Cyberpunk 2077, 2020) - hypermovement glitch
- **What you do:** Air-dash just before landing, jump, repeat.
- **Why speed grows:** The dash adds 10 m/s (6.5 without stamina) with no check of current speed. Landing refills it. It also adds a −0.714 change to braking, which I read as braking at only 28.6 %. These numbers are from patch 2.5 scripts. The famous glitch was in 1.x, so the link between them is my guess.
- **Evidence:** [game scripts](https://raw.githubusercontent.com/CDPR-Modding-Documentation/Cyberpunk-Scripts/main/scripts/cyberpunk/player/psm/locomotionTransitions.script), and a [press report](https://www.vice.com/en/article/cyberpunk-2077-bunnyhopping-bug-makes-players-run-faster-than-any-car) saying it outruns any car.
- **Fit:** Full. F4 add 10, one use refilled on landing, F12 weakens braking.
- **Differs from:** your other dashes. The weak braking lasts into the next hop.

**18. Coptering** (Warframe, 2013-2015) - glitch that became standard
- **What you do:** Slide-attack in the air with a fast melee weapon.
- **Why speed grows:** The attack animation pushes you forward, and faster attack speed pushes harder. No formula found. Removed in Update 17 (2015).
- **Evidence:** documented, [Coptering](https://wiki.warframe.com/w/Coptering).
- **Fit:** Full. F12 push along facing, scaled by an attack-speed clock (F13).
- **Differs from:** the bullet jump. A weapon stat decides your travel speed.

**19. Oil slide and slam storage** (ULTRAKILL, 2020) - hypermovement and glitch
- **What you do:** Slide down a slope covered in gasoline. Or slam, then wall-jump before you land.
- **Why speed grows:** Normal slides stop at 72 u/s. On gasoline friction is off and slopes keep adding speed, until collisions break near 1,100 u/s. Slopes steeper than about 57.6° do not work. For slam storage, the wall jump cancels the fall but the stored slam is not wiped, so the next jump pays it out. The exact code cause is unknown.
- **Evidence:** documented, [Movement](https://ultrakill.wiki.gg/wiki/Movement).
- **Fit:** Full. F1 friction 0 by surface; F6 memory with "wall jump: does not wipe".
- **Differs from:** slam into slide, which pays out at once.

## Small extras, not counted

- **Boat on blue ice** (Minecraft): 72.7 m/s, against 8 on water ([Boat](https://minecraft.wiki/w/Boat)). Fits F1.
- **Riptide III trident** (Minecraft): adds 60 m/s where you look ([Riptide](https://minecraft.wiki/w/Riptide)). Fits F4.
- **Butterflying** (Halo 2 and 3): each cancelled melee lunge gives a small upward push ([Halopedia](https://www.halopedia.org/Butterflying)).
- **Drone lift** (Battlefield 6): hit the recon drone you stand on with the sledgehammer. [EA](https://www.ea.com/en/games/battlefield/redsec/news/battlefield-6-update-1-1-1-5) confirms the fix in 1.1.1.5. Cause unknown.
- **Overslide** (Halo Infinite): grapple, clip a ledge, then slide ([Kotaku](https://kotaku.com/halo-infinite-343-grappling-hook-slide-titanfall-shyway-1848467766)). No numbers, cause unknown.

## Sliders to consider adding

1. Slide after a blocked substep uses: what is left / the whole tick (find 1).
2. Past the largest number: broken number, touches everything (find 2).
3. Saved time: bank size, fill rate, most spent per tick (find 16).
4. Zone removed: sends an exit event or not (find 4).
5. Snap up onto a surface (find 12).
6. Step starts from: contact point / start of tick (find 5).
7. Tracked hand as an input (find 15).
8. Opposite keys held together: cancel / last one wins. This is the Snap Tap idea that Counter-Strike 2 banned in 2024. I saw it only in search results.

## Five best, in order

1. **Doom wallrunning:** exact lines, clear numbers, a new slider.
2. **Saved-up time burst:** a new kind of cause, easy to turn into a player skill.
3. **Metroid Prime Infinite Speed:** speed that breaks collision itself.
4. **Bugrigs reverse:** replaces your model with real numbers.
5. **Marauder wall-jump chain:** ready to use, fits fully, good to play.

## The ones I doubt

- **Cyberpunk:** the numbers are from a later patch than the glitch.
- **Unreal saved time:** the reporter never reproduced it, and I did not check the engine source.
- **Doom direction:** the bug report contradicts the source. My speeds come from a simplified rewrite with one straight wall.
- **Riptide with elytra above 500 blocks/s:** the wiki cites a video, and I did not open the bug report.
- **Halo 2 super bounce:** [Halopedia](https://www.halopedia.org/Super_bouncing) gives player theory only (sinking into a floor seam and being pushed out), with no numbers.
- **Roblox speed glitch:** a [forum fix](https://devforum.roblox.com/t/the-roblox-speed-glitch-fix/3397378) points to an off-centre centre of mass, but gives no speeds.

## What I could not open or find

- **Blocked:** speedrun.com, doomwiki.org, the Liandri Unreal archive and the Metroid fandom wiki. I did not try to get round the blocks.
- **Empty or cut off:** Mojang bug MC-276937 (elytra bounce) and PC Gamer's drone article.
- **Not found:** Metroid Prime decompilation repositories, a separate ULTRAKILL slam storage page and Natural Selection 2's skulk code.
- **Skipped on purpose:** GunZ source, because it is based on leaked code.
- **No numbers found:** Destiny 2 (the [2.2.0 notes](https://destiny.bungie.org/patchnotes/105) only say macro skating was reduced), Overwatch, Echo VR and Boneworks.
- **Search results only, so not reported as finds:** Splitgate, Deep Rock Galactic and Dishonored.
- **Not searched properly:** Call of Duty, Prey, Neon White, Dusk, The Finals and Marvel Rivals.
