# Movement finds: 3D platformers, adventure and action games

**Summary:** 20 finds. Seven are traced to a cause with numbers: 1, 2, 3, 5, 6, 8 and 10. In 10 one step is still open. Nothing was tested in a running game. "My model" means I ran the source's numbers in memory. "Search only" means I saw it only in search results and did not open the page. I wrote no files.

## A. Traced to a cause

**1. Speed Zoomer (Jak 3, 2004) – hypermovement glitch**
- **Do:** freeze time with Light Jak, shoot the hoverbike several times with the Wave Concussor, then ride it. The wiki says weak ones slow down, and strong ones gain speed exponentially until you die.
- **Cause (my reading of the source):**
  - The speed limiter never compares speed with a cap. It cancels a share of this tick's net push, so net push × (1 − 0.75 × √(speed / 40 m/s)).
  - Above 71.1 m/s that factor is negative, so drag pushes you forward.
  - A second part of the limiter also brakes along your travel, scaled by engine push and slide angle.
- **Numbers:**
  - The bike's top speed is 40 m/s. Each full Concussor hit adds up to 10 m/s, and almost no damping runs during the freeze.
  - In my model (straight line, no ground, no lift), coasting sideways runs away between 106 and 108 m/s, and coasting forward between 220 and 230.
  - From 108 m/s sideways it reaches 1,000,000 m/s in 4 s. Full throttle sideways never runs away.
