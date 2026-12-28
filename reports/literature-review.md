# Literature review

Scholarly work behind a game in which every movement technique or speed glitch is a row of slider values in about twelve general rule forms.

**What this file covers.** Papers, theses and a few technical articles by engine authors. Existing software and games are in [state-of-the-art-review.md](state-of-the-art-review.md). Methods for testing and statistics are in [standardized-methods-review.md](standardized-methods-review.md). Our own game-by-game findings, with their sources and verdicts, are in [`research/`](../research/) and are not repeated here.

**How each source was read.** Every entry carries one label:

| Label | Meaning |
|---|---|
| **[read]** | The full text or the page was opened, and the passages used here were read. It does not mean every page was read. |
| **[abstract]** | Only the abstract or summary was seen. |
| **[record]** | Only the bibliographic record (title, authors, year, venue) was checked. Nothing is claimed about its content beyond what the title says. |
| **[snippet]** | Only a search-result summary was seen. Treat as a lead. |

Statements marked **Inference** are ours. Everything else is what the cited source reports.

## Summary

1. **The rule behind strafe jumping is known and has been derived mathematically, but outside peer review.** The best derivation we found is a community reference. We found no peer-reviewed optimal-control paper on it.
2. **The closest scholarly precedents for "many games as parameter values" cover jumps in 2D platformers.** One describes three games in detail, the other fits one model of jumping to 48 games by experiment. We found none covering speed glitches across genres. The closest software is the shooter Xonotic, which is in the [review of software and games](state-of-the-art-review.md).
3. **Several causes in our catalogue also appear in simulations outside games.** Evolved creatures have exploited integration error and penetration push-out, which are our Clock and Spring forms.
4. **A published classification of 237 Mario glitches gives an independent vocabulary of causes** that we did not write, and a public list of glitches.
5. **Three physical claims in our idea list need conditions.** Bouncing between moving walls does not always gain speed without limit. Pumping is not simply parametric resonance. Delay does not always destabilise.

## 1. The mathematics of strafing

**In plain words.** In Quake-like games the speed limit is compared with your speed *in the direction you press*, not with your total speed. If you press almost sideways to your motion, the game sees little speed in that direction and keeps adding more.

**Precisely.** Let `v` be the horizontal velocity and `a` the unit wish direction (the direction of the pressed keys). An air tick adds `μ·a`, where `μ = min(k·τ·M·A, L − v·a)` if that is positive. `L` is the limit, `M` the wish speed, `A` the acceleration setting, `τ` the tick length and `k` the surface-friction factor. The limit applies to the projection `v·a`, not to `‖v‖`.

