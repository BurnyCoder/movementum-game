# State-of-the-art review: existing software and games

What already exists that does part of what this project plans, what we can learn from it, and what is missing.

Scholarly work is in [literature-review.md](literature-review.md). Methods are in [standardized-methods-review.md](standardized-methods-review.md). The per-game movement rules and their sources are in [`research/`](../research/) and are not repeated.

**How this was checked.** Repository licences and last-change dates were read from the GitHub interface on 2026-12-24. Labels: **[read]** means the page or at least the start of the README was opened; **[snippet]** means only a search summary was seen. We did not install or play any of these programs. Descriptions are what their authors say, not our measurements.

**Terms.** *Bhop* (bunny hopping) means jumping again at the moment of landing, so that ground friction has no time to act. *Surf* means sliding along ramps too steep to stand on. A *TAS* (tool-assisted speedrun) is a run built frame by frame with tools. A *character controller* is the code that turns input into motion of the player's body.

## Summary

1. **Every single part of our plan exists somewhere.** Live movement sliders, several rulesets in one game, movement built from combinable pieces, bit-exact replays, exploit search, and surf in the browser have all been done.
2. **We did not find the combination:** glitches from many games and genres written as values of one small shared rule set, which can be stacked, morphed and played, together with a test of whether that rule set is general.
3. **The closest system we found is the shooter Xonotic.** It writes the walking rules of Quake, Quake II, Quake III, a Quake III mod and Warsow as settings of one movement code. It covers one family of shooters, and whole rulesets and not single tricks. The first version of this review missed it; the [audit of our sources](reviews/2026-12-25-audit-of-sources.md) found it. **Other near relatives** are Momentum Mod (many rulesets, one game), the GMTK Platformer Toolkit (live sliders, one 2D character), Unreal's Mover plugin (movement from combinable pieces, no glitches) and WebStrafe (surf in the browser, one ruleset).
4. **Some tools can check our rows.** Re-implementations of Trackmania, Mario Kart Wii and Rocket League physics are published under the MIT licence. The first claims to be bit-exact, the second is tested against recorded ghosts, and the third says openly that it is only a close approximation.

## Comparison table

"Idea reused" means an idea or a test target. No code is copied. Where a licence is unclear or restrictive, we only link.