- **Evidence:** source code for the cause, wiki for the behaviour. [wiki](https://wiki.jakspeedruns.com/Speed_Zoomer), [hvehicle-physics.gc](https://github.com/open-goal/jak-project/blob/master/goal_src/jak3/levels/factory/car/hvehicle-physics.gc), [bike.gc](https://github.com/open-goal/jak-project/blob/master/goal_src/jak3/levels/city/traffic/vehicle/bike.gc)
- **Fit:** F4 kicks, F13 clock rate 0.05, F1 drag. **Missing:** a readable value "net push so far this tick", with a cancelled share that may pass 100 %.
- **Differs:** catalogue limits are one-sided or absent. This one over-corrects and turns drag into thrust.

**2. Jetboard hover glitch (Jak II, 2003; also Jak 3) – glitch, endless climbing**
- **Do:** cancel a side trick into an up or down trick, then cancel that into another one, and repeat.
- **Cause (my reading of the Jak II source):**
  - Each trick is a small new jump of 0.9 m (1.2 m at most), allowed only while you are still rising.
  - The new jump keeps your current rise: new up speed ≈ √(old² + 2 × 60 × 0.9) + 0.5 m/s.
  - The jump is sized for gravity 60 m/s², but the trick then flies at gravity 36, so it rises about 1.65 m instead of 1.
  - An "already used" mark should block repeats. The game sets the mark first, then runs the old trick's exit code, which wipes it. Only tricks wipe it, which explains why the wiki recipe starts with a side trick.
  - Letting a trick end normally sets up speed to 0, so you must cancel.
- **Numbers:**
  - Tricks need 0.05 s between them, 1 m of height, and a fresh L1 press.
  - The first side tilt must stay under about 87 of 128.
  - In my model the climb never stops if tricks are at most about 0.3 s apart: 8.4 m/s average at 0.2 s and 17.8 m/s at 0.1 s.
- **Evidence:** source code; the wiki confirms the recipe but gives no cause. [wiki](https://wiki.jakspeedruns.com/Jetboard), [board-states.gc](https://github.com/open-goal/jak-project/blob/master/goal_src/jak2/engine/target/board/board-states.gc), [target.gc](https://github.com/open-goal/jak-project/blob/master/goal_src/jak2/engine/target/target.gc)
- **Fit:** nothing missing.
  - F4: up speed as a curve of old up speed, only while rising.
  - F12: gravity ×0.6 during the trick, and up speed limited to 0 on "finished".
  - R0: 1 use, refilled on "action replaced".
- **Differs:** it is a refill-order bug. The nearest entry is the kick with cooldown reset (Sonic Heroes).

**3. Long Jump Attack (Zelda: Twilight Princess, 2006) – glitch**
- **Do:** lock on to something far away or higher up, then jump attack.
- **Cause:** forward speed = distance to target (at most 500 units) ÷ flight time to the target's height. If the target is above the top of your arc, the game counts only the rise time. The time halves, so the speed doubles.
- **Numbers:**
  - Normal targeted attack 36, maximum 72, running 23 (units per frame).
  - The formula gives 36.0 and 72.0 with up speed 27 and gravity 3.4. I inferred the gravity from those results, so that match is a consistency check, not proof.
- **Evidence:** source code and documented numbers. [technique](https://www.zeldaspeedruns.com/tp/tech/long-jump-attack), [speed table](https://www.zeldaspeedruns.com/tp/knowledge/movement-speeds), [d_a_alink_cut.inc](https://github.com/zeldaret/tp/blob/main/src/d/actor/d_a_alink_cut.inc)
- **Fit:** F4 "set" on an event, with a ceiling. **Missing:** a readable value "speed needed to land on the target", with its own height rule. R0's "aim over for gravity" only changes direction.
- **Differs:** the game's own aim helper gives the speed. I found nothing like it in the catalogue.

**4. Momentary Speed Conservation and proxies (Spyro: Year of the Dragon, 2000) – hypermovement glitch**
- **Do:** get shoved out of an object, for example a dying enemy, two bodies squeezing you, or a level boundary. Change action on that same moment.
- **Cause (documented by TAS authors, not checked in source):**
  - The shove is a one-frame position jump. Certain action changes read that jump back as your normal speed.
  - Listed changes: air to charge, air to hover, air to standing or walking, standing or walking to jump, and charge to skid turn.
  - Charging loses the speed faster but turns better.
- **Numbers:** the authors describe crossing a level in under a second. Normal speeds of 30 for charge, 24 for air charge and 55 for supercharge are search only.
- **Evidence:** documented. [7871S](https://tasvideos.org/7871S), [6561S](https://tasvideos.org/6561S), [4456S](https://tasvideos.org/4456S)
- **Fit:** F8 push-out that moves position only, then F4 "set velocity = distance really moved ÷ tick". **Missing:** events that name both the old and the new action, so only some changes count.
- **Differs:** hyper speed walking and cruise boost read speed back every tick. Here an action change is the trigger, so any shove can feed it.

**5. Boosted Uppercut (Jak and Daxter, 2001; also II and 3) – glitch**
- **Do:** stand on the very edge of a ledge, then press attack, jump and spin quickly.
- **Cause:** on an edge the game treats the floor as a special edge surface with one fifth of the friction.
- **Numbers:**

| | Value |
|---|---|
| Friction, stone / edge / ice | 37.5 / 7.5 / 5.8 m/s² |
| Run speed | 10 m/s |
| Roll-jump speed | 25.2 m/s |

- **Evidence:** source code and documented. [wiki](https://wiki.jakspeedruns.com/Boosted_Uppercut), [surface-h.gc](https://github.com/open-goal/jak-project/blob/master/goal_src/jak1/engine/collide/surface-h.gc)
- **Fit:** F10 foot coverage picks the friction row, and F1 has friction ×0.2. Nothing missing.
- **Differs:** this is a real-game example of your own "kerb running" idea, so that idea is not fully new.

**6. Hoverslide (Super Mario Sunshine, 2002) – mechanic**
- **Do:** spray water on the ground while hovering, then dive into your own puddle.
- **Cause:** wet ground uses its own slope and friction values. A dive adds 15 speed (at most 48), and the slide has its own cap of 100.
- **Numbers (units per frame):** walk 32, dive 48, rollout 55, hoverslide up to 100.5, gaining 1–2 per frame. Jumping keeps 80 %.
- **Evidence:** source code and documented. [speeds](https://wiki.sunmar.io/techniques/speedoptimization), [hoverslides](https://wiki.sunmar.io/techniques/hoverslides/), [MarioMove.cpp](https://github.com/doldecomp/sms/blob/main/src/Player/MarioMove.cpp)
- **Fit:** W2 lays a W1 floor patch, then F4 and F1. Nothing missing.
- **Differs:** you make your own slippery floor as you go.

**7. Hyper Hover (Super Mario Sunshine) – hypermovement glitch**
- **Do:** pick up the hover nozzle while already spraying.
- **Cause (documented):** hovering starts before its push direction is set. The game uses leftover memory as the direction. A proper direction has length 1; this one can be huge, and it multiplies the push.
- **Numbers:** no speeds found. I did not find the exact code line.
- **Evidence:** documented. [article](https://shoutplenty.netlify.app/sms/articles/hyper-hover)
- **Fit:** F6 (memory read before it is written) and R0 direction. **Missing:** a direction whose length is allowed to differ from 1.
- **Differs:** Doom's straferun is the nearest, but there the length stays below 1.5.

**8. Lag travel (Donkey Kong 64, 1999) – glitch**
- **Do:** make lag on purpose, for example with four exploding oranges, then move at a wall.
- **Cause (documented):** distance per shown frame = 1/6 × Kong size × speed × (lag frames + 1). Enough lag steps you through the wall.
- **Numbers:** DK roll 192.92, Diddy cartwheel 150, Tiny 149.46.
- **Evidence:** documented. [TASVideos post](https://tasvideos.org/Forum/Posts/508252)
- **Fit:** F13 long step with F11 end-point collision. **Missing:** objects that cost tick time, so the player can cause lag. Body size also multiplies distance.
- **Differs:** tunnelling is covered. Player-made lag is the new part.

**9. Moonkick (Donkey Kong 64) – glitch**
- **Do:** cancel DK's air attack early.
- **Cause (documented):** the attack's lower gravity stays on after it ends, and the kick also adds up speed.
- **Numbers:** air speed cap 140 after a moonkick, against 70 after a backflip.
- **Evidence:** documented, same post as 8.
- **Fit:** F12 gravity mute with a kept share of 1 on "action replaced". Nothing missing.
- **Differs:** the leftover is a gravity setting, not a speed.

**10. HESS and megaflip (Ocarina of Time, 1998; Majora's Mask, 2000) – glitch**
- **Do:** roll and get hit 1–2 frames before the roll ends, then hold the stick just off centre. Megaflip: backflip or sidehop on that frame.
- **Cause (partly traced):**
  - Shield recoil sets speed to −18. A normal backflip is 6 and a sidehop is 8.5.
  - While a swing is active the run limit is skipped, and speed moves only 0.05 or 0.1 per frame.
  - I did not find why the last roll frames let −18 survive.
- **Numbers:** HESS holds −18, against −10 for normal ESS. The megaflip start value of about 17.95 is search only.
- **Evidence:** [HESS](https://zeldaspeedruns.com/mm/tech/ess-and-hess), [megaflip](https://zeldaspeedruns.com/mm/tech/megaflip), [z_player.c](https://github.com/zeldaret/oot/blob/main/src/overlays/actors/ovl_player_actor/z_player.c)
- **Fit:** superslide rows plus a 1–2 tick window. Nothing missing.
- **Differs:** a close cousin of superslide. Megaflip adds passing −18 into a jump.

## B. Documented, cause partial or unknown

**11. Infinite Speed (Metroid Prime, 2002) – hypermovement glitch**
- **Do:** wedge the ball beside a crate or wall, find the stick angle where it flickers between two spots, and hold for about a minute.
- **Cause (documented):** the ball stands still while its stored speed keeps growing. No values given.
- **Evidence:** [metroid2002](https://metroid2002.com/techniques_infinite_speed.php)
- **Fit:** F1 with no limit, and F11 blocked step 0 with speed given back. Nothing missing.
- **Differs:** hyper speed walking on a rolling ball; close to a repeat.

**12. Leftover time buff (Prince of Persia: Warrior Within, 2004) – hypermovement glitch, search only**
- **Do:** end a rewind exactly as slow motion runs out.
- **Cause (player guide, page blocked):** the world's clock resets, but the prince's own ×3 speed-up stays. About ×10 with another power.
- **Evidence:** player reports. [TASVideos](https://tasvideos.org/7874S), opened, only covers the separate "zipping" memory glitch.
- **Fit:** two F13 clock buffs with F6 kept shares, one undone and one kept. Nothing missing.
- **Differs:** the lost-leg speed bug, but on time instead of run speed.

**13. Zoom Walk (Jak and Daxter) – glitch**
- **Do:** tap first-person view in mid-air again and again.
- **Cause (documented):** entering the view refreshes "standing", so you walk on air while slowly sinking. The tap window is 14–15 frames.
- **Evidence:** [wiki](https://wiki.jakspeedruns.com/Zoom_Walk)
- **Fit:** F12 "standing counts as always", with a timer. Nothing missing.
- **Differs:** a camera action writes "standing", not an object.

**14. Ultra Jump (Pseudoregalia, 2023) – mechanic**
- **Do:** reverse direction as you land, then jump at once.
- **Cause (documented):** skid-jump height is read from your speed. Waiting loses speed.
- **Numbers:** about 790–830 speed gives the full height.
- **Evidence:** [Ultra Jump](https://pseudo-speed.run/index.php/Ultra_Jump), [Skid Jumps](https://pseudo-speed.run/index.php/Skids_and_Skid_Jumps)
- **Fit:** F5 turn and F4 up kick as a curve of speed. Nothing missing.
- **Differs:** it needs a reversal, and you can leave in any direction.

**15. Giant Raz air speed (Psychonauts, 2005) – glitch**
- **Do:** touch deep water as giant Raz, then land.
- **Cause unknown.** Air speed stays raised until a load, which looks like a leftover state.
- **Evidence:** [SDA](https://kb.speeddemosarchive.com/Psychonauts). The same page has a flying glitch that only works above 30 fps.
- **Fit:** F6 buff wiped only by a load. Nothing missing.
- **Differs:** an ordinary leftover buff with an odd trigger.

**16. Iron Boots backhop (Twilight Princess) – glitch**
- **Do:** backhop instead of walking while wearing Iron Boots.
- **Cause (documented numbers):** the boots slow walking but not hops: 25 against about 2.5 units per frame.
- **Evidence:** speed table linked in 3.
- **Fit:** F12, with the weight penalty muted during hops. Nothing missing.
- **Differs:** the hop ignores a penalty instead of adding speed.

**17. Vehicle Fling (Jak II and 3) – glitch**
- **Do:** drive fast, switch from the low to the high hover zone, and jump out.
- **Cause (documented, no numbers):** the zone switch lifts the car, and you inherit that motion.
- **Evidence:** [wiki](https://wiki.jakspeedruns.com/Vehicle_Fling)
- **Fit:** F8 with its rest height moved suddenly, then F9. Nothing missing.
- **Differs:** the player moves the spring's target.

**18. Homing Dash, Hedgehog Space Program and Slingshot (Sonic Frontiers, 2022) – glitches**
- **Do:**
  - Homing Dash: homing attack, then boost away.
  - Space Program: target, dodge, stomp, then boost exactly 7 frames later.
  - Slingshot: both together, boosting 7–14 frames after the stomp.
- **Cause unknown.** No speeds given.
- **Evidence:** [Homing Dash](https://sites.google.com/view/starfallshrine/movement/magdash), [Space Program](https://sites.google.com/view/starfallshrine/movement/hsp), [Slingshot](https://sites.google.com/view/starfallshrine/movement/slingshot)
- **Fit:** R0 windows, F12 and F4; the kick sizes would be guesses.
- **Differs:** a stomp turned into height by timing.

**19. Dive Boost (A Hat in Time, 2017) – mechanic**
- **Do:** cancel a dive right after landing, and repeat.
- **Cause:** the cancel gives a forward kick, and chains beat the Sprint Hat. No numbers.
- **Evidence:** [wiki](https://ahatintime.wiki.gg/wiki/Movement)
- **Fit:** F4 kick in a short window after landing. Nothing missing.
- **Differs:** close to existing cancel tricks.

**20. Fast Air Turfsurf (Donkey Kong Bananza, 2025) – hypermovement glitch**
- **Do:** grab a chunk, jump, turf surf, then cancel and restart the surf quickly. The exact order is search only.
- **Cause unknown.** Chaining it lets skilled players fly.
- **Evidence:** [Gameranx](https://gameranx.com/updates/id/547811/article/donkey-kong-bananza-speedrunners-have-learned-to-fly/), no numbers.
- **Fit:** probably F12 cancel plus an F4 kick, but that is a guess.
- **Differs:** possibly the same family as find 2.

## Leads, search only
- **Elden Ring zip (2022):** walk on one exact frame of the block animation; removed in patch 1.03. Cause unknown.
- **Devil May Cry 4 guard flying:** jump-cancel a dive kick, then guard; stored inertia flings you.
- **Warframe coptering:** air slide attack; sources disagree on whether attack speed changes the distance.
- **No Man's Sky:** melee, then jetpack, keeps the lunge speed.
- **Sonic Unleashed and Generations:** a stick-tilt speed glitch.
- **Ratchet &amp; Clank: Rift Apart swingboost:** [Kotaku](https://kotaku.com/the-game-developers-who-enable-speedrunners-to-break-th-1848179059) (opened) confirms it exists and was made harder, but gives no cause.

## Five best, in order
1. **Speed Zoomer:** a new kind of cause that needs a new readable value.
2. **Jetboard hover glitch:** fully explained and fits today's forms.
3. **Spyro speed conservation:** turns any shove into speed.
4. **Long Jump Attack:** the numbers match, and it needs a new readable value.
5. **Hyper Hover:** the "direction with the wrong length" idea works on any push.

## Gaps in the forms
1. Net push so far this tick, as a readable value (find 1).
2. Speed needed to land on a target (find 3).
3. Direction length other than 1 (find 7).
4. Events that name both the old and the new action (find 4).
5. Objects that cost tick time (find 8).

## Ones I doubt
- **12:** the page was blocked.
- **18 and 20:** no cause found.
- **11 and 19:** nearly repeats of what you have.
- **1 and 2:** the runaway speeds and climb rates come from my model, not the game.
- **2:** I read only the Jak II code, not Jak 3's.

## Could not open
- **Refused (403):** speedrun.com guides, StrategyWiki, Rayman wiki.
- **Payment page (402):** Metroid and Marble Blast Fandom wikis.
- **Bot check:** the Sonic wiki mirror.
- **Missing or broken:** Metroid Prime decompilation (404 and 502), Elden Ring zips page (404).
- **No usable text:** a Sunshine TAS page, plus the Automaton and PC Gamer articles (cut off).

**Not covered:**
- **Searched, nothing usable:** Banjo-Kazooie, Spider-Man, Tomb Raider. Mario Odyssey's source gave constants but no glitch cause.
- **Nothing to report:** Mario Galaxy, Bayonetta, NieR, Shadow of the Colossus, Assassin's Creed, Just Cause, Infamous, Sunset Overdrive, Prototype, Tony Hawk, Jet Set Radio, Genshin Impact and Sonic Adventure 2.
- **Possible next source:** a public Sonic Adventure 2 decompilation (`reshaped/sonic-adventure-2`). I read only its readme, so check its origin first.