| Source | What it contributes |
|---|---|
| [Half-Life Physics Reference, strafing chapter](https://www.jwchong.com/hl/strafing.html) **[read]** ([repository](https://github.com/Matherunner/hldoc), CC BY-NC-ND 4.0: link to it, do not copy it) | The per-tick best angle is `cos ζ = (L − kτMA)/‖v‖`. Without friction, `‖v_n‖ = √(‖v₀‖² + n·kτMA·(2L − kτMA))`. If the limit is the smaller quantity, the best angle is 90° and each tick gives `√(v² + L²)`. Choosing the best angle tick by tick is also best over the whole run. The author treats that as a special property of this problem, not a general rule. Not peer reviewed. |
| [Lederle-Ensign and Wardrip-Fruin, "What is Strafe Jumping?"](https://doi.org/10.26503/todigra.v2i2.35) **[read]** | A peer-reviewed reading of the Quake III code. It separates rocket jumping, which follows from rules that were authored, from strafe jumping, which was not authored, and describes how players argued for keeping it. |
| [Broussard, Malandro and Serreyn, "Optimizing the Video Game Multi-Jump"](https://profiles.shsu.edu/mem037/MultiJumpingMonthly.pdf) **[read]** | A necessary, often sufficient, condition for the best chain of air jumps. The authors believe it is the first study of this problem, and show that the computer player in one well-known fighting game does not jump optimally. |
| [QuakeWorld wiki on air physics](https://quakeworld.nu/wiki/QW_physics_air) **[snippet]** and a [visual guide to gain per angle](https://shalrathy.github.io/quake-movement-speed-training/quake-movement-speed-training.html) **[snippet]** | Community derivations and heat maps of speed gain against angle, useful as references for our training aids. |
| [Bachelor's thesis on Source air strafing in Unity](https://www.theseus.fi/handle/10024/507593) **[snippet]** | An academic re-implementation of the same rule. |

**A disagreement in the literature.** The introduction of the strafe-jumping paper attributes the gain to reduced ground friction, while its own code reading points to the projection in the acceleration function. Our plan's account agrees with the code reading. When we cite this paper we should cite the code section.

**Consequences for the project (Inference).**

- `v²` grows linearly with the number of ticks, so speed grows like the square root of time. This is a prediction our air-strafe row must reproduce.
- With `μ = kτMA`, the gain in `v²` per second is `kMA(2L − kτMA)`, which rises slightly as the tick gets shorter. With `μ = L` it is `L²/τ`, which is proportional to the tick rate. The tick rate therefore belongs in the preregistration and the sensitivity analysis.
- The strafing law is concave in strength. That alone makes two copies of the same block look worse than "multiplied" (see the methods review, section 5).

**Not found.** Three searches of scholarly databases returned no peer-reviewed optimal-control treatment of strafe jumping or bunny hopping. That shows only that our searches did not find one.

## 2. Complexity and formal analysis of movement games

**In plain words.** Computer scientists ask how hard it is, in the worst case, to decide whether a level can be finished. The answers show which *mechanics* make a game hard.

**Precisely.** A problem is NP-hard if every problem in NP reduces to it in polynomial time. PSPACE-hard is defined the same way for problems solvable in polynomial memory. "Weakly" NP-hard means that the hardness relies on numbers that are large when written out.

| Source | Result used here |
|---|---|
| [Demaine, Lockhart and Lynch, "The Computational Complexity of Portal and Other 3D Video Games"](https://arxiv.org/abs/1611.10319) ([FUN 2018](https://doi.org/10.4230/LIPIcs.FUN.2018.19)) **[read]** | Studies mechanics one at a time. Portals alone allow a pseudopolynomial algorithm. Adding long falls without a terminal velocity, which means unbounded momentum, together with Emancipation Grills (fields that portals cannot be shot through) makes the game weakly NP-hard. Cubes, buttons and doors make it PSPACE-complete. |
| ["The Legend of Zelda: The Complexity of Mechanics"](https://arxiv.org/abs/2203.17167) **[read]** | Classifies item and object mechanics separately into polynomial, NP-complete and PSPACE-complete. |
| ["TrackMania is NP-complete"](https://arxiv.org/abs/1411.5765) **[read]** | Reduction from 3-SAT for an untimed, unbounded track. |
| ["Mario Kart is Hard"](https://erikdemaine.org/papers/MarioKart_JCDCGG2015/paper.pdf) **[read]** | Time trial is NP-hard; racing against others is PSPACE-hard. |
| ["Trains, Games, and Complexity"](https://arxiv.org/abs/2005.03192) and [NP-hardness of a 2D, a 2.5D and a 3D puzzle game](https://arxiv.org/abs/2202.10529) **[abstract]** | Further examples of the same approach. |
| [Summerville, Osborn and Mateas, CHARDA](https://doi.org/10.24963/ijcai.2017/390) **[read]** | Learns a *hybrid automaton* from recorded motion of a game character: a set of modes, each with its own law of motion chosen from templates, plus conditions that trigger a switch. |

**Relevance (Inference).** The complexity papers justify studying one mechanic at a time and in combination. They are worst-case results about level design, so they say nothing about how fast a given stack goes. CHARDA is the closest formal relative of our representation: its templates resemble our forms and its guards resemble our conditions. It learns one character at a time, while we write rows by hand for many games. It is also a possible way to fit rows from recordings later.

## 3. Game feel, mechanics and shared rule vocabularies

| Source | What it contributes |
|---|---|
| [Fasterholdt, Pichlmair and Holmgård, "You Say Jump, I Say How High?"](https://doi.org/10.26503/dl.v2016i1.771) **[read]** | A parameter model of jumping, covering ground movement, air control, take-off, release and assists. The authors used it to compare Super Mario Bros. 3, Super Meat Boy and Limbo. **With the next entry the closest scholarly precedent we found for expressing several games as values of one shared model.** It covers intended 2D jumping, not glitches. |
| [Summerville, Osborn, Holmgård and Zhang, "Mechanics Automatically Recognized via Interactive Observation: Jumping"](https://arxiv.org/abs/1707.03865) ([FDG 2017](https://doi.org/10.1145/3102071.3102104)) **[read]** | A changed NES emulator runs experiments on the jump of a character and fits one model of jumping to what it sees, with little help by a person. The authors did this for 52 characters in 48 games. **It covers far more games than the entry above**, but only intended jumps in 2D and one machine. |
| [Pichlmair and Johansen, "Designing Game Feel: A Survey"](https://arxiv.org/abs/2011.09201) **[read]** | Reviews more than 200 sources and organises game feel into physicality, amplification and support. Our forms concern physicality; presentation and assists fall under the other two. |
| [Swink, *Game Feel*](https://doi.org/10.1201/9781482267334) **[record]** | The standard book on the topic, discussed in the survey above. |
| [Wardrip-Fruin and Mateas, "Defining Operational Logics"](https://doi.org/10.26503/dl.v2009i1.490) **[read]** | Argues that games rest on a small set of logics, such as collision, that are more general than any one mechanic. **The closest conceptual precedent for our general forms.** |
| [Isaksen and others, exploring the game space of minimal action games](https://doi.org/10.1109/tciaig.2017.2750181) **[abstract]** | Treats variants of a Flappy Bird-like game as points in a parameter space and searches that space. |
| [Cook and others, Mechanic Miner](https://doi.org/10.1007/978-3-642-37192-9_29) **[record]** | Automatic discovery of game mechanics. |
| [Towards a Video Game Description Language](https://doi.org/10.4230/dfu.vol6.12191.85) **[abstract]** | A language for specifying complete simple games as data. |
| [Gow and Corneli, conceptual blending of games](https://ojs.aaai.org/index.php/AIIDE/article/view/12824) **[snippet]** and [Sarkar and others, level blending across six platformers](https://doi.org/10.1609/aiide.v16i1.7442) **[abstract]** | Work on combining different games in one representation. The first blends game descriptions, the second blends levels. Neither covers movement physics or glitches. |

**Relevance (Inference).** The idea that a few general rules generate many mechanics is established. Our contribution can only be the specific claim that *speed glitches* from many genres fit one small executable rule set, plus the test of that claim.

## 4. Emergent play, glitches and speedrunning

**In plain words.** *Emergent* behaviour follows from the rules but was not designed. A *glitch* is behaviour the makers did not intend. A *speedrun* is an attempt to finish as fast as possible within agreed rules.

| Source | What it contributes |
|---|---|
| [Forward and others, "Super Mario in the Pernicious Kingdoms"](https://arxiv.org/abs/2404.14870) ([GAS 2024](https://doi.org/10.1145/3643658.3643917)) **[read]** | Classifies 237 glitches from four Mario games using existing software-weakness taxonomies (CWE and the Seven Pernicious Kingdoms). The largest group is Time and State with 107 (45%), then Errors 46, Input Validation 42, Code Quality 21, Environment 20 and API 1. The authors needed seven new weakness types, among them Bad Boundary Definition and Improper Correction of Illegal State. |
| [Bainbridge and Bainbridge 2007](https://doi.org/10.1177/0894439306289510) **[record]** | An earlier large collection. According to the paper above it covers 751 glitches in 155 games. |
| [Lewis, Whitehead and Wardrip-Fruin 2010](https://doi.org/10.1145/1822348.1822363) **[record]** | A taxonomy of video game bugs. |
| [Scully-Blaker, "A Practiced Practice"](https://gamestudies.org/1401/articles/scullyblaker) **[record; the page opens]** | Speedrunning studied as a practice of moving through game space. |
| [Hemmingsen, "Code is Law"](https://doi.org/10.1080/17511321.2020.1796773) **[record]** and [Meades, *Understanding Counterplay in Video Games*](https://doi.org/10.4324/9781315752655) **[record]** | Ethics and culture of speedrunning and of playing against the rules. |
| [Erdil and Sevilla, power-law trends in speedrunning](https://arxiv.org/abs/2304.10004) **[read]** | Models how world records improve over successive attempts. |
| [Groß, Zühlke and Naujoks, "Automating Speedrun Routing"](https://arxiv.org/abs/2106.01182) **[abstract and introduction]** | Frames route choice as optimisation on graphs. |
| [Cook and others, "We Call This Controller Skip"](https://ceur-ws.org/Vol-4090/paper1.pdf) **[read]** | Notes that AI work aimed at speedrunning is rare. Separates glitch hunting from ordinary testing, and tricks a person can do from tricks only a tool can do. |

**Three points for our design (Inference).**

- The Mario paper offers *cause names we did not choose*. Mapping our eight causes to them would show whether our grouping is only our own habit.
- Its source list, like ours, is a community wiki. The authors name incomplete and inaccurate lists as a threat to validity, and they inferred causes from behaviour, not from source code. Two authors coded different games, a third merged their lists, and all agreed by discussion. No glitch was coded twice, so there is no inter-rater statistic.
- Results from our search bot should say whether a person could do the trick, because a bot can press keys at a precision no player has.

## 5. Automated discovery of exploits

**In plain words.** A program tries many actions or designs and keeps the surprising ones. This has often revealed bugs nobody was looking for.

**Terms.** *Reinforcement learning* trains an agent by reward. *Novelty search* rewards being different instead of being good. *Quality diversity* keeps the best solution of every kind. *MAP-Elites* does this with a grid: each cell stands for one kind of behaviour and stores the best solution found for it. *Specification gaming* means satisfying the literal goal in an unintended way.

### 5.1 Exploits found by accident

- [Lehman and others, "The Surprising Creativity of Digital Evolution"](https://arxiv.org/abs/1803.03453) **[read]** collects first-hand reports. Swimming creatures twitched small body parts to gain energy from Euler integration error. Other creatures caused a large time step, sank into the ground unnoticed and were thrown out by the corrective force. An evolutionary search also found two bugs in an Atari game ([original paper](https://doi.org/10.24963/ijcai.2018/197) **[abstract]**).
- [Sims 1994](https://doi.org/10.1145/192161.192167) **[record]** is the original work behind the first of these.
- [Baker and others, hide-and-seek agents](https://arxiv.org/abs/1909.07528) **[read]** learned "box surfing". The movement rule let an agent push itself whether or not it stood on the ground, so an agent on top of a box could carry the box along.
- [DeepMind's article on specification gaming](https://deepmind.google/blog/specification-gaming-the-flip-side-of-ai-ingenuity/) **[snippet]** lists more cases.

**Inference.** These cases match three of our forms almost exactly: Clock (step size), Spring or push-out (penetration recovery) and Carried along (box surfing). They come from simulators unrelated to our catalogue, so they are weak but independent support for those forms.

### 5.2 Searching on purpose

| Source | What it contributes |
|---|---|
| [Go-Explore](https://arxiv.org/abs/1901.10995) **[read]** ([Nature version](https://doi.org/10.1038/s41586-020-03157-9) **[record]**) | Remember promising states, return to them, then explore from there. A resettable, deterministic simulator makes the return step cheap. Solutions are made robust to noise afterwards. |
| [Go-Explore for 3D reachability testing](https://arxiv.org/abs/2209.00570) **[read]** | Covers a 1.5 km × 1.5 km map in 10 hours on one machine. In this setting random exploration did better than a learned curiosity reward. |
| [Gordillo and others, curiosity-driven playtesting](https://arxiv.org/abs/2103.13798) **[read]** | Agents rewarded for reaching new places find problems such as missing collision. Known bugs had been planted in the map, so recall could be judged. |
| [RAID, on a development version of a commercial hockey game](https://arxiv.org/abs/2607.07498) **[read]** | Trains agents one after another and withholds reward for strategies already found. It reports several distinct exploits, comparable to those of human testers. |
| [Mouret and Clune, MAP-Elites](https://arxiv.org/abs/1504.04909) **[read]** and [Pugh, Soros and Stanley](https://doi.org/10.3389/frobt.2016.00040) **[read]** | The algorithm, and the usual measure of success (QD-score: the sum of the best scores over all filled cells). |
| [Lehman and Stanley, novelty search](https://doi.org/10.1162/evco_a_00025) **[abstract]**; [Cully and Demiris, a unifying framework](https://doi.org/10.1109/tevc.2017.2704781) **[abstract]** | Background for the above. |
| [Wuji](https://doi.org/10.1109/ase.2019.00077) **[abstract]**; [Reveal-More](https://doi.org/10.1109/cig.2019.8848091) **[abstract]**; [deep RL for game testing](https://arxiv.org/abs/2103.15819) **[abstract]**; [Bayesian-optimisation search](https://arxiv.org/abs/2508.13121) **[abstract]**; [BiFuzz](https://arxiv.org/abs/2508.02144) **[abstract]**; [survey of game testing](https://arxiv.org/abs/2103.06431) **[abstract]** | Automated testing of games. Reveal-More starts from human play data and amplifies it. |
| [PhyFu, fuzzing physics engines](https://arxiv.org/abs/2307.10818) **[read]**; [PhysiXFails](https://arxiv.org/abs/2507.22099) **[read]** | Finding and classifying physics errors. The second sorts failures into 17 categories. |

**Consequences (Inference).** Our finder should save and restore states, start from human runs where we have them, and be compared with random search under the same budget, because random search can be a strong baseline. The closest is [Balla and others](https://martinballa.github.io/files/AI-Games-20_paper_5.pdf), who search the parameters of a small game about swinging through a cave with MAP-Elites and judge each version by a playing agent. We found no paper that applies quality diversity to discovering *speed glitches in a parameterised space of movement rules*.

## 6. Numerical causes of physics glitches

**In plain words.** A game computes motion in small jumps in time and with rounded numbers. Many glitches are errors of that process, not of the intended rules.

| Cause | Plain and precise meaning | Sources |
|---|---|---|
| **Explicit integration error** | The game assumes speed is constant during a tick. Explicit Euler adds energy to an oscillator at every step; symplectic methods keep the energy error bounded for suitable step sizes. | [Hairer, Lubich and Wanner](https://doi.org/10.1017/s0962492902000144) **[abstract]**; the creatures in section 5.1 |
| **Penalty contacts and push-out** | Overlapping bodies are separated by a spring or a correcting velocity. That correction can add energy. | [Solver2D comparison by the author of Box2D](https://box2d.org/posts/2024/02/solver2d/) **[read]** |
| **Position-based dynamics** | Positions are corrected directly and velocity is computed from the change of position. A position correction therefore becomes speed. | [Müller and others](https://doi.org/10.1016/j.jvcir.2007.01.005) **[abstract]**; [Macklin and others, "Small Steps"](https://doi.org/10.1145/3309486.3340247) **[read]** ([PDF](https://mmacklin.com/smallsteps.pdf)) |
| **Tunnelling** | A fast body is on one side of a thin wall at one tick and on the other side at the next, so no overlap is ever seen. Continuous (swept) collision detection tests the whole path. | [Ericson, *Real-Time Collision Detection*](https://doi.org/10.1201/b14581) **[record]**; [Wang, error bounds for continuous collision detection](https://doi.org/10.1145/2601097.2601114) **[abstract]** |
| **Rounding** | Numbers have limited precision, so far from the origin small movements vanish. | [Goldberg](https://doi.org/10.1145/103162.103163) **[abstract]**; [Monniaux](https://doi.org/10.1145/1353445.1353446) **[abstract]** |
| **Frame-rate dependence** | The result depends on the tick length because a rule is applied per tick and not per second. | [Fiedler, "Fix Your Timestep!"](https://gafferongames.com/post/fix_your_timestep/) **[read]** |
| **Differences between simulators** | Engines trade accuracy, stability and speed differently. | [Erez, Tassa and Todorov](https://doi.org/10.1109/icra.2015.7139807) **[abstract]** |

**A source to correct in the plan.** The plan lists "largest push-out speed: 3 m/s (Box2D)" and cites the Solver2D article. The article does not state that limit. The value is in the engine's source: the default world definition sets `contactSpeed` to 3 length units per second in [`src/types.c`](https://github.com/erincatto/box2d/blob/main/src/types.c), and [`types.h`](https://github.com/erincatto/box2d/blob/main/include/box2d/types.h) describes it as a cap on overlap resolution speed **[read]**. Cite those files.

## 7. Real physics behind our own ideas

| Idea in our list | Physical process | What the literature supports | Condition or limit |
|---|---|---|---|
| Wind-layer loops | **Dynamic soaring**: crossing the boundary between slow and fast air again and again. | [Richardson, high-speed dynamic soaring](https://www2.whoi.edu/staff/prichardson/wp-content/uploads/sites/75/2018/11/Richardson-2012-RCSD-High-speed-Dynamic-Soaring.pdf) **[read]**: each loop can add up to about twice the wind speed. The model predicts a top airspeed near 10 times the wind speed for a glide ratio of about 30. Also [Richardson 2011](https://doi.org/10.1016/j.pocean.2010.08.001) **[record]**, [Sachs](https://doi.org/10.1111/j.1474-919x.2004.00295.x) **[abstract]** and [Rayleigh 1883](https://doi.org/10.1038/027534a0) **[record]** | Drag sets the ceiling. Without drag there is none. |
| Half-pipe pump, radius pump, reel pump | **Pumping**: doing work against the centripetal force by shortening the radius at the right moment. | [Optimal skateboard pumping](https://doi.org/10.1103/physrevresearch.6.033132) **[read]**: an explicit best strategy, which a skilled skater followed more closely than an unskilled one. [Optimal control on a bicycle pump track](https://arxiv.org/abs/2311.07251) **[read]**. [A mathematical model of a pumping swing](https://doi.org/10.1080/07468342.1998.11973953) **[record]** | [Glendinning](https://doi.org/10.1088/1361-6404/ab6a63) **[read]** shows that growth needs a rhythm that adapts to the changing period. Pumping at a fixed frequency only makes the amplitude rise and fall. |
| Closing walls, wave tiles | **Fermi acceleration**: repeated collisions with moving walls. | [Fermi](https://doi.org/10.1103/physrev.75.1169) **[record]**; [the Fermi–Ulam accelerator model](https://doi.org/10.1103/physrevlett.93.014101) **[abstract]**; [Batistić, time-dependent billiards](https://arxiv.org/abs/1404.1747) **[read]**; [bouncing ball with finite restitution](https://doi.org/10.1103/physreve.48.3988) **[record]** | In one dimension with smooth wall motion there is **no** unlimited growth. In two or more dimensions chaotic motion allows it. A player who chooses the timing removes that restriction (Inference). |
| Echo strafe, glue whip and other late reactions | **Self-oscillation**: a force that lags the motion can feed energy in. | [Jenkins, "Self-oscillation"](https://arxiv.org/abs/1109.6640) **[read]** describes this as negative damping, strongest when the lag is a quarter of a period. | Delay can also stabilise. [Udwadia, von Bremen and Phohomsiri](https://doi.org/10.1002/stc.82) **[introduction read]** study using delay on purpose in structural control. "Late braking is unstable" holds only for certain delays and gains. |
| Sail | **Sailing faster than the wind**: speed is limited by the ratio of side force to drag, not by the wind speed. | [Püschl, high-speed sailing](https://doi.org/10.1088/1361-6404/aab982) **[read]** shows an ice yacht at about four times the true wind speed. Also [Anderson](https://doi.org/10.1063/1.2883908) **[record]** and [Svozil](https://doi.org/10.1088/1361-6404/ae5cee) **[abstract]** | It fails directly downwind for a plain sail. |
| Flyby sling | **Gravity assist** | [Van Allen's tutorial](https://doi.org/10.1119/1.1539102) **[record]** | The planet must move. This agrees with our finding that a standing magnet gives nothing. |
| Folded rope | **Falling folded chain** | [Hamm and Géminard](https://doi.org/10.1119/1.3429983) **[record]** | |
| Ballast glide | **Buoyancy-driven gliding** | [Rudnick and others, underwater gliders](https://doi.org/10.4031/002533204787522703) **[record]** | |

**How far this supports us (Inference).** These papers show that the *process* exists in nature. They do not validate the numbers in our rows, and a game version without drag will exceed the real limits. Cards should say "inspired by", with the source, unless the row reproduces a published figure.

## 8. What is established, what is inferred and what is missing

| Statement | Status |
|---|---|
| The limit on projected speed explains air strafing, and the gain has a closed form. | Established by source code and a community derivation; the derivation is not peer reviewed. |
| Searching agents find and use physics bugs without being told to. | Established by many reports. |
| Integration step, push-out and state timing are common glitch causes. | Supported by the simulator literature and by the Mario study. How common they are across all games is unknown. |
| Speed glitches from many genres fit about twelve general forms. | **Our hypothesis.** No source tests it. |
| Tricks with different causes combine better than tricks sharing one. | **Our hypothesis.** We found no study of it in games. The closest theory is on drug combinations (methods review, section 5). |

## Limits of this review

- The search was done by one AI agent and was not a systematic review: there was no protocol, no second screener and no complete count of excluded papers.
- Searches were mostly in English. Theses, conference talks and Discord or forum knowledge are under-represented.
- Many publishers blocked automated access. Entries marked [abstract], [record] or [snippet] must be read in full before the paper leans on them.
- "We found none" describes our searches. It is not evidence that no such work exists.
- Links marked [record] were confirmed through Crossref or OpenAlex, not by reading the work. Every link was requested on the date below. All DOIs are registered, but many publisher pages, and the thesis archive, refused the automated request.

2026-12-24
