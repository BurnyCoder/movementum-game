# Search report: 2D games

I have 18 finds, 13 of them read in code. None of the 18 is named in the catalogue. I changed no files.

- **Units:** px/f means pixels per frame, 60 frames per second unless I say otherwise.
- **"My test"** means I copied the rule into a small in-memory script. I did not run the real game.
- **Code sources:** published source, community decompilations made from the released games, or a fan-made simulator. None is a leaked-code repository, as far as I could see.

## A. Traced to the cause in code

### 1. Left+right speed (Zelda II, 1987) – hypermovement glitch
- **What you do:** Hold left and right together. Jump, let go at the moment you are fastest, and jump again to keep the speed.
- **Why speed grows:**
  - The held buttons (1 or 2) pick a row in a small table. Both together make 3, which reads past the table's end.
  - The push becomes +24 instead of +1, and it is applied twice per frame, so +48 per frame. The limit becomes 8 instead of 24.
  - The limit is only tested as "is speed exactly equal to it", so the speed jumps over it.
  - Speed is one signed byte in 1/16 px/f. Normal top is 24 (1.5 px/f). The glitch reaches 127 (7.9 px/f), then wraps to −128 (−8 px/f).
  - In the air with no direction held, nothing slows you.
  - My test: 224 of 256 starting speeds never settle. From 0 the speeds go 48, 96, −112, −64, −16, 8.
