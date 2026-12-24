# Odd causes, lists, RPGs and new games: 17 finds

- **Evidence:** finds 1 to 8 have a traced cause with numbers. In find 3 the rule comes from mods. In finds 5 and 6 it comes from player research.
- **"Mine"** marks my own sums or reading.
- **PEAK matters most for the plan.** It is listed under "No published cause", and find 1 gives one for the limp glide.

## A. Cause traced, with numbers

**1. Limp glide, or Play Dead glide** (PEAK, 2026) - hypermovement glitch
- **Do:** Glide, open the emote wheel, pick Play Dead. You go limp and speed up, but you can't steer.
- **Why:**
  - Every physics tick, each body part's speed is multiplied by a drag factor of 0.85. That factor is blended toward 1 by "ragdoll control", and control is 0 when limp. So the 15% loss per tick vanishes.
  - The glider pushes at 10 units/s². With drag that settles near 1.1 units/s. Without it you gain 10 units/s every second (mine, assuming 50 ticks/s).
- **Evidence:** decompiled game code, a player guide, and two mods that show the same drag rule.
  - [game files](https://github.com/rydrakeandlonk-rgb/spectrum-PEAK-mod) (`Bodypart`, `CharacterMovement`, `Glider`)
  - [mod 1](https://github.com/llleixx/PeakODM), [mod 2](https://github.com/ThePhaseless/PeakXR), [steps](https://allthings.how/peak-glider-glitch-how-to-trigger-the-ragdoll-speed-exploit/)
- **Caution:** in the late-November 2026 code, the glider's forward push is 0 while limp. That looks like a patch. I could not check the August version.
- **Fit:** F12 "limp" with friction muted to 0, while an F1 engine keeps pushing. Nothing is missing.
- **Differs:** the ragdoll cannon is a launch. Here going limp removes the speed limit, because drag was the only limit.

**2. Ditman** (Resident Evil 4, 2005) - glitch
- **Do:** Ready the Striker shotgun and swap weapons at once. Leon stays fast.
- **Why:** One Striker state sets the animation speed to 1.4. The next state sets it back to 1.0. The swap skips that second state. Moves are driven by animations, so everything runs 1.4 times faster.
- **Evidence:** source of a fix mod, [re4_tweaks](https://github.com/nipkownix/re4_tweaks), `dllmain/Gameplay.cpp` lines 54–68. Press articles say 1.5; the code says 1.4.
- **Fit:** F12 raises the body's F13 clock rate to 1.4, and the reset sits on "finished" only. No slider says "this action's animation speed", so F13 has to stand in.
- **Differs:** the New Vegas reload dash leaves a dash running. This leaves a multiplier on everything.

**3. Lost weight** (Lethal Company, 2023, seen in v49) - hypermovement glitch
- **Do:** As a non-host, get teleported while grabbing an item, then drop it.
- **Why:**
  - Walking speed is divided by carried weight, where 1 means empty. The teleport resets weight to 1, then the drop still subtracts the item.
  - A 50 lb item leaves 0.52, so about 1.9 times speed. 105 lb gives 0, a division by zero. More than that goes negative, so you run backward (mine).
- **Evidence:** mods that copy or patch the rule: [LethalInternship](https://github.com/Szumi57/LethalInternship) (`NpcController.cs`), [LethalThings](https://github.com/EvaisaDev/LethalThings) (`ProjectileWeapon.cs`), and a [player thread](https://steamcommunity.com/app/1966720/discussions/0/4413047117229962238). The teleport steps, the pound scale and the later floor at 1 came from search excerpts only.
- **Fit:** F6 Memory (undo kept, penalty wiped) with an F1 limit of base / memory. Missing: a "divide by this value" choice with a chosen result at 0.
- **Differs:** the lost-leg bonus adds a fixed amount. This curve shoots up near zero and then flips direction.

**4. Elden Ring zip** (2022) - hypermovement glitch
- **Do:** Hold block for 126 frames, then add walk for 7 frames, at a steady 60 fps. You shoot forward in one frame.
- **Why:**
  - The walk input lines up with the moment the block animation loops, and speed comes out wrong. The wiki only "believes" this. The code cause is unknown.
  - Its table shows a pattern. Waiting 0 to 5 extra loops gives 520, 339, 254, 202, 168 and 144.
  - I fitted **995 / (loops + 1.92)**, which matches all six within 0.6%. So something seems to be divided by elapsed animation time.
  - A second tap makes a mega zip, 270 to 640% longer.
- **Evidence:** [SoulsSpeedruns wiki](https://soulsspeedruns.com/eldenring/zipping), measured from game memory. It says the zip works on every version; other pages say it was patched.
- **Fit:** R0 window plus a one-tick F4 kick read from a curve. That is a model, not the cause. Missing: movement taken from an animation loop.
- **Differs:** nothing in the catalogue gets speed from an animation loop point.

**5. Impulse ramps and cart supercharging** (Dwarf Fortress, 2012) - hypermovement glitch
- **Do:** Lay a flat row of connected track ramps and push a minecart in.
- **Why:**
  - Each ramp adds about 5,000 speed units per step (100,000 = one tile per step). The game checks that the ramp is connected, not that the cart went downhill.
  - Top speed is about 250,000 to 270,000.
  - A cart hit by one that is 1 to 100% heavier leaves faster than momentum allows, with bursts up to 17 tiles per step.
- **Evidence:** [player masterclass with tests](https://df-walkthrough.readthedocs.io/en/latest/masterclass/minecart-education.html).
- **Fit:** W1 with an F1 engine, no height test. Supercharging is an F4 keep above 1, read from the mass ratio.
- **Differs:** turbo pads are meant to push. This is a "downhill" bonus paid on the flat.

**6. Stored tilt: lag high jump, pressure fling, ladder flick** (Roblox) - glitch
- **Do:** Jump so your body tips into a wall or edge, and stay there. When the jump state ends you are thrown up.
- **Why:** While jumping, the force that keeps you upright is off, so tilt builds up. Then it returns and straightens you against the wall. More tilt means more push. Default centre of mass is 0.2778 studs below the root, and setting it to 0 kills the trick.
- **Evidence:** player research: [jump frames](https://glitchingdocs.gitlab.io/tips/j-frames.html), [pressure fling](https://glitchingdocs.gitlab.io/movement/pressurefling.html). I left out that site's page that cites a 2016 source leak.
- **Fit:** F12 mutes a spring, F10 ends it, B1 supplies spin. Missing: **F8 that pulls on tilt in degrees**, with the turning force pushing off contacts.
- **Differs:** doorframe launches store overlap. This stores an angle.

**7. Poopwalk, and skipping the run-up** (Dark Souls, 2011) - two glitches
- **Do:** Hold an invalid item and parry on the exact frame your shield finishes lowering. For the run-up, block or swap weapon just as you start to run.
- **Why:**
  - Poopwalk halves the distance every animation carries you, but not its playing time. It stacks up to 15 times, to 1/32,768 (mine).
  - Any upper-body action also skips the run-up, so you reach full speed at once.
- **Evidence:** [Poopwalk](https://soulsspeedruns.com/darksouls/poopwalk), [character acceleration](https://soulsspeedruns.com/darksouls/character-acceleration).
- **Fit:** F6 with ×0.5 per copy, 15 copies. The run-up skip is F1 "largest step" removed by an F12 action. Missing: a **"distance scale of the action's own motion"** slider. Above 1, it becomes a hypermovement tool.
- **Differs:** stacked buffs change speed. This changes how far each animation reaches.

**8. Warp by list** (Second Life) - glitch, later made an official function
- **Do:** Sit on a scripted object that sends itself one long list of moves.
- **Why:** Each move is limited to 10 m, but the limit is checked per entry and the whole list runs in one server frame. The script allows 411 entries, so about 4,110 m at once (mine).
- **Evidence:** [WarpPos](https://wiki.secondlife.com/wiki/WarpPos).
- **Fit:** F15 with a 10 m limit per use and 411 uses per tick. R0 needs "uses per tick" above 1.
- **Differs:** this is not tunnelling. The limit works, but it counts entries instead of time.

## B. Cause partly known

**9. Near-200 move speed** (Caves of Qud, before July 2020) - hypermovement glitch
- **Do:** Stack move speed toward 200.
- **Why:** The cost of a step shrank toward 0, so you got nearly endless steps per turn. The new cost is 100,000 / move speed.
- **Evidence:** [patch notes](https://gog.com/forum/caves_of_qud/patch_notes/page5), [current formula](https://wiki.cavesofqud.com/wiki/Movespeed).
- **Fit:** the same missing "divide by" as find 3.
- **Differs:** the bonus is normal. The curve breaks.

**10. Absorb Speed chain** (Oblivion Remastered, 2025) - hypermovement glitch
- **Do:** Cast two Fortify Speed spells in turn on a summoned skeleton, then absorb its speed.
- **Why:** 33 casts gave 222 million Speed and 40 gave about 1.8 billion, roughly ×1.35 per cast (mine). More casts wrap to about 0, which fits a 32-bit limit (mine). Why it multiplies: cause unknown.
- **Evidence:** player report via [Shazoo](https://shazoo.ru/2025/05/30/168355/igrok-oblivion-remastered-vyletel-za-predely-mira-posle-odnogo-saga-razognavsis-do-222-millionov-edinic-skorosti). Some of the cast counts came from a search excerpt.
- **Fit:** F6 fill of ×1.35 per use, F13 wrap, and a transfer from another body.
- **Differs:** the catalogued stacks add. This one multiplies on someone else, then you take it.

**11. Two controllers, double speed** (Pokémon Scarlet/Violet, 2022) - glitch
- **Do:** Pair two Joy-Cons as two players and push both sticks diagonally.
- **Why:** Both sticks drive one trainer and are added, giving about ×2.
- **Evidence:** [Kotaku](https://kotaku.com/pokemon-scarlet-violet-glitch-speedrun-joycon-exploit-1849808299), which tested it. Why only diagonally: cause unknown.
- **Fit:** I1 "not normalised". Missing: number of input devices added together.
- **Differs:** straferun tops out at ×1.41. This counts the whole stick twice.

**12. Empty hands** (Counter-Strike 2, April 2026) - glitch
- **Do:** Throw a grenade, then press the hand-switch key right after the throw ends.
- **Why:** The game loses track of what you hold, so no weapon slows you: about 260 u/s instead of 250.
- **Evidence:** player reports via [Hawk Live](https://hawk.live/posts/a-bug-was-found-in-cs2-that-allows-players-to-run-faster) and [Key-Drop](https://key-drop.com/blog/cs2-speed-exploit-movement-bug-2026/). A "4 times faster" claim appears only in a search excerpt, and I doubt it.
- **Fit:** F1 limit read from the held item, with an empty slot meaning 260.
- **Differs:** lost-leg speed needs a buff. Here the limit has nothing to read.

**13. Cloak and microwarpdrive** (EVE Online) - accepted trick
- **Do:** Cloak, then start the drive at once.
- **Why:** The drive's +500% runs one 10 s cycle under the cloak's −75%. At the end you have at least 75% of normal top speed, which is what warp needs.
- **Evidence:** [EVE University](https://wiki.eveuniversity.org/Cloak_trick).
- **Fit:** two F6 buffs with different end times, then F15. Nothing is missing.
- **Differs:** a penalty and a boost overlap on purpose.

**14. Baked centre of mass** (Roblox) - glitch
- **Do:** Equip an item while an animation holds your arm out, then jump backward.
- **Why:** The off-centre pose gets saved as your balance point, so you drift sideways and gain reach. How that becomes speed: cause unknown.
- **Evidence:** [developer forum](https://devforum.roblox.com/t/welding-or-unwelding-a-part-to-a-humanoid-can-cause-a-speed-glitch/1202120).
- **Fit:** B1 centre of mass written once from an F12 pose. Missing: centre of mass as a value that rules can write.
- **Differs:** the catalogue has no saved wrong balance point.

**15. Passenger pushes the car** (Roblox, July 2026) - hypermovement glitch
- **Do:** Stand in a pickup bed while it drives.
- **Why:** Truck and passenger are simulated on different machines, so late forces pile up. Staff call it a long-standing problem.
- **Evidence:** [developer forum](https://devforum.roblox.com/t/pickup-bed-player-physics-causes-extreme-vehicle-acceleration/4759663).
- **Fit:** F8 with "other side feels" 0 and a delayed value in R0.
- **Differs:** like prop flying, but caused by delay.

**16. Binoboost** (Dark Souls II, 2014) - glitch
- **Do:** While zoomed with binoculars, roll and attack together, and lower them just before the roll ends.
- **Why:** You get about 3 s of extra speed and can chain it. The attack input is stored until you use binoculars normally or load. Cause unknown; no speed value.
- **Evidence:** [wiki](https://soulsspeedruns.com/darksouls2/binoboost), [archived guide](http://web.archive.org/web/20200606143849/https://pastebin.com/uZSZY7ic). They disagree on the patch number.
- **Fit:** F6 stored input plus F12 replaced early.
- **Differs:** an item's zoom view breaks the roll's end.

**17. Dash and hook carry-overs** (2020 to 2026) - mechanics and glitches
- **Crimson Desert:** the aerial stab chained in any direction. The patch kept it with rising stamina cost and removed the long slide on slopes ([source](https://allthings.how/pearl-abyss-turned-crimson-deserts-aerial-stab-exploit-into-an-official-movement-mechanic/)).
- **Cyberpunk 2077:** each mid-air dodge added speed with no air loss ([source](https://www.vice.com/en/article/cyberpunk-2077-bunnyhopping-bug-makes-players-run-faster-than-any-car)).
- **Palworld:** cancel the grapple mid-pull, jump, then glide ([source](https://allthings.how/palworld-1-0-how-to-fly-faster-than-jetragon-without-a-mount/)).
- **No Man's Sky:** sprint, melee, then jetpack ([source](https://gamerguides.com/no-mans-sky/guide/walkthrough/tips-and-tricks/how-to-melee-boost)).
- **Fit:** F4 add plus F12 cancel. No speeds are published. All are close to things you already have.

**Grand Theft Auto 6:** I found no new launch with a known cause. The nearest is a [Quick Resume glitch](https://mixed-news.com/en/gta-6-xbox-quick-resume-glitch-unlocked-frame-rate/) that lifts the 30 fps cap and makes the world run faster (cause not established).

## Sliders the forms lack
1. Divide by a value, with a chosen result at zero (finds 3, 9).
2. An action's own motion: distance scale and playback rate (2, 4, 7).
3. A spring on tilt angle that can push off contacts (6).
4. Several input devices added together (11).
5. Uses per tick above 1 (8).
6. Centre of mass that rules can write (14).

## Five best, in order
1. **Limp glide:** real numbers, and it fills a gap in the plan.
2. **Stored tilt:** a new kind of stored energy.
3. **Lost weight:** a simple rule with a wild curve.
4. **Elden Ring zip:** the ratio pattern can be tested.
5. **Poopwalk run in reverse:** stacking action distance would be fun to play.

Ditman comes sixth. It is the cleanest cause, but only ×1.4.

## Ones I doubt
- **Find 1:** whether it still works, and what the August code looked like.
- **Find 10:** the numbers come from one player.
- **Find 12:** any gain above 10 u/s.
- **Find 6:** the explanation is good player research, not code.

## Search results only, not opened or not confirmed
- **Helldivers 2:** emote flight.
- **Left 4 Dead and Far Cry 5:** "speedglitch", where the whole game runs too fast.
- **Skate (2025):** I opened [a report](https://www.gamingbible.com/news/skate-4-release-bugs-694111-20250917) that rolling on foot beats skating, but it gives no cause.
- **Dota 2 fountain hook:** [steps opened](https://www.gosugamers.net/dota2/features/37498-three-major-bug-fixes-that-affected-the-competitive-scene). The hook seems to drag you to where Pudge is now, not where he cast it. The page doesn't state that cause.

## Could not open
- **Refused (403):** speedrun.com guides, TV Tropes, Prima Games, Insider Gaming, Nintendo Life, TalkEsport, Warframe forum, and the Elder Scrolls Online and Guild Wars 2 forums.
- **Too many requests (429):** the Dwarf Fortress wiki.
- **Cut off:** GamesRadar and PC Gamer articles, including the new GTA 4 swing-set and Crimson Desert gliding pieces.
- **Searched, nothing usable:** Goat Simulator, R.E.P.O., Star Citizen, Black Desert, Veloren.
- **Not searched properly:** Gothic, Two Worlds, Fable, Bully, Saints Row and Red Dead. Treat those as open.

I changed no files.
