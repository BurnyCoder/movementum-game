# Movementum

**Play it:** <https://burnycoder.github.io/movementum-game/> (keyboard and mouse, desktop browser) · **Results:** [interactive page](https://burnycoder.github.io/movementum-game/results.html) · [paper](reports/paper.pdf) · [short summary](reports/summary.md)

![Six short runs: surfing, rocket jumping, a car, sticky bombs, launches out of walls, a kart](docs/images/film.webp)

Movementum is a game about moving fast. You can run, jump and surf (glide along ramps so steep that you never stand on them), but also bunny-hop (jump again the moment you land, so that you keep your speed), hop backwards at absurd speed, ride rocket blasts and be shot out of walls that squeeze you. There is a sandbox with a map editor, a speedrun mode with <!-- val project.courses -->17<!-- /val --> courses, and <!-- val project.puzzles -->24<!-- /val --> puzzles.

**The idea.** Players keep finding ways to move much faster than a game intends. Each such glitch is normally explained on its own, for one game. Here none of them is programmed one by one. Each is a handful of settings of twelve general rules, such as "pull toward a speed", "kick" or "push out of a solid". You can open any trick, drag its numbers, stack it with others and see what happens.

**An example.** Half-Life 2 slows you down if you jump too fast. But the slowing push works against where you *look*, not against where you *go*. Hop backwards, and it speeds you up. In Movementum this is one slider: the angle between the way you travel and the direction that the push works against. At 0° it is a speed limit, at 180° it is the glitch.

![One slider from speed cap to back hop](results/figures/turn.png)

**We also tested the idea** in four experiments. What we expected, and which result would count as a failure, was published [before the first run](reports/preregistration.md). The results (a *score* counts how many different fast runs a search found, and how fast they are):

| Question | Result | Verdict |
|---|---|---|
| Do the twelve rules fit glitches we had not thought of? | <!-- val generality.fits.k -->6<!-- /val --> of 30 glitches drawn at random; we needed 24 | **<!-- val generality.decision -->not supported<!-- /val -->** |
| Is the cause we name for a trick the real one, in our simulation? | the prediction held for <!-- val first.cause.passed.k -->33<!-- /val --> of <!-- val first.cause.passed.n -->87<!-- /val --> tricks (<!-- val first.cause.passed.percent -->38%<!-- /val -->); we needed 80% | **<!-- val first.cause.decision -->not supported<!-- /val -->** |
| Do tricks with different causes combine better? | no: measured against each trick alone, they were <!-- val first.pairs.scales.gains multiply.gap as a factor -->0.898<!-- /val --> times as fast as pairs with the same cause (range that fits the data: <!-- val first.pairs.scales.gains multiply.interval as factors -->0.45 to 1.92<!-- /val -->); we needed clearly more than 1 | **<!-- val first.pairs.decision -->not supported<!-- /val -->** |
| Does the glitch finder beat simpler searches? | median score <!-- val first.maps.methods.map-elites.qd.median -->466<!-- /val -->, against <!-- val first.maps.methods.random.qd.median -->320<!-- /val --> for random search and <!-- val first.maps.methods.hill climbing.qd.median -->287<!-- /val --> for hill climbing | **<!-- val first.maps.decision -->supported<!-- /val -->** |

The last three ran on a version that still had errors. We found them later in many tricks and in the simulation, and corrected them in the game. Repeating these experiments with the corrected version is planned, but postponed.