- **Evidence:** source code and documented. [prg0.asm and prg7.asm](https://github.com/FiendsOfTheElements/z2disassembly), [TASVideos thread](https://tasvideos.org/Forum/Topics/15047).
- **Fit:** F1 (push 48, limit 8) plus the F13 wrapping number grid. Missing:
  - an I1 value for "both opposite keys held";
  - an F1 choice "limit tested at or beyond it / only exactly on it".
- **Nearest in catalogue:** Quake 2 speed sign flip. That one also wraps, but the speed there does not come from a key pair.

### 2. Moonfall (Super Metroid, 1994) – hypermovement glitch
- **What you do:** Moonwalk backwards with an aim button held, then press jump. You fall faster and faster, right through floors.
- **Why speed grows:**
  - The turning jump skips the "start jump" code, so the vertical state stays "none" instead of up or down.
  - The code for "not going down" subtracts gravity with no limit, because it was meant to slow a rise.
  - Only the "down" code has the 5 px/f cap, and it too is tested only by "not equal to 5".
  - Gravity is 0.109 px/f per frame. A normal fall hits the cap after 46 frames. A moonfall is at 16 px/f after 147 frames and keeps going.
- **Evidence:** source code and documented. [Bank $90, routine 90:90E2](https://patrickjohnston.org/bank/90), [wiki](https://wiki.supermetroid.run/Moonfall).
- **Fit:** F1 gravity, limit none, on condition "Memory says neither rising nor falling". It fits today if gravity can be switched by a Memory value.
- **Nearest in catalogue:** leftover-state bugs. Here a missing state removes the cap.

### 3. Zip (Mega Man 1 and 2, 1987/88) – hypermovement glitch
- **What you do:** Get inside a wall at least 16 px from its left edge, then stand and face left. You shoot right.
- **Why speed grows:**
  - The game checks one point 8 px in front of you and snaps you to the 16 px tile grid.
  - Facing left, the snap puts that point on the first pixel of the next tile. In a normal room that tile is empty. Inside a thick wall it is solid too, so the next frame pushes you another full tile.
  - That gives 16 px/f, against a walk of 1.375 px/f (about 11.6 times).
  - Facing right, the snap leaves the point on the first pixel of the same solid tile, so nothing more happens.
  - My test of the Mega Man 2 rule:

| Inside the wall | Result |
|---|---|
| Face left, standing | +16 px every frame |
| Walk left | held in place |
| Face right | stuck |

  - TASVideos lists the same facing rules and notes that facing and walking differ.
- **Evidence:** source code for Mega Man 2, documented for both. [bank0E_game_engine.asm, player_horiz_movement](https://github.com/plasticsmoke/megaman2-disassembly-ca65), [TASVideos](https://tasvideos.org/GameResources/NES/Rockman).
- **Fit:** F15, or F8 "position only": step up to one tile (16 px), stays there, speed kept 0, one try per tick. Missing: "push direction from facing" and "snap to grid line, just inside / just outside".
- **Nearest in catalogue:** Sonic 2 wall ejection gives real speed, 1 px/f per px of depth. A zip gives no stored speed, only a fixed step per tick.

### 4. Depth becomes speed, and stacked red lines (Line Rider, 2006) – hypermovement glitch
- **What you do:** Draw a line so the sled starts a tick deep inside it, or stack many red lines on one spot.
- **Why speed grows:**
  - Speed is not stored. It is "position now minus position before".
  - A line moves a point out but leaves its old position alone, so every px of push-out becomes 1 px/f of speed.
  - Lines act up to 10 px deep. My test on one free point: 5 px deep gives 4.99 px/f, 9.9 px gives 9.89 px/f.
  - Each red line adds 0.1 px/f per hit, with 6 solver rounds per frame. In my test, 100 stacked red lines took a point from 3.3 to 64.6 px/f in one burst.
- **Evidence:** source code. [lr-core](https://github.com/conundrumer/lr-core), files SolidLine.js, AccLine.js, constants.js. I did not test a full sled.
- **Fit:** F8 with speed share 1 px/f per px, largest depth 10 px, all contacts add up. Or F11 "speed read back from real movement". Check that several contacts in one tick can each count.
- **Nearest in catalogue:** Sonic 2 wall ejection has the same 1 to 1 share. The new parts are that it comes free with position-based physics, and that contacts stack.

### 5. Wolf run snaps to full speed, left only (Symphony of the Night, 1997) – glitch
- **What you do:** Run left as the wolf, without the Power of Wolf relic.
- **Why speed grows:**
  - Running right starts at 2 px/f and gains 3/128 px/f each frame up to 3, about 43 frames.
  - The left limit check lost its minus sign. It asks "is speed below +3", which is always true when going left, so you get −3 at once.
- **Evidence:** source code. [wolfForm.c](https://github.com/Xeeynamo/sotn-decomp/blob/master/src/dra/wolfForm.c). The decompilers mark it as a bug.
- **Fit:** F1 with different values per direction (left: jump to the limit at once). Missing: separate limits for the two sides of one axis, if F1 has only one limit.
- **Nearest in catalogue:** nothing close. It is a one-sided limit that acts as a boost.

### 6. Wolf slope jump (same game) – mechanic
- **What you do:** Jump from a wolf run on a slope.
- **Why speed grows:** Upward speed = sideways speed + 3.5. At the relic speed of 9 px/f you leave at 12.5 px/f instead of 3.5. On the other slope direction you get only 0.5.
- **Evidence:** source code, same file, func_8012CCE4. Which slope counts as uphill is my reading of the flags.
- **Fit:** F4: up add = 1 × flat speed + 3.5, on condition slope sign.
- **Nearest in catalogue:** Sonic slope physics turns speed along the slope. This copies the speed upward and keeps the sideways part.

### 7. Double volt, "alovolt" (Elasto Mania, 2000) – hypermovement glitch, for spin
- **What you do:** Press both lean keys in the same instant.
- **Why spin grows:**
  - A lean changes spin by 12 at once and takes it back a moment later. The undo may not go past the stored start value, and then 3 is lost to friction.
  - With both keys, the right lean stores 0 and the left lean stores −12. The first undo is cut off at 0, the second takes the full 12.
  - My test: one lean ends at 0. Both keys end at −9. Three times in a row ends at −27, with no limit in this rule.
- **Evidence:** source code. [Engine.cpp](https://github.com/Smibu/eol2/blob/master/src/elmaphys/Engine.cpp), a community client built on the published Elasto Mania Classic code. The name and the player reports I saw only in search results. Spin units are the engine's own.
- **Licence warning:** the code's licence forbids commercial use of its formulas and has other limits. Use the idea, not the code.
- **Fit:** two F4 kicks on spin, each with a timed undo in F6. Missing: "undo is clamped to the value saved at press".
- **Nearest in catalogue:** stale saved speed. Here two saved values undo each other in the wrong order.

### 8. Hook, hammer and speed ramp (Teeworlds, 2007, and DDNet) – mechanics
50 ticks per second, px per tick.
- **What you do:** Hook a wall to swing. Hook a friend, who then hammers you, and climb together.
- **Why speed grows:**
  - **Wall hook:** pulls 3 per tick. The pull counts only if your new speed is under 15 or lower than before. It lasts up to 1.25 s.
  - **Player hook:** the target gets 1.5 times the pull and you get 0.25 times, limit 15 on each axis. The two pulls are not equal and opposite, so pairs gain height.
  - **Hammer:** about 11 up, once per 16 ticks. Gravity takes 8 in that time, so about +3 net per hit.
  - **Key held = no friction:** friction acts only when no direction is held, so extra speed stays.
  - **Speed ramp:** above 11, sideways travel is multiplied by 1/1.4^((speed×50 − 550)/2000), but the stored speed stays whole. By my maths, more than about 119 per tick makes you travel less, not more.
- **Evidence:** source code. [gamecore.cpp, tuning.h, character.cpp](https://github.com/ddnet/ddnet/tree/master/src/game).
- **Fit:** F8 or F1 hook, F4 hammer, W2 grenade. The ramp fits R0 "writes: this tick's move only" with a curve over total speed. Missing: separate pull shares for the two ends of a rope.
- **Nearest in catalogue:** Worms reel pump. Here the gain comes from unequal pulls, not from shortening the rope.

### 9. Launch pad jump and downhill jump chain (N++, 2015) – mechanics
- **What you do:** Jump within about 4 frames of touching a launch pad. On slopes, jump each time you land while going downhill.
- **Why speed grows:**
  - The 3.33 px/f run limit is checked only when your keys push you. Pads and jumps ignore it.

| Launch pad | Pad alone | With the jump |
|---|---|---|
| Sideways | 3.43 px/f | 6.10 px/f |
| Straight up | 6.86 px/f | 7.99 px/f |

  - A downhill jump adds 0.67 × slope share sideways every time. On a 45° slope that is 0.47 px/f.
  - Every floor or wall jump also moves your position by the jump amount in that same frame.
  - A booster adds 2 px/f along your motion.
  - Air drag is only about 0.7% per frame.
- **Evidence:** source code of a fan-made simulator, not the official game. [nsim.py](https://github.com/SimonV42/nclone/blob/HEAD/nsim.py).
- **Fit:** F4 kicks along the surface normal, plus F6 for the 4-frame window. The extra move fits F15. Nothing big is missing.
- **Nearest in catalogue:** coyote time. Here the late window stacks a second kick on the first.

### 10. Super speed / spin speed (A Link to the Past, 1991, Japanese 1.0) – glitch
- **What you do:** End a dash so the dash speed setting stays on, for example around stairs. Then walk freely at dash speed.
- **Why speed grows:** Walking uses a speed table, and dash is just row 16. If the row number is not reset, you walk at 4 px/f instead of 1.5, in all 8 directions.
- **Evidence:** source code for the table and the leftover setting. [zelda3 player.c](https://github.com/snesrev/zelda3/blob/master/src/player.c). The exact button steps I saw only in search results.
- **Fit:** F6 "speed setting" that is not cleared, read by F1. Fits.
- **Nearest in catalogue:** stale speed bugs. Here a stale row number gives full steering, not a stale speed.

### 11. Super wavedash and moonwalk (Melee, 2001) – glitch and mechanic, partly traced
- **What you do:** As Samus, roll a bomb. Tap the opposite way on frame 41 and the wanted way on frame 42. For the moonwalk, dash and roll the stick back without a quick turn.
- **Why speed grows:**
  - The ground limit is skipped on any frame where the push is against your motion.
  - On the last frame of the bomb move, a reversal therefore gives one unlimited push. After that only normal friction slows you, so you slide about the length of Final Destination.
  - In the moonwalk, the dash action pushes you toward the stick while your facing stays the same.
- **Evidence:** documented, and partly source code. [ftsamusspeciallw0.c, ftcommon.c, ftCo_Dash.c](https://github.com/doldecomp/melee), [SmashWiki](https://www.ssbwiki.com/Super_wavedash). I did not find Samus' push value, so the size of the jump is inferred.
- **Fit:** F1 with an R0 condition "limit only when the push goes with the motion". Fits if conditions can compare push and speed direction.
- **Nearest in catalogue:** wavedash. That is an air dodge into the ground, a different rule.

### 12. Throw recoil (Celeste, 2018) – mechanic
- **What you do:** Carry an object, turn your back to your travel direction, and throw.
- **Why speed grows:** The throw adds 80 px/s opposite to your facing, with no limit check. Run speed is 90 px/s and dash speed 240, so a dash becomes 320.
- **Evidence:** source code. [Player.cs, Throw()](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs). I did not confirm the name "backboost" on an opened page.
- **Fit:** F4 (80 px/s, against facing, no limit). Fits fully.
- **Nearest in catalogue:** blast and recoil. Here the direction is facing, not aim, so you can throw backward while moving forward.

### 13. Side jump, backflip and "superman" (Soldat, 2002) – mechanics
- **What you do:** Side jump, then press the opposite key with jets on. Or lie flat in the air with jets on.
- **Why speed grows:**
  - A side jump pushes 0.30 sideways and 0.25 up on each of 7 animation frames.
  - A backflip with up held pushes 0.45 up on frames 2 to 7.
  - Lying flat turns jet lift (0.10 up) into 0.05 sideways.
  - The hard cap is 11 per axis, so a diagonal is faster.
- **Evidence:** source code. [Control.pas, Sprites.pas, Constants.pas](https://github.com/opensoldat/opensoldat/tree/develop/shared). I did not work out the total gain per trick.
- **Fit:** F12 action with F4 kicks on chosen frames. Jet direction by body pose needs B1. Fits.
- **Nearest in catalogue:** jet and jump entries. The kick here is spread over animation frames.

## B. Documented on opened pages, code not read

### 14. Hoik (Terraria, 2011) – glitch turned feature
- **What you do:** Build a row of sloped blocks like saw teeth and step in.
- **Why speed grows:** A slope that overlaps you moves you out by one tile each tick, straight into the next slope. One row gives 60 tiles/s and two moves per tick give 120. Vertical reaches 180. A minecart does 48.4. Your stored speed is lost.
- **Evidence:** documented. [Terraria Wiki](https://terraria.wiki.gg/wiki/Hoik).
- **Fit:** F8 "position only" plus W1 saw-tooth pieces. Fits.
- **Nearest in catalogue:** find 3 is the closer cousin. A zip needs an inside-wall start. A hoik hands you on through open space, so players can build it.

### 15. Roll through enemies (Donkey Kong Country, Game Boy Color, 2000) – mechanic
- **What you do:** Roll into a line of enemies and hold the button.
- **Why speed grows:** Roll speed is 2.75 px/f, and each enemy adds 0.56. Speed is locked for 15 frames (Donkey) or 20 (Diddy), then falls by only 1/256 px/f per frame. The highest seen is 5.8 after six hits.
- **Evidence:** documented. [TASVideos 7613S](https://tasvideos.org/7613S).
- **Fit:** F4 on hit, plus an F12 action with an engine lock and tiny friction. Fits.
- **Nearest in catalogue:** spindash and drop dash. Those are charged. This one is fed by targets.

### 16. Airdash of total speed, and ceiling "magnet hijack boost" (Dustforce, 2012) – mechanic and glitch
- **What you do:** Fall fast, then airdash nearly sideways. Or dash down exactly at a ceiling corner.
- **Why speed grows:**
  - An airdash within 18° of flat keeps 100% of your total speed, falling included, and turns it sideways. The minimum is 522, the normal run limit. Steeper dashes keep 1 − angle/90°.
  - At a ceiling corner, the down speed is added first and the sum is then turned along the ceiling.
- **Evidence:** documented. [TASVideos 10584S](https://tasvideos.org/10584S), [notes page](https://tasvideos.org/HomePages/Riokaii).
- **Fit:** F5 turn with share by angle, floor 522. Order "F4 before F5" gives the ceiling trick. Fits.
- **Nearest in catalogue:** Celeste ultra keeps sideways speed × 1.2. This one converts falling speed fully.
- **Open point:** air friction above 522 is much stronger to the left. Cause unknown.

### 17. Big Toss, dive-kick slide and water scaling (Symphony of the Night, 1997) – mechanics
- **What you do:** Lose at least half your health in one hit, or land a dive kick with no direction held.
- **Why speed grows:**
  - Big Toss throws you at 8 px/f. Walking is 1.5.
  - A dive kick carries 4.5 px/f onto the ground if you release the direction before landing.
  - Shield dash averages 3.5 px/f, because raising the shield cancels the backdash's ending.
  - Under water the game multiplies speed by 3/4 before the move and by 4/3 after it.
- **Evidence:** documented. [TASVideos](https://tasvideos.org/GameResources/PSX/SymphonyOfTheNight), [Speed Demos Archive](https://kb.speeddemosarchive.com/Castlevania:_Symphony_of_the_Night/Game_Mechanics_and_Glitches). The water rule is from [692E8.c](https://github.com/Xeeynamo/sotn-decomp).
- **Fit:** F4 with size by share of health lost. Missing if absent: "health lost" as an amount source. Water fits R0 "this tick's move only".
- **Nearest in catalogue:** damage boost. Here the size has a health threshold.

### 18. Arm pumping (Super Metroid, 1994) – glitch
- **What you do:** While running, tap the aim buttons as fast as you can.
- **Why speed grows:** Every change of arm pose moves you 1 px forward on the ground. At most 30 per second, so up to about 30 px/s extra. Speed itself does not change.
- **Evidence:** documented. [Wiki](https://wiki.supermetroid.run/Arm_Pumping), [TASVideos](https://tasvideos.org/GameResources/SNES/SuperMetroid). I did not find the code line.
- **Fit:** F15, step 1 px on each pose change, ground only. Fits.
- **Nearest in catalogue:** none of the position tricks there is triggered by a pose change.

## How different games cause zips

| Game | Cause | Result |
|---|---|---|
| Mega Man 2 | Snaps to the tile edge ahead of your facing, and that edge is solid too | 16 px/f, no stored speed |
| Terraria | Each slope pushes you into the next slope | 1 tile per tick |
| Line Rider | Speed is computed from positions | depth in px = speed in px/f |
| Sonic 2 (already in catalogue) | Push-out is written into speed | depth in px = speed in px/f |

## What the forms seem to lack

1. **Limit test choice in F1:** "at or beyond" or "only exactly on it". Zelda II and Super Metroid both need it.
2. **Both opposite keys held in I1:** cancel, first wins, last wins, or a value of its own.
3. **Snap to a grid line**, just inside or just outside, with direction from facing.
4. **Different limits for the two directions of one axis.**
5. **Timed undo that is clamped** to the value saved at press.

## Five best, in order

1. **Left+right speed (Zelda II).** Fully traced, and it gives two missing sliders.
2. **Zip (Mega Man 2).** Fully traced, and my test matches the players' rules.
3. **Moonfall (Super Metroid).** One missing state removes the fall cap.
4. **Depth becomes speed (Line Rider).** The simplest rule with the biggest burst.
5. **Double volt (Elasto Mania).** An undo-order bug that would also work for sideways speed.

Runner-up: hoiks, because players can build them.

## Finds I doubt

- **Super wavedash:** the size of the overshoot is inferred.
- **Super speed:** the trigger steps are not confirmed.
- **N++:** the numbers come from a fan simulator.
- **Soldat:** the pushes are real, but I did not measure the gain.

**Weak leads, not counted as finds:**
- **Hollow Knight** ([community glitch sheet](https://docs.google.com/spreadsheets/d/1wKEPJsSWDAXUITmT34Zc83AHiVmCyvpx95QPduCvN5U/edit), opened, no numbers):
  - Inventory drop: opening the inventory in the air removes the fall cap. Fixed in the newest patch.
  - Super slide: pausing on the exact killing blow makes you very fast. Cause unknown.
- **Cave Story** ([TASVideos post](https://tasvideos.org/Forum/Posts/292521), opened): slow to below 512, then clip a solid enemy's corner. The push gives 1023, against a normal limit of 845. Cause unknown.
- **Super Mario World** ([TASVideos](https://tasvideos.org/GameResources/SNES/SuperMarioWorld), opened): left+right on a cloud gives 36 to 52. Cause unknown.
- **Ori and the Blind Forest** ([Speed Demos Archive](https://kb.speeddemosarchive.com/Ori/Techniques_and_Glitches), opened): saving during a charge jump gives extreme speed on reload. Cause unknown.
- **Rain World** (community movement guide, opened in part): throwing items mid-jump adds speed. No numbers.

## What I could not open or find

- **Refused (403), not worked around:** speedrun.com guides for New Super Mario Bros. and Ori 2, the Zelda Dungeon spin speed page, and the Smashboards super wavedash thread.
- **Did not load or was cut off:** the Dustforce wiki mirror and PC Gamer's article on the Silksong flying glitch.
- **Nothing useful found:** Noita player speed, Metroid Dread, Rivals of Aether, Brawlhalla.
- **Not searched properly:** Super Meat Boy, Spelunky, Geometry Dash, Getting Over It.
- **Cause not traced:** Symphony of the Night zips (32 px/f down, documented only).