| Software | Covers | Licence, last change | Idea reused | Missing for our purpose |
|---|---|---|---|---|
| **Games with several movement rulesets** | | | | |
| [Xonotic](https://gitlab.com/xonotic/xonotic-data.pk3dir) (settings for [Quake](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physicsQ.cfg), [Quake III](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physicsQ3.cfg), [its mod CPMA](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physicsCPMA.cfg), [Warsow](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physicsWarsow.cfg)) **[read]** | Settings files that make one shared movement code walk like Quake, Quake II, Quake III, CPMA or Warsow. A server option lets each player choose a set | Licence and last change not checked; settings files read on 2026-12-25 | **The closest system to ours.** We found its settings files after our forms were written. Only the rule of its Bugrigs truck is a source of our rows | One family of shooters. Whole rulesets and not single tricks. The shared code has special branches, for example for the air control of CPMA. No test of generality |
| [Momentum Mod](https://momentum-mod.org/) ([repository](https://github.com/momentum-mod/game), [docs](https://github.com/momentum-mod/docs)) **[read]** | Surf, bhop, climb, rocket and sticky jump, accelerated hop, conc, defrag, parkour, trick surf, with timers, replays and training aids | Repository has a custom licence. Current game code is [closed](https://blog.momentum-mod.org/post/636153097782280192/you-got-a-license-for-that); docs MIT | Ruleset list, run styles, training aids | Rulesets are separate modes. Players do not combine them or edit the underlying rule. |
| [PROJECT_JUMP](https://store.steampowered.com/app/5043430/) **[read]** | First-person jump maps with frame-rate-dependent physics, a switch between physics rates in mid-run, a course editor and a TAS mode | Commercial; early access listed for 10 January 2027 | Shows that players enjoy the frame-rate effect as a choice | One family of rules; bhop, surf and climb are announced as separate modes. |
| [Fragsurf 2](https://github.com/Fragsurf/Fragsurf-2) **[read]** | Unity game with surf and bhop | Custom, 2021 | – | Source family only |
| **Browser games and ports** | | | | |
| [WebStrafe](https://github.com/yassinsolim/WebStrafe) **[read]** | Surf and bhop sandbox in TypeScript and three.js, fixed 128 Hz step, triangle collision | MIT, 2026-12-23 | Closest technical relative. Compare our feel and collision with it. | One ruleset, no general forms, no cross-genre rows |
| [playsrc](https://github.com/Hona/playsrc) **[read]** | Clean-room web port of the Source 1 engine; Team Fortress 2 first | MIT, 2026-09-01 | Possible reference for Source movement in the browser | Aims to reproduce the engine, not to generalise it |
| [IO](https://github.com/MaxBuggins/IO) **[read]**, [STRAFE-BOX](https://heliumsneakers.itch.io/mini-quake-demo) **[snippet]** | Small movement demos in the browser | None stated | – | One ruleset each |
| **Movement editors and trainers** | | | | |
| [GMTK Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) **[read]** | More than 30 variables of one 2D character, changed live, with explanations | Code under MIT, per the [developer's article](https://gmtk.itch.io/platformer-toolkit/devlog/395523/behind-the-code) **[read]** | **The best model for our slider card:** change a value, feel it, read why | One 2D character, intended movement only, no glitches, no stacking |
| [Movement Sandbox](https://kedadev.itch.io/movement-sandbox) and [FPS Movement Playground](https://matt-kevin-gator-lord.itch.io/fps-movement-playground-demo) **[snippet]** | Small sandboxes for trying movement | Not stated | – | Single ruleset |
| **Character controllers and engine frameworks** | | | | |
| [Unreal Mover](https://dev.epicgames.com/documentation/unreal-engine/mover-features-and-concepts-in-unreal-engine) **[read]** | One active movement mode plus layered moves, instant effects, modifiers, shared settings and a saved state | Unreal licence; marked experimental | **The closest architecture to ours.** Its layered moves, instant effects and modifiers resemble our Pull and Carried, Kick, and changed values. | Built for programmers. Only one mode at a time. No glitch rows. |
| [Godot `CharacterBody3D`](https://docs.godotengine.org/en/stable/classes/class_characterbody3d.html) **[read]** | Move-and-slide with settings for floor angle, snap length, platform leave behaviour, slide count and margin | MIT | Names and defaults for our Ground check and Hit response sliders | Collision helper only; acceleration is up to the user |
| [Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller) **[read]** ([code](https://github.com/dimforge/rapier)) | Move-and-slide with step-up, slope limits and snap to ground | Apache-2.0, 2026-11-01 | Same | No gravity, velocity or rotation of its own |
| [Jolt Physics](https://github.com/jrouwe/JoltPhysics) **[read]** | Rigid bodies and two character classes, with a cross-platform deterministic build option | MIT, 2026-12-23 | Determinism test design | General physics engine. Its own contact solver would hide the behaviour we want to expose as sliders. |
| [Kinematic Character Controller for Unity](https://assetstore.unity.com/packages/tools/physics/kinematic-character-controller-99131) **[read]** | Widely used controller package | Unity Asset Store licence, free, 2022 | – | Unity only |
| [UnitySourceMovement](https://github.com/Olezen/UnitySourceMovement), [GoldGdt](https://github.com/ratmarrow/GoldGdt), [OpenKCC](https://github.com/nicholas-maltbie/OpenKCC), [BevyHop](https://github.com/NicoZweifel/BevyHop) **[read]** | Re-implementations of Source or GoldSrc movement or general controllers | MIT, MIT (archived), MIT, Apache-2.0 | Cross-check of the Source rows | One game family each |
| [Titanfall 2 movement for Momentum](https://github.com/5xp/parkour) **[read]** | Wall running, sliding and air control | Custom, 2026-04-02 | Test target only | One game |
| **Re-implementations and validators** | | | | |
| [ForeverValidator](https://github.com/Skycrafter-dev/ForeverValidator) **[read]** | Trackmania United and Nations Forever physics, stated to be bit-exact; replays runs, saves and rewinds states | MIT, 2026-12-20 | **Reference for our Trackmania rows.** Replay validation as proof of a run | One game. Exact but not explanatory |
| [Kinoko](https://github.com/vabold/Kinoko) **[read]** | Mario Kart Wii physics, tested by replaying recorded ghosts | MIT, 2026-12-24 | **Reference for kart rows**; testing against recorded runs | One game |
| [RocketSim](https://github.com/ZealanL/RocketSim) **[read]** | Rocket League game logic and physics without graphics. Its readme says it is not a perfectly accurate replica | MIT, 2026-12-11 | **Reference for Rocket League rows**, with a wider tolerance | One game |
| [hlstrafe](https://github.com/HLTAS/hlstrafe) **[read]** | Predicts Half-Life movement and computes optimal strafing for arbitrary settings | MIT, 2024-11-10 | **Independent check of our Pull form and of the auto-strafe bot** | One rule family |
| **TAS tools** | | | | |
| [BizHawk](https://github.com/TASEmulators/BizHawk) **[read]** | Emulator with input editor, memory search, scripts and rewind | Mixed, see repository | Rewind, input editing | Needs the original game |
| [libTAS](https://github.com/clementgallet/libTAS) **[read]** | Frame advance and save states for native Linux games | GPL-3.0 | – | Same |
| [BunnymodXT](https://github.com/YaLTeR/BunnymodXT) **[read]**, [TMInterface](https://donadigo.com/tminterface/) **[read]** | TAS tools for Half-Life engines and for Trackmania. The second includes a brute-force input search | Custom; not stated | – | Same |
| **Automated search** | | | | |
| [ForeverTAS](https://github.com/Skycrafter-dev/ForeverTAS) **[read]** | Input search on top of ForeverValidator, on processor or graphics card | MIT, 2026-12-20 | Search on an exact simulator | One game |
| [Linesight](https://github.com/Linesight-RL/linesight) **[read]** | Reinforcement learning for Trackmania | No licence, so read only | – | One game; learns to drive, does not explain glitches |
| [pyribs](https://github.com/icaros-usc/pyribs) **[read]** | Reference library for quality diversity, including MAP-Elites | MIT, 2026-11-23 | **Check our TypeScript MAP-Elites against it on a standard test function** | Python; not usable in the browser |

Papers on automated game testing, such as RAID and Go-Explore, are in the literature review, section 5.

## What each group teaches us

### Rulesets
Xonotic shows that the walking rules of several shooters fit into one movement code with different settings. So that part of our idea is not new; what we add is single tricks, other genres and a test.

Momentum Mod shows that players accept several movement laws in one game when each has its own timer and maps. Its documentation is public but incomplete: the pages for defrag and for the history of trick surf still contain placeholders. Exact values must come from the older public code or from the original games, as our plan already says.

### Sliders
The Platformer Toolkit is a working example of teaching with live sliders. One commenter asked for presets of other games, which it does not include. That is a single request, not evidence of demand, but it describes our tricks well.

### Architecture
Mover is the most important comparison for a reader who knows game engines. It already separates a lasting mode, a temporary added move, an instant change and a modified setting. **Any claim that composing movement from data-like pieces is new would be wrong.** The difference is that Mover composes programmer-written pieces, while ours are fixed forms whose order, clock, limit and collision response are themselves open values.

### Physics engines
General engines are designed to *remove* the errors we want to *offer*. Writing our own small collision and contact step is therefore justified, but only for the player body. The plan should say so, because the usual advice is to reuse an engine.

### Determinism
Rapier's [determinism page](https://rapier.rs/docs/user_guides/javascript/determinism) says its WebAssembly build gives the same result on every platform. The readme of the npm package says that only the packages with `-deterministic` in their name guarantee this. The two statements disagree, so a project that relies on it should install the deterministic package and test it.

### Validators
These re-implementations offer something the plan lacks: **a ground truth not written by us.** Comparing our rows with them on the same inputs is stronger evidence than comparing with a second version written by another AI agent from the same source.

### Code we do not use
Some browser ports and mods build on engine code of unclear origin. We neither use nor link them. Decompilation projects are read as documentation only, as in `research/`.

## What is new here and what is not

| Element | Status | Closest precedent |
|---|---|---|
| Changing movement values live and feeling the result | **Not new** | Platformer Toolkit |
| Describing movement of several games as parameters of one model | **Not new for 2D jumps, nor for the walking rules of one family of shooters** | [Fasterholdt and others](https://doi.org/10.26503/dl.v2016i1.771); [Summerville and others](https://doi.org/10.1145/3102071.3102104) (48 games, by experiment); Xonotic |
| Composing movement from general pieces | **Not new** | Unreal Mover; [operational logics](https://doi.org/10.26503/dl.v2009i1.490) |
| Several real rulesets in one game | **Not new** | Momentum Mod, Xonotic |
| Surf and bhop in the browser | **Not new** | WebStrafe |
| Classifying glitches by cause | **Not new** | [Mario glitch study](https://arxiv.org/abs/2404.14870); [Lewis and others](https://doi.org/10.1145/1822348.1822363) |
| Searching for exploits automatically | **Not new** | [RAID](https://arxiv.org/abs/2607.07498), [Go-Explore for 3D games](https://arxiv.org/abs/2209.00570) |
| Replays checked by re-simulation | **Not new** | ForeverValidator, Kinoko |
| Glitches from shooters, platformers, racing and 2D games as values of **one** small executable rule set, with no code per game | **Not found** | – |
| Stacking and morphing such glitches across bodies and genres | **Not found** | – |
| A held-out test of whether that rule set is general, with a failure threshold fixed in advance | **Not found** | – |
| Removing the claimed cause and two rivals, for each trick, in one common simulator | **Not found** | Delta debugging does this for software faults (methods review, section 4) |
| Quality-diversity search over *movement rules* to find new glitches | **Not found for glitches; close for design** | [Balla and others](https://martinballa.github.io/files/AI-Games-20_paper_5.pdf) search the parameters of a cave-swinging game with MAP-Elites, to help its designers. Otherwise quality diversity is used on agents and levels |

"Not found" means that our searches did not turn it up. It does not prove that we are first. The paper should use that wording.

## Recommendations

1. Add differential tests, which feed the same inputs to two programs and compare the results, against `hlstrafe`, `RocketSim`, `Kinoko` and `ForeverValidator` for the rows they cover.
2. Name Xonotic, Mover, the Platformer Toolkit, Momentum Mod and WebStrafe in the README and the paper as the nearest prior work.
3. Test our MAP-Elites code against `pyribs` on a standard function before using it for results.
4. State plainly why no physics engine is used for the player body.
5. Look at WebStrafe and PROJECT_JUMP again before the paper is finished. Both are changing now.

## Limits of this review

- Nothing was installed or played, so claims about quality, feel or exactness are the authors' own.
- Small projects on itch.io, Roblox, GitHub and mod sites are numerous. Similar work may exist there that our searches missed.
- Commercial games rarely publish their movement code. A similar general system could exist inside a studio.
- Licences were read as reported by GitHub or by the project page. "Custom" and "mixed" licences need a full reading before any reuse.
- Some sites, such as bhop.surf, refused automated access and were left out of the table.

2026-12-24; Xonotic added on 2026-12-25