**What is new here.** Single tricks have been analysed before, such as [bunny hopping](https://www.jwchong.com/hl/strafing.html) and [strafe jumping](https://doi.org/10.26503/todigra.v2i2.35), and there are languages that describe [whole games](https://doi.org/10.4230/DFU.VOL6.12191.85). The closest system we found is the shooter [Xonotic](https://gitlab.com/xonotic/xonotic-data.pk3dir), which writes the walking rules of several other shooters as settings of one movement code. Other near relatives are [Momentum Mod](https://momentum-mod.org/) (many rulesets in one game), the [GMTK Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (live sliders for one 2D character), [Unreal's Mover](https://dev.epicgames.com/documentation/unreal-engine/mover-features-and-concepts-in-unreal-engine) (movement put together from general pieces) and [WebStrafe](https://github.com/yassinsolim/WebStrafe) (surfing and bunny hopping in the browser).

We found no earlier work that writes single movement glitches across genres as settings of the same rules, or that tests, by changing one setting at a time, why many of them gain speed. That does not prove that there is none. What we searched: [papers](reports/literature-review.md), [software and games](reports/state-of-the-art-review.md).

## The whole project in one picture

![Overview: one slider, twelve rules, four tests](reports/images/x.png)

A larger version is the [poster](reports/images/poster.png).

## With the trick, and with its named cause switched off

Every trick comes with a demonstration and a control. The control is the same run with the setting that we named as the cause at an ordinary value. In <!-- val project.control changes one setting -->649<!-- /val --> of <!-- val project.with a control -->715<!-- /val --> controls that is one setting; in the others several change at once, or the whole trick is off. Whether we named the right cause is a separate question: experiment 2 asks it.

![Speed of twelve tricks with and without their cause](results/figures/examples.png)

## Results in detail

**1. Do the twelve rules fit glitches that we had not thought of? Mostly not.** We drew 30 glitches at random from the glitch lists of two public sites, the [Super Mario Wiki](https://www.mariowiki.com/Category:Glitches) and [ZeldaSpeedRuns](https://www.zeldaspeedruns.com/), so nearly all are from Nintendo games. Two AI raters, who did not see each other's work, tried to write each one with the twelve rules. It counted only if the other rater accepted it. We asked for 24 and got <!-- val generality.fits.k -->6<!-- /val -->, <!-- val generality.only kicks.k -->3<!-- /val --> of them with the simplest rule alone. The claim "twelve rules fit almost every glitch" failed.

One reason is that the lists often do not say why a glitch happens. The raters left out <!-- val generality.why not.the source gives no mechanism -->13<!-- /val --> glitches because of that. A later checker found no cause in <!-- val generality.cards.source gives a mechanism.no.n -->15<!-- /val --> of the 30 sources and a clear one in only <!-- val generality.cards.source gives a mechanism.yes.n -->3<!-- /val -->. But a clear cause was not enough: none of those <!-- val generality.cards.source gives a mechanism.yes.n -->3<!-- /val --> fit either. The raters also turned down all <!-- val generality.decoys that fit.n -->10<!-- /val --> decoys, which are gains with a wrong cause. That is weak evidence that they were not too lenient, because they could read in our program that decoys exist.

In the table, *95% interval* is the range of true shares that fits the count. Thirty glitches are few, so it is wide.

![Which of the 30 glitches fit](results/figures/generality.png)

<!-- table generality -->

| What was tried | Glitches that fit |
| --- | --- |
| All twelve forms | 6 of 30 (20%, 95% interval 8 to 39%) |
| Only the form `kick` | 3 of 30 (10%, 95% interval 2 to 27%) |
| Decoys: a gain with the wrong cause | 0 of 10 (0%, 95% interval 0 to 31%) |
| Rater A: claimed, then accepted by the other rater | 13, then 6 |
| Rater B: claimed, then accepted by the other rater | 6, then 6 |

<!-- /table -->

<details><summary>All 30 glitches, one by one</summary>

<!-- table generality-tasks -->

| Glitch | Game | Rater A | Rater B | Result |
| --- | --- | --- | --- | --- |
| Wall climb | Mario & Luigi: Brothership | yes | yes | **fits** |
| Sunbeam Plains clip | Mario & Luigi: Paper Jam | no | no | the source gives no mechanism |
| Hazard respawn glitch | Paper Mario: The Thousand-Year Door | yes | no | the forms cannot say it |
| Stuck Bopping Toady | Super Mario Land 2 - 6 Golden Coins | no | no | no gain in movement |
| Maka Wuhu shortcut | Mario Kart 7 | yes | no | the size of the gain would be typed in |
| Dixie in Diddy's Dash | Donkey Kong Country 2: Diddy's Kong Quest | no | no | no gain in movement |
| like like launch | Link's Awakening (Switch) | no | no | the source gives no mechanism |
| Tutankoopa | Paper Mario | no | no | the source gives no mechanism |
| Disabled electric rail | Super Mario Galaxy 2 | yes | no | disputed: restates the rule, no deeper cause |
| Herringway visited early | Paper Mario | yes | yes | **fits** |
| World 3-2 Cheep Cheep out of bounds | Super Mario 3D Land | no | no | the source gives no mechanism |
| Yoshi in final battle glitch | Super Mario Galaxy 2 | yes | no | the size of the gain would be typed in |
| Indefinite InterNed music exploit | Super Paper Mario | no | no | the source gives no mechanism |
| Wall clip out of bounds | Luigi's Mansion: Dark Moon | no | no | the source gives no mechanism |
| Merlon switch skip | Super Paper Mario | yes | yes | **fits** |
| Glitz Pit clip | Paper Mario: The Thousand-Year Door | yes | yes | **fits** |
| ice rod clipping | A Link Between Worlds | yes | no | the forms cannot say it |
| Wrong sprite order | Mario & Luigi: Superstar Saga | no | no | the source gives no mechanism |
| Over the goal glitch | Super Mario Land 2 - 6 Golden Coins | yes | no | the size of the gain would be typed in |
| World Map out of bounds | Super Mario 3D World | no | no | the source gives no mechanism |
| Pass through spikes | Yoshi's New Island | yes | no | disputed: restates the rule, no deeper cause |
| Stuck under Clawgrip's rocks | Super Mario Bros. 2 | no | no | no gain in movement |
| pitwalking | Link's Awakening | no | no | the source gives no mechanism |
| floating link glitch | Four Swords Adventures | yes | yes | **fits** |
| Quawks stuck in wall | Donkey Kong Country 3: Dixie Kong's Double Trouble! | no | no | the source gives no mechanism |
| Grabbing air | New Super Mario Bros. 2 | no | no | the source gives no mechanism |
| Drifting away from stage | Super Smash Bros. | no | no | the source gives no mechanism |
| Flying Wario | Super Smash Bros. for Nintendo 3DS | yes | yes | **fits** |
| Extra World B levels glitch | Super Mario Bros.: The Lost Levels | no | no | no gain in movement |
| Peach's Castle skip | Mario & Luigi: Paper Jam | no | no | the source gives no mechanism |

<!-- /table -->

</details>

**2. Is the cause that we name the real one? Often it matters, but in most tricks not alone.** For each trick we named one cause and at least two rival explanations before the test. Then each was set to an ordinary value, one at a time, and a search program tried again to gain speed. The prediction held only if the gain went away when the cause was changed, and at least half of it stayed whenever a rival was changed instead.

![How much of a trick is left when one setting is fixed](results/figures/first-cause.png)

<!-- table first-cause-conditions -->

| What was fixed | Gain gone (under 10% left) |
| --- | --- |
| The predicted cause | 55 of 87 (63%, 95% interval 52 to 73%) |
| All rivals together | 8 of 66 (12%, 95% interval 5 to 22%) |
| A random slider of the block | 12 of 78 (15%, 95% interval 8 to 25%) |

<!-- /table -->

A *block* is one trick. Fixing the named cause removes the gain far more often than fixing a random slider. But often a part of the gain stays, or another setting is needed too, so the whole prediction held for only <!-- val first.cause.passed.text -->33 of 87 (38%, 95% interval 28 to 49%)<!-- /val -->. The backward hop from the top of this page is an example of a failure: in a close variant (*Accelerated back hop, all stances*) fixing the cause ended the gain for the known way of playing, but the search program found another way that was just as fast. The rival explanations were also no harder a test than random sliders, so even the passes say less than we had hoped. All tricks one by one, and other ways to count: [experiment 2](reports/experiments/2-cause/experiment.md).

**3. Do tricks with different causes combine better? We found no sign of it.** If two tricks break *different* rules of a game, their gains should add up better than if both break the *same* rule. That was the idea. We sorted the causes into eight kinds, drew four tricks of each and let a search program play all <!-- val first.pairs.together.all pairs.a quarter faster.n -->496<!-- /val --> pairs. A *score* of 0 means that two tricks together are as fast as you would expect from each alone. What to expect depends on how gains combine, so we did the test on three scales.

![Mean score by cause, and the gap on three scales](results/figures/first-pairs.png)

<!-- table first-pairs -->

| Score where 0 means: | gains multiply | gains add | gains add in speed squared |
| --- | --- | --- | --- |
| Mean, different causes | −0.68 | −0.178 | −0.0915 |
| Mean, same cause | −0.572 | −0.0531 | 0.0319 |
| Mean, trick with itself | −0.178 | 0.687 | 0.856 |
| Gap | −0.108 | −0.125 | −0.123 |
| 95% interval of the gap, over causes | −0.798 to 0.65 | −0.76 to 0.348 | −0.731 to 0.338 |
| p, shuffle test | 0.75 | 0.786 | 0.788 |
| p, cause-level test | 0.666 | 0.718 | 0.717 |

<!-- /table -->

*Trick with itself* is each trick at double strength; its means rest on two tricks that then reach the safety limit of the simulation ([details](reports/experiments/3-pairs/experiment.md#results-of-the-first-run)). *Gap* is the mean score of pairs with different causes minus that of pairs with the same cause. It had to be clearly above zero, with *p* below 0.05 in all six tests. (*p* is how often chance alone gives a gap at least that large.) It is slightly below zero on all three scales. The intervals are wide, so we can't say that the cause makes no difference either. The test could only have found a large one.

What we noticed afterwards: **a second trick seldom helps much.** <!-- val first.pairs.together.all pairs.a quarter faster.k -->62<!-- /val --> of <!-- val first.pairs.together.all pairs.a quarter faster.n -->496<!-- /val --> pairs were at least a quarter faster than the better trick alone, and <!-- val first.pairs.together.all pairs.a fifth slower.k -->95<!-- /val --> were at least a fifth slower. A few explode: <!-- val first.pairs.at the limit -->10<!-- /val --> pairs touched the speed limit of the simulation, 1,000,000 m/s, although none of the tricks does so alone. All pairs, checks and limits: [experiment 3](reports/experiments/3-pairs/experiment.md).

![Speed of both tricks divided by the speed of the better one alone](results/figures/first-pairs-together.png)

**4. Does the glitch finder beat simpler searches? Yes, if you want many kinds of finds.** All three searches got the same number of tries. The finder keeps the best find of every kind ([MAP-Elites](https://arxiv.org/abs/1504.04909)). *Random* starts anew at every try. *Hill climbing* keeps improving its fastest find. The *QD-score* adds up how fast the finds are over all kinds, and *filled cells* is the share of the kinds that were found at all; a kind is how long you are in the air and how much you turn. The numbers are medians of <!-- val first.maps.seeds -->20<!-- /val --> repeats; in brackets is the range of the middle half of them.

Random search is the fair comparison. Hill climbing does not look for many kinds, so it is no surprise that it scores lower. Its single fastest runs are about as fast as those of the finder. For this test three tricks were given each time, and only their sliders and the key presses changed; the finder in the game also swaps tricks, which was not tested.

![Score of the three searches](results/figures/first-maps.png)

<!-- table first-maps -->

| Method | QD-score | Filled cells | Best speed, m/s |
| --- | --- | --- | --- |
| map-elites | 466 (389 to 523) | 0.986 (0.953 to 0.995) | 45.7 (26.8 to 102) |
| random | 320 (291 to 385) | 0.847 (0.767 to 0.906) | 33.3 (23.2 to 65.8) |
| hill climbing | 287 (248 to 385) | 0.722 (0.644 to 0.821) | 48.6 (28.9 to 137) |

<!-- /table -->

**Do our rules match the games?** For tricks with published source code, a second AI agent wrote the rule again from the source without seeing ours. We drew 30 tricks at random; <!-- val validation first.compared -->29<!-- /val --> could be compared.

- **First try:** <!-- val validation first.same -->12<!-- /val --> agreed.
- **After corrections:** <!-- val validation frozen.same -->23<!-- /val --> agreed. That is weaker evidence than it sounds. In <!-- val validation first.separate version changed -->9<!-- /val --> of the <!-- val validation first.newly the same -->11<!-- /val --> new agreements the second version was changed, sometimes together with ours.
- **Line by line:** later, fresh agents compared all <!-- val source check.blocks -->367<!-- /val --> tricks that come from published source code with that code (<!-- val source check.verdicts.could not check -->4<!-- /val --> could not be checked). <!-- val source check.verdicts.mismatch -->224<!-- /val --> did not match in at least one point, and we corrected them or wrote down the difference. Even <!-- val validation frozen.agreed but differs from the source -->11<!-- /val --> of the <!-- val validation frozen.same -->23<!-- /val --> that agreed still differed from the source, <!-- val validation frozen.agreed but differs with a large effect -->3<!-- /val --> of them with a large effect. So two versions can share an error.
- **Today:** <!-- val validation.same -->20<!-- /val --> of the <!-- val validation.compared -->27<!-- /val --> that can still be compared agree.

This is why experiments 2 to 4 should be repeated.

![Our rules against a second version written from the source](results/figures/validation.png)

**What was run:** <!-- val runs.searches -->21,887<!-- /val --> searches and control runs in <!-- val runs.hours -->5.89<!-- /val --> hours on one desktop computer, on the processor alone, plus the work of the AI raters. The repetition of experiments 2 to 4 with the corrected tricks is postponed. [All runs](reports/runs.md) says how they differ, how long each took and what is still open.

What each number means, how it was measured and what we learned: [experiments](reports/experiments/experiments.md), [learnings](reports/experiments/learnings.md).

## The game

| | |
|---|---|
| ![A trick opened as a card with its sliders](docs/images/slider.png) **Any trick on sliders.** Marks show where other games sit. | ![Live graphs of speed and where it comes from](docs/images/dashboard.png) **Live graphs.** Which rule gave you how much speed. |
| ![A puzzle](docs/images/puzzle.png) **Puzzles.** Few slots: which tricks work together? | ![The map editor](docs/images/editor.png) **Map editor.** <!-- val project.pieces -->91<!-- /val --> kinds of pieces. A map can be shared as a link. |
| ![The glitch finder](docs/images/finder.png) **Glitch finder.** A bot looks for new glitches in your mix. | ![The menu](docs/images/menu.png) **Menu.** First run, courses, puzzles and famous glitches. |

- **First run:** a downhill course that adds one trick at a time, with a ghost to copy (a recorded run that moves beside you).
- **Speedrun:** split times at checkpoints, medals, ghosts, replay files. A record counts only after the simulation has played it again.
- **Practice rooms:** one per trick, with a demonstration to watch or to race. *Famous glitches* on the menu leads to tricks of <!-- val project.games on the menu -->43<!-- /val --> games.
- **Stack and morph:** combine tricks in any order and at any strength, or slide from one trick to another. Only one way of walking can be on at a time. Not every mix is useful.
- **Training aids** (in Settings) show where to look for the most speed, where you will land, how full a charge is, and how early or late you jumped. The first two come from a copy of the game that plays a moment ahead, so they fit every mix of tricks.
- **Two helpers** (in Settings) take over the hard part of the keys: one presses jump again and again while you hold it, the other turns your view to the best angle while you steer in the air. A run with a helper has no ranking.

**Controls.** WASD move, mouse looks, Space jumps, C crouches, Shift sprints, left mouse button fires. Some tricks need more keys: E dash, F use, right mouse button second action, Q swap or put away, L load a saved game, O the pause of the trick's own game. All of these can be changed in Settings, and *Original keys* takes the changes back. A gamepad works too. Keys of the interface: **Tab** your tricks, **B** catalogue, **G** graphs, **H** glitch finder, **N** build, **R** restart, **Z** (hold) rewind, **P** stop time, **[** and **]** slower and faster time, **1** save a place, **2** return to it, **J** and **K** turn the view without a mouse. **Esc** closes a panel, and Enter or a click plays on.

## How it works

**In everyday words.** Think of a synthesizer. A new sound is not a new machine; it is another position of the same knobs. Here the knobs are things like "how fast before the limit acts", "which way does it push" and "how much of a fall is given back on landing". Bunny hopping is one position, an explosion jump another.

**With a little more detail.** Every trick is a small piece of text. The program drops its name and turns its rules into functions. The simulation runs them 120 times per second (some tricks bring the rate of their game), in a fixed order, because the order is what makes many glitches work. It never learns the name of a trick or game, so it cannot treat one specially. An automatic check looks for such names in the code. Very short names and everyday words such as "dash" are exempt, and so are comments, because they cite sources.

```mermaid
flowchart LR
  A["Trick as data<br/>data/tricks/*.json"] -->|names removed| B["Compiler<br/>src/rows"]
  F["12 general forms<br/>src/forms"] --> B
  B --> C["Simulation, 120 ticks per second<br/>src/sim"]
  I["Your keys, or a bot"] --> C
  C --> D["Picture, sound, graphs<br/>src/render, src/ui"]
  C --> E["Tests: demonstration and control<br/>must give the expected values"]
  C --> X["Experiments<br/>experiments/, analysis/"] --> R["Tables, figures, paper<br/>results/, reports/"]
```

**For experts.** A rule is a discrete update of the body's state, with <!-- val project.shared settings -->21<!-- /val --> settings shared by all forms (trigger, conditions, order, strength, clock and more). The state holds velocity channels, contacts, memories and overlap with solids. Collision is a continuous sweep of an upright box against convex brushes with up to five contacts per step, after the scheme of [Quake III](https://github.com/id-Software/Quake-III-Arena), or discrete with push-out as in many platformers. The same inputs give the same run, bit by bit, in the three browser engines that we test, because functions such as the sine, whose last digits the language leaves open, have their own versions. Details: [architecture](docs/architecture.md), formulas in the [paper](reports/paper.pdf).

The twelve general rules are called *forms* in the code and the paper. A form with its values filled in is a *row*. A *block* is what you switch on in the game: a trick, a way of walking or an idea, made of one or more rows.

| Form | In plain words | Example |
|---|---|---|
| Pull toward a speed | speed limit, friction and engine in one | air strafing, back hop |
| Kick | a change at one moment | jump, dash |
| Turn | steer without paying speed | tap strafe |
| Memory | charge, timer or leftover | spin dash |
| Blast | explosion | rocket jump |
| Spring and push-out | pull to a point, or out of a solid | grapple, gate launch |
| Carried along | take on something else's motion | conveyor, lift boost |
| Ground check | when you count as standing | edge bug, slides on ramps |
| Hit response | what walls and floors do | overbounce |
| Action | what your body is doing | slide, dash |
| Clock and number grid | how often and how coarsely the game counts | frame-rate jumps |
| Move to a place | be somewhere else at once | portal, void clip |

### One trick, in and out

The heart of the back hop is one rule:

```json
{ "form": "pull", "when": "jump", "measure": "flat", "limit": "285 u/s", "baseAbove": "none", "push": "facing", "verticalChanges": 0 }
```

In words: *on every jump, if the horizontal speed is above 285 units per second, correct the whole difference at once, along the view, and leave the vertical speed alone.* (The stored rule also knows the limits for crouching and sprinting.) Run it from the command line:

```
npx tsx tools/try.ts essentials back-hop --trace
```

The program answers with the highest speed of the demonstration and of the control in metres per second, each with the range that was expected in square brackets (`null` means no lower end). The state over time follows (shortened here):

```
back-hop    ok  demo 60.725 [60,61.5]  |  ok  control 8.800 [null,8.9]
  0.015s  v 0.00 3.66 -10.48   press:jump land jump takeoff
  0.525s  v 0.00 3.66 -13.83   press:jump jump takeoff
  1.065s  v 0.00 3.44 -20.53
  1.575s  v 0.00 3.44 -33.93
  2.085s  v 0.00 3.66 -60.73   press:jump jump takeoff
```

`v` is the speed along three axes: the second is up, the third is the way you travel here. Each hop doubles the speed and takes off the limit of 7.125 m/s (285 units per second, with 40 units to the metre): 8.80, 10.48, 13.83, 20.53, 33.93, 60.73 m/s. In the control, the same rule pushes along the travel. The first hop then takes the speed down from 8.8 to the limit of 7.125 m/s, and there it stays. (The program prints 8.800, because this demonstration shows the highest speed.)

How to write your own: [docs/writing-rows.md](docs/writing-rows.md). All sliders: [docs/forms.md](docs/forms.md). All tricks with sources: [docs/catalogue.md](docs/catalogue.md).

## What is in it

| | |
|---|---|
| Blocks (a block is what you switch on: a trick, a way of walking or a new idea) | <!-- val project.blocks -->725<!-- /val --> |
| Games they come from | <!-- val project.games -->144<!-- /val --> |
| Written from published source code / from documents / as a model (cause unknown, or an idea of ours) | <!-- val project.source code -->366<!-- /val --> / <!-- val project.documented -->119<!-- /val --> / <!-- val project.model -->240<!-- /val --> |
| New ideas that are not from a game | <!-- val project.ideas -->59<!-- /val --> |
| Sliders in the twelve forms | <!-- val project.sliders -->156<!-- /val --> |

The badge on each card says how sure we are. **Source code** means that we read the rule in published code or a decompilation. **Documented** means guides or measurements. **Model** means that the cause or the numbers are our guess, or that the trick is our own idea.

## Run it yourself

You need [Node.js](https://nodejs.org/) 24 and Git.

```
git clone https://github.com/BurnyCoder/movementum-game.git
cd movementum-game
npm ci
npm run dev        # open the printed address
npm run check      # style, name check, tests and build
npx playwright install && npm run test:browser   # the same runs in three browser engines
```

**What happens when you play.** The page loads all tricks and levels as data. Your stack of tricks is compiled into one program. 120 times per second the simulation takes your keys, runs the rules, moves you and notes which rule changed your speed. The picture, the sound and the graphs only read this state. A run is stored as its inputs and settings, so it can be rewound, replayed and checked.

Every run that ships with the game must end in the same state, down to the last bit, in Chromium, Firefox and WebKit. Try your own browser on [this page](https://burnycoder.github.io/movementum-game/check.html).

**Repeat the research.** This also needs [uv](https://docs.astral.sh/uv/) for Python, LaTeX with latexmk for the paper, and for the posters the browsers from `npx playwright install` (above).

```
npm run analysis                     # all numbers, tables and figures from the stored results, also those in this file
npx tsx tools/illustrate.ts          # plays the runs behind the example figures anew (then npm run analysis again)
npm run paper && npm run posters
```

How to run the experiments again, step by step: [Repeat the experiments](docs/repeat-experiments.md).

## What is where

| Folder | Content |
|---|---|
| `src/` | the forms, the simulation, drawing and interface |
| `data/` | tricks, bodies, world pieces and levels; the only part of the program that names games and glitches (elsewhere only comments do, to cite sources) |
| `research/` | what is known about each trick, with sources, and for the most important claims the verdict of a separate check |
| `docs/` | [architecture](docs/architecture.md), [all forms and sliders](docs/forms.md), [all tricks](docs/catalogue.md), [how to write rows](docs/writing-rows.md), [changes to the forms](docs/forms-changelog.md), [how to repeat the experiments](docs/repeat-experiments.md) |
| `experiments/`, `analysis/`, `results/` | the programs of the experiments, their statistics and their raw results |
| `reports/` | [paper](reports/paper.pdf), [summary](reports/summary.md), [experiments](reports/experiments/experiments.md), [reviews](reports/reviews/), [preregistration](reports/preregistration.md), [literature](reports/literature-review.md), [state of the art](reports/state-of-the-art-review.md), [methods](reports/standardized-methods-review.md), [plan](reports/plan.md), [progress](reports/progress.md) |
| `tests/`, `tools/` | checks and helpers |

Built with [TypeScript](https://www.typescriptlang.org/), [three.js](https://threejs.org/), [Preact](https://preactjs.com/), [Vite](https://vite.dev/), [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/); statistics with [NumPy](https://numpy.org/), [SciPy](https://scipy.org/) and [Matplotlib](https://matplotlib.org/).

## Sources

The rules were written anew from published source code, decompilations, guides and measurements. <!-- val project.with sources -->651<!-- /val --> of the <!-- val project.blocks -->725<!-- /val --> blocks list their own; the rest carry the badge "model". The main ones are [Quake](https://github.com/id-Software/Quake), [Quake III Arena](https://github.com/id-Software/Quake-III-Arena), [Half-Life](https://github.com/ValveSoftware/halflife), the [Source SDK](https://github.com/ValveSoftware/source-sdk-2013), [Super Mario 64](https://github.com/n64decomp/sm64) and [Celeste](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs). Methods build on [MAP-Elites](https://arxiv.org/abs/1504.04909), [delta debugging](https://doi.org/10.1109/32.988498) and work on [interactions and their scales](https://doi.org/10.3758/bf03197461).

## Next steps

- [x] most researched tricks as playable rows. Not built: <!-- val project.catalogue entries not built -->12<!-- /val --> of the <!-- val project.catalogue entries -->361<!-- /val --> on our first list and <!-- val project.web finds not built -->50<!-- /val --> of the <!-- val project.web finds -->240<!-- /val --> from later web searches: for some no source explains the cause, others need something that the rules cannot express yet. [What is missing, and why](research/coverage.json) · [open doubts](research/doubts.md)
- [x] first run, courses, puzzles, map editor, glitch finder
- [x] four experiments and the paper
- [ ] repeat experiments 2 to 4 with the corrected tricks ([how](docs/repeat-experiments.md)). Postponed; the [plan](reports/preregistration.md) asks for it
- [ ] draw glitches whose cause has been published, from more than two sites, and repeat experiment 1 with them
- [ ] let people check what the AI raters of experiment 1 decided, and measure whether the game is fun
- [ ] close [known gaps](docs/forms-changelog.md) of the twelve rules: fixed coordinates, tricks that put solid blocks into the world, wheels that turn on their own
- [ ] build what the [plan](reports/plan.md) names and the game does not have: a tank, tricks as recorded sequences of ramps, a puzzle for the speed parcel
- [ ] let somebody who did not write it check how the game treats links and files that were made to do harm ([why this is open](reports/reviews/2026-12-28-final-audit.md))
- [ ] touch controls for phones

Game names only say where a trick comes from. This project is not affiliated with any of the games and contains none of their code, maps, music or art. MIT licence.
