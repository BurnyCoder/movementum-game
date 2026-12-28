# Preregistration

Version 4, written on 2026-12-25, before any of the experiments below was run. Version 1 is commit `8ce08b9`, version 2 is commit `cda263e`, version 3 is commit `fc61ba4`. All changes since version 1 are listed near the end with date, reason and what was known. This text fixes the questions, the measures, the tests, and what would prove us wrong. The background is in [literature-review.md](literature-review.md) and [standardized-methods-review.md](standardized-methods-review.md); "methods review" below means the second one.

**In plain words.** Movementum says that very different speed tricks from games are special cases of twelve general rules. We ask four questions. Can the rules describe tricks they were not made for? Is the reason we give for each trick the real reason inside our simulation? Do tricks with different reasons combine better than tricks with the same reason? Does a map-based search find more kinds of fast movement than plain guessing?

**Words used here.** A *block* is one trick: a few *rules*, each one of the twelve *forms* with slider values. *Neutral* is the slider value that does nothing. The *bot* is a program that searches for good key presses and mouse turns. A *run* is one attempt of 5 simulated seconds. The *frozen version* is the Git tag `forms-frozen`; it is set before experiments 1 to 4 start, and the forms and their sliders do not change after it. A *badge* says where a block's numbers come from: source code, documents, or a model. *SHA-256* turns any text into a number that nobody can predict; we use it to put lists in random order. A *beacon* is a public service that publishes a new random number every few seconds. A *Clopper–Pearson interval* is the range of true shares that fits an observed count. *Kappa* is agreement between two raters beyond chance. A *bootstrap interval* comes from drawing the data again and again, with repeats.

**The eight causes.** `one-way limit`: a limit that does not look at every direction of your speed. `missing limit`: nothing holds the speed in this direction or state. `skipped loss`: friction or a speed penalty is avoided. `misdirected correction`: a brake or repair pushes the wrong way or overshoots. `repeated bonus`: a gain can be collected again and again. `height into speed`: a fall is turned forward. `uncapped push`: a blast, push-out or moving thing pushes without a limit. `stale or coarse number`: an old, rounded or rarely checked value.

**Random order.** Every draw sorts a list by the SHA-256 value of the text "beacon value, a colon, id". The beacon value is the `randomness` field of the first [drand](https://drand.love/) round (chain "quicknet") that starts at least ten minutes after GitHub received the tag `forms-frozen`. So neither the authors nor the names of blocks can steer a draw.

## What we already know

These facts were known when this was written. They are not results of the experiments.

- An earlier version of the framework would have described 1 of 26 tricks without changes ([fit-test-of-earlier-version.json](../research/fit-test-of-earlier-version.json)).
- In the last web search, the searchers judged that 58 of 93 finds (62%) fit the forms without a change. General additions were then made for the other 35, so those 93 cannot be used as a test any more.
- 49 number checks on an early engine all gave the expected values. Most expected values came from the same research as the rules, so this shows that the forms can *express* the tricks and nothing more.
- 2,500 pairs of rows were run on that early engine, only to see whether numbers stay finite. We looked at crashes and limits, not at whether pairs combine well.
- **Every block ships with a demo and a control.** The control sets the predicted cause to its ordinary value and must remove the effect, otherwise the block is not accepted. So one part of experiment 2, "the predicted fix removes the gain with the scripted demo hands", is known in advance and is not evidence. The rival fixes, the runs with all rivals fixed, and the repeated search after each fix have not been run.
- One run of 5 seconds takes about 20 ms on one processor core. Budgets below follow from that. (Since then the simulation became faster; 15 workers manage about 1,200 runs per second.)
- **Trial runs on 2026-12-24 and 25** tested the programs. They used the word "pilot" instead of the public random number. They looked at three things:
  - *Experiment 2:* 185 blocks with the badge "model", which are not part of the experiment, with and without the block. No cause and no rival was changed. Of these, 96 had a gain that is large and steady enough for the rule below, and 76 fell out because the bot's result differs too much between seeds. So a similar share of the real blocks will probably fall out.
  - *Experiment 3:* 58 of my own idea blocks alone on the course (26 were fast enough). No pair was run. The course was changed afterwards.
  - *Experiment 4:* all three methods with 2 seeds and 2,000 runs instead of 20 and 20,000. This is a glimpse of hypothesis 4: the QD-scores were 203 and 197 for MAP-Elites, 194 and 183 for random search, 151 and 182 for hill climbing. Nothing was tuned afterwards.
- **A reviewer of the program** ([review](reviews/2026-12-25-experiment-code.md)) also looked at outcomes, but at no fix, no rival and no pair:
  - the scripted hands with and without the block, for all 251 blocks whose demo could be judged then. In 39 of the 223 counted blocks the gain was under the threshold, in 34 of them because the walking rules contain the trick already;
  - the bot with and without the block, for 20 blocks with the badge "model";
  - idea blocks alone on the course.
- **A technical test of the finished programs**, in a copy of the project with a made-up random number and tiny budgets (10 runs per search instead of 1,000 or 1,500 in experiments 2 and 3, 40 instead of 20,000 in experiment 4, 2 seeds). It covered every step of these three experiments, also rivals and pairs. We checked only that everything runs to its end and that the analysis accepts the files. The scores were not looked at, and with 10 runs per search they would say little.
- **The validation below has been run.** In the first comparison, 12 of 29 separate versions agreed with our rows within 1%. We then looked for the reason of every difference in the published sources and corrected rows, task sheets and separate versions. Now 23 of 29 agree. Six do not: a grenade in Quake III (4.5%, details of how it bounces), driving straight in Trackmania (4.4%, the weight of the car is not in the source), a side hop in Ocarina of Time (1.8%), the flip in Rocket League (1.4%, our car has no separate wheels), a sidestep in Mirror's Edge (1.2%), and the train boost in Half-Life: the published code gives no push there unless something holds you, so that row now has the badge "model". For the thirtieth block no separate version could be written. In the comparison with public packages 15 of 16 runs agree, at first it was 8 of 13. Both first comparisons are kept: [compare-first.json](../results/validation/compare-first.json), [public-first.json](../results/validation/public-first.json).

## Validation (no hypothesis)

Before the experiments we check the simulation against sources that do not depend on our rows.

1. **Second version.** For at least 20 blocks with the badge "source code", an agent that has not seen the rows writes a small test-only version of the original rule from the published source. Both get the same start and the same inputs. Tolerance: 1% of the final speed, or 1% of the largest height for tricks that gain height. An AI-written second version can share our mistakes, so this is weak evidence.
2. **Public re-implementations.** Where a public package simulates the original rule, we compare with it: elytra gliding against [prismarine-physics](https://github.com/PrismarineJS/prismarine-physics) and stacked lines against [lr-core](https://github.com/conundrumer/lr-core).
3. **Same result everywhere.** The same replays must give the same fingerprint in Node, Chromium, Firefox and WebKit.

All mismatches are reported, also those that we then fix. Agreement after a correction is weaker evidence than agreement at the first try, so both counts are given.

## Experiment 1: do the forms fit tricks they were not made for?

**Hypothesis 1.** At least 80% of glitches drawn from public lists can be written as rows of the frozen forms.

- **Sampling frame.** Three lists: the pages in the [Super Mario Wiki category "Glitches"](https://www.mariowiki.com/Category:Glitches), the glitch pages in the [ZeldaSpeedruns](https://www.zeldaspeedruns.com/) sitemap, and the technique pages of the [SourceRuns wiki](https://wiki.sourceruns.org/). Two unit types: one section heading in a list page, or one page about a single technique. Before the draw, a [script](../experiments/frame.ts) stored the headings, the URL folders used, and the removed games in [frame.json](../results/generality/frame.json): 1,457 entries from 60 games.
- **Removed games.** Every game named in `research/`, together with its remakes and re-releases. This removes 35 games, among them several Mario and Zelda games. A SourceRuns page also goes out if it carries the category of a removed game: the pages listed under "Gunman Chronicles" turned out to be the Half-Life techniques our rows already contain. After that nothing of the SourceRuns wiki is left, so the sample comes from two sites. At most two entries per game are drawn; a remake counts as the game it remakes.
- **What we have seen.** `research/` cites more than twenty pages of ZeldaSpeedruns and SourceRuns and one glitch list of the Super Mario Wiki, all about games that are removed here. Of the remaining entries we have seen page titles only.
- **Draw.** Going down the random order, both raters say, before writing any row, whether the text describes the player moving faster, farther, higher, or to a place that is normally closed. If they disagree, the entry counts as one. The first 30 are the sample. An entry about a gain whose text does not say how it is done stays in and counts as *not fitting*.
- **Raters.** Two AI raters of different model families, neither of which wrote forms or rows, work separately. Each has at most five attempts per entry, all stored. Each judges the rows of the *other* one. The project owner is invited to check ten entries; if that does not happen, the report says so.
- **Cards.** After the sample is fixed, a third agent, who knows neither forms nor rows, writes a card for each entry in its own words: what is gained, and how it happens, with all numbers, steps and conditions of the source and nothing added. The raters work from the cards. This keeps copied texts out of the repository and hides which tasks are decoys (see below). The cards are checked against the sources afterwards. The raters' full instructions are in [rater-guide.md](../experiments/rater-guide.md).
- **An entry fits** if all of this holds:
  1. no new code and no new slider;
  2. every event, condition and direction in the rows is named on the card or is part of ordinary walking and jumping;
  3. a number that sets the size of the gain comes from the source, or the gain follows from other rules. "On a key press, add 5 m/s" does not fit unless the source says that the game does this;
  4. the run shows the described gain: within 20% if the source gives a number, otherwise in the described direction and at least 10% over the same run without the rows. For "reaches a closed place", success is getting there;
  5. the gain is gone (less than 10% of it is left) when the described cause is removed.

  An entry counts as fitting if this holds for at least one rater: a stored attempt meets conditions 1, 4 and 5 as measured by the [same program](../experiments/generality.ts) for everyone, and the *other* rater judges that conditions 2 and 3 hold too. A judge who accepts something that made them give up or reject their own rows must say so; then the entry is disputed and counts as *not fitting*.
- **Baseline.** For the same 30 entries the raters may use only the form `kick`. If that fits nearly as many, the twelve forms explain little.
- **Decoys.** The next ten entries get the "how it happens" of another decoy. They are mixed into the 30 in random order, and the raters are told only that some cards may not make sense. How many decoys "fit" shows how easily raters accept rows.
- **Result.** The number of fitting entries out of 30 with a 95% Clopper–Pearson interval, the baseline and decoy counts, raw agreement and Cohen's kappa. **The hypothesis fails if fewer than 24 of 30 fit.**
- **What this can show.** With a true share of exactly 80%, the test passes only 61% of the time; with 62%, 3% of the time; with 90%, 97%. Twenty-four of 30 gives an interval from 61% to 92%, so a pass will be worded as "24 of 30 observed", never as "80% proven". Our own guess is that this test is more likely to fail than to pass.

## Experiment 2: is the predicted cause the real one?

**Hypothesis 2.** For at least 80% of the tested blocks, the predicted cause is needed for the gain and no rival explanation is. The predicted cause is the one named slider change of the block's control. The eight cause names are only labels of groups here; this experiment does not test whether a block carries the right label.

- **Blocks.** All blocks in the frozen version that have the badge "source code", a named `cause`, a control and two `rivals`, at least one of them strong (see below), and whose demo reads a speed, a height or a distance; other readings cannot be judged by the thresholds. The control must change named sliders; switching the block off does not count. Each block is measured in the room, for the time and with the reading of its own demo, as stored in the frozen version. The gain without fixes must be at least 1 m/s (or 0.5 m for height and distance), at least 10% over the same run without the block, and at least 20 times the standard deviation between seeds, with the block and also without it. The number that drop out is reported by reason, and the share of passing blocks is also given with the blocks that drop out only because of the spread between seeds. Every block that names a cause is listed, also those that cannot be tested, with the reason.
- **When the walking rules contain the trick.** Some blocks only repeat a rule of the game they come from: walking in Quake allows air strafing with or without the block "air strafe". If the gain is too small and the scripted hands reach the same value within 1% with and without the block, the reason is reported as "the walking rules already contain the trick", with a count per cause.
- **Direction.** Whether more or less counts as a gain is read from the demo: from its value with the predicted cause fixed to its value as it is. The bot searches in that direction in all conditions.
- **Rivals.** The author of each block wrote two other explanations, each as one changed setting, without running them. Three agents that wrote no rows then judged every rival, without running anything, and could add a third one. A fourth judged 24 blocks again after their rules had been corrected. All verdicts and additions are in [rival-review.json](../research/rival-review.json) in the frozen version. Of 498 rivals they called 129 *strong* (a serious other explanation, and the change really takes it away), 356 *weak*, and 13 *needed* (the trick cannot happen without it). They added 158. What follows from that:
  - A block without any strong or added rival is not counted. This is known to remove 28 of 249 blocks.
  - *Needed* rivals do not count: they say nothing about the cause. They are run as well, and the share of passing blocks is also reported with them.
  - *Weak* rivals stay. They can only make a block fail, never help it to pass.
- **Conditions per block:** without the block; full block; predicted cause fixed; each rival fixed; all rivals fixed except needed ones (left out where two rivals set the same slider, because only one of them could act); and one slider of the block, drawn at random among those that are neither cause nor rival, set to its neutral value. Blocks without such a slider have no random condition; their number is reported.
- **Hands.** Every condition is played by the scripted demo hands and by the bot, which searches again from scratch in that condition (1,000 runs, 5 seeds). The best result counts, so a gain is not declared gone only because old inputs no longer fit. For the standard deviation between seeds, the value of a seed is the better one of the scripted hands and the bot with that seed.
- **Measure.** Remaining gain = (fixed − without) ÷ (full − without).
- **A block passes** if less than 10% of the gain remains with the predicted cause fixed, and at least 50% remains with each rival fixed. If a rival leaves less than 10%, the block fails as "rival needed"; between 10% and 50% as "rival partly needed". **The hypothesis fails if more than 20% of the tested blocks fail.** With fewer than 20 blocks the result is inconclusive. The share of passing blocks is reported with a 95% Clopper–Pearson interval.
- **Reported apart, named in advance.**
  - Blocks with one strong rival, and with two or more.
  - Blocks whose fix takes the whole push away (an amount set to 0), and blocks whose fix changes *how* the push works, such as its direction, its limit or what it measures. The first kind (88 of 249) only shows that the push is needed, which is little news. The second kind (161) is the real test.
  - The share without blocks that reach the safety limit in any condition.
- **Weak rivals.** If the randomly drawn sliders leave the gain as often as the rivals do, the rivals were no real test, and the report says so.
- **Scope.** This is an intervention, so it supports a causal claim, but only about our simulation and not about the original games. It speaks about blocks that add something to walking. Tricks that are part of the walking rules of their game drop out, and they are not spread evenly over the causes: 17 of the 39 that the reviewer found were one-way limits.

## Experiment 3: do different causes combine better?

**Hypothesis 3.** Two tricks with different causes speed you up more, relative to what each does alone, than two tricks with the same cause.

- **Blocks.** Four blocks for each of the eight causes. This makes 48 same-cause and 448 different-cause pairs. All run on the default person with the block `base`, at 120 ticks per second; a tick rate stored in a block is ignored here.
- **Labels.** The cause of each block was written by its author. A second agent that is not told the hypothesis labels all eligible blocks again from their rules and texts. The fields `cause`, `why`, `rivals` and `control`, which would give the first label away, are removed before. Blocks with two different labels are not eligible.
- **Eligible** is a block that names a cause, has no `exclusive` word, does not change the body, does not reach the safety limit alone, and on the course reaches at least 1.1 times the score of the empty stack. This check uses the bot with 1,500 runs and 3 seeds; the median counts.
- **Which four.** Eligible blocks are put in random order. Going down the list, a block is taken if
  1. its cause still needs blocks;
  2. no block with the same `variantOf` word was taken;
  3. it sets no ground, hit or clock slider that a taken block also sets;
  4. neither it nor a taken block switches off a rule of the other (`replaces`).
- **Bot check.** The bot must reach at least 80% of the speed of each block's own scripted hands on the course. A block that fails becomes ineligible and the whole selection is made again. All this happens before any pair is run, and every step is logged.
- **Too few blocks.** A cause with fewer than four blocks is dropped and the numbers above change accordingly. With fewer than six causes the result is inconclusive.
- **Course and start.** One course for all: flat ground, a wide corridor, ramps down and up, low ceilings, ice, stairs and a moving belt, repeated every 60 m for 600 m in both directions and flat beyond that ([course.ts](../experiments/course.ts)). Start at 5 m/s, 5 seconds.
- **Score of a run.** *S* is the highest speed that was held for a full second, counted as at least 1 m/s. In formula: the largest, over all one-second windows, of the smallest total speed in the window.
- **Search.** Each search has 1,500 runs and is repeated with 10 seeds. Round 1: every block alone, and the empty stack. Round 2: the same again; each seed starts from its own best run of round 1. Pairs are searched once, and each seed starts from the round-1 run of the same seed: five seeds take the one of the first block, five that of the second, and in each group both stack orders occur. So every score rests on 3,000 runs. A value is the median over seeds.
- **Scores of a pair**, each zero if the two gains combine in the plainest way on that scale:
  - gains multiply: `log(S_ab · S_0 / (S_a · S_b))`
  - gains add: `log(S_ab / max(1, S_a + S_b − S_0))`
  - gains add in speed squared, as air strafing does: `log(S_ab / √max(1, S_a² + S_b² − S_0²))`
- **Self-pairs.** Each block at double strength takes the place of a pair with itself. It is searched like a pair: once with 1,500 runs, starting from the round-1 run of the same block at strength 1. Strengths 0, 0.5 (searched the same way) and 1 complete the curve. A trick with diminishing returns scores below zero with itself although nothing interacts. If same-cause pairs score like self-pairs, the honest reading is "tricks with one cause are more of the same", not "they interfere".
- **Tests, on each of the three scales.** *Gap* = mean score of different-cause pairs minus mean score of same-cause pairs.
  1. Shuffle test: the cause labels are shuffled among the 32 blocks 9,999 times; one-sided *p* = (b + 1) ÷ 10,000.
  2. Cause-level test: additive block effects are removed by least squares, one contrast is formed per cause, and a one-sided t test with (number of causes − 1) degrees of freedom is applied. Code is in the appendix of the methods review.
- **Decision.** Supported if the gap is above zero and all six tests give *p* < 0.05. Not supported if no test passes on any scale. Everything else is **inconclusive**. A gap below zero is reported as a result against the hypothesis. All tests are required because the shuffle test alone gave up to 22% false alarms, and two scales alone up to 22% when gains add in speed squared.
- **Interval.** 95% from 10,000 bootstrap samples of whole causes; a second one from resampling all 32 blocks. Pairs of a block with itself that arise in resampling are dropped.
- **Named in advance as secondary:** medians instead of means; the plain sum score `S_ab − S_a − S_b + S_0` in m/s; without pairs that hit the safety limit; same-form against different-form pairs, because blocks with one cause often share a form; the three averages (self, same cause, different cause).
- **Pairs that hit the safety limit** (10⁶ m/s) stay in, counted at the limit, and their number is reported.
- **Controls.** The empty stack; random inputs instead of the bot (the median of 200 random plans); and four neutral blocks (a real block with strength 0), each with eight partners. The mean score of these pairs must lie between −0.05 and 0.05 on every scale, which is about 5% in speed. If it does not, the search itself favours pairs or single blocks, and the report says so beside the result.
- **Sensitivity.** On 40 pairs drawn at random, with 4 seeds: tick rate 60, 120 and 240; strength 0.5, 1 and 1.5; budget × 0.25, × 1 and × 4.

## Experiment 4: does a map-based search find more?

**Hypothesis 4.** With the same number of runs, MAP-Elites reaches a higher QD-score than random search and than hill climbing.

- **Blocks.** All blocks for the default person, whatever their badge, that do not type in their own result, do not change the body, need no special world piece, are not exclusive and have at least one number slider for which the rows know two or more values. In this version these are 252 blocks.
- **Methods.** [MAP-Elites](https://arxiv.org/abs/1504.04909) keeps the best solution per kind of movement, picks a filled cell at random, changes its solution and tries again; its first 10% of runs are random. Hill climbing is the bot's own search with *S* as goal. Random search draws every solution afresh. Each seed draws three blocks; all methods get the same three. A solution is a value for each of their number sliders, inside the range seen in real rows, plus the bot's inputs. Sliders for which the rows know only one value stay fixed. A change alters either the inputs or one to three sliders. All three methods use the same changes and the same ranges.
- **The map** has 12 × 12 cells: share of time in the air (0 to 1), and how much the path turns (0 to 360° per second, more counts as 360). As in the cited paper, *every* solution that any of the three methods tries is entered into such a map with the same rules, so all are compared on what they found on the way.
- **Score** of a cell: log *S*, with *S* as in experiment 3. **QD-score**: sum over all filled cells. Solutions that hit the safety limit, or whose *S* changes by more than 20% at half or double the tick rate, are not entered. These check runs count towards the budget.
- **Budget.** 20,000 runs per method, 20 seeds each.
- **Test.** Median QD-score with a 95% bootstrap interval of the difference (10,000 samples over seeds; a seed is drawn with all its methods, because they share the blocks). **The hypothesis fails unless both intervals lie above zero.** Coverage and best score are reported too.
- **What a pass would mean.** MAP-Elites and random search spread over the map by design, hill climbing does not. So beating hill climbing on this score is nearly built in. Random search is the comparison that says something.
- **Finds.** A find is called *new* only after a web search for the same cause. That judgement is separate from this test and is exploratory.

## The bot

A run is described by 8 segments. Each has a length (0.1 to 1.25 s), direction keys, a pattern for jump and for every other key that the active blocks listen to (off, held, tapped with a period of 1/120 to 40/120 s, at least one tick), a view rule (turn at a fixed rate; alternate left and right with a period; look at an angle to your travel) and a pitch. If the segments end before the 5 seconds do, they start again. Search: random runs for the first tenth of the budget, then the best run is changed in one to three places and replaced if the change is not worse; every tenth try is a fresh random run. The keys for loading a save and for pausing are never pressed, so tricks that need them can only be played by the scripted hands. The same code and settings are used for all conditions. Its source is part of the frozen version.

## Rules for the analysis

- Four hypotheses, four separate answers. They will not be summed up as "the framework was confirmed".
- No run is left out. A *bug* is a crash, a value that is not a number, or a failed test against a source or against this text. An unwelcome result is not a bug. A bug is fixed and listed below, the whole experiment is repeated, and the results before and after the fix are both reported.
- Bot settings may be tuned before the frozen version, on blocks that are not among the 32 and on another course.
- The experiments run in a separate copy of the tag `forms-frozen`. A fingerprint of the program, the rows and the levels is stored with the results and checked before and after each step. If a run fails or is missing, nothing is judged.
- Raw results go to `results/`, one file per experiment. All tables and figures are made from them by one command.
- Everything not described here is reported as exploratory.
- Draws from different lists use different words between the beacon value and the id, such as "sensitivity:" or "neutral:", so that no draw repeats another. They are fixed in the frozen program.

| Heading of the ADEMP plan for simulation studies | Here |
|---|---|
| Aims | The four hypotheses |
| Data-generating mechanisms | The frozen simulation, blocks and course; random draws only for sampling, search and resampling |
| Estimands | Share of fitting entries; share of blocks with a confirmed cause; gap in mean pair score; difference in QD-score |
| Methods | Raters; fixing one slider; shuffle and cause-level test; bootstrap |
| Performance measures | Intervals as stated; false-alarm rates of the pair tests from the methods review |

## Differences from the plan that was approved

| Change | Reason |
|---|---|
| Two tests and three scales are required in experiment 3; self-pairs and strength curves added | Methods review, sections 5 and 6, and the review of version 1 |
| Baseline, decoys and tighter rules for "fits" in experiment 1 | The review of version 1 |
| 10 seeds and 1,500 runs per search instead of 20 and 5,000 | One run takes about 20 ms; the planned size would need about 21 hours on 14 processor cores, this one about 5 |
| Equal search budget for single blocks and pairs | Otherwise pairs would get more search |
| The 32 blocks are chosen by a rule instead of being listed | Most rows are still being written, and a rule leaves us no choice |
| New search after each fix, stricter rule for rivals, and a random-slider control in experiment 2 | Methods review, section 4, and the review of version 1 |
| The control of each block is run while building | It keeps rows honest; the price is stated under "What we already know" |
| Experiment 4 added | The glitch finder needs a comparison with random search |

## Changes after this version

Every change is listed here with its date, its reason and its expected effect.

| Date | Change | Reason | Known results at that time |
|---|---|---|---|
| 2026-12-24 | Version 2: rules for "fits", baseline and decoys; the statement about what we had seen of the lists was wrong and is corrected; draws use a public beacon; rivals must leave at least half of the gain; third scale and logarithmic scores; equal search effort; blind second labels; all methods of experiment 4 fill the same map | Independent review of version 1 | None. No experiment had been run |
| 2026-12-25 | Version 3: the review of the rivals and what follows from it; blocks whose fix takes the whole push away are reported apart; budget of the eligibility check; which run each search starts from; standard deviation between seeds; the solution in experiment 4; the course has a belt instead of moving platforms and is 600 m long each way; paired resampling of seeds in experiment 4; number of partners of neutral blocks and of random plans; the stored list for experiment 1, in which no SourceRuns page is left; cards and hidden decoys in experiment 1; a second share of passing blocks that includes noisy ones | Writing the programs showed what version 2 had left open. The reviewers found that most rivals were weak, and that many fixes only remove the whole push. Belts cost less computing time than platforms | The trial runs named under "What we already know". No rival, no pair and no drawn glitch had been run |
| 2026-12-25 | Version 4: everything from the [review of the program](reviews/2026-12-25-experiment-code.md): no judgement on unfinished runs; direction of the gain from the demo and its control; blocks whose walking rules contain the trick get their own reason; the noise without the block counts too; needed rivals run and are reported apart; "all rivals" left out where two set the same slider; equal search for self-pairs; the bot taps in seconds, so that the checks at 60 and 240 ticks change one thing only; a number for "neutral blocks score 0"; the blocks of experiment 4 described | The reviewer read the program before the freeze and found places where it did something else than this text says, or where the text was silent | The points above. No rival and no pair had been looked at |
| 2026-12-25 | Rows corrected after the validation: 24 of the judged blocks changed their rules, among them concussion grenades, the hook of Quake II, prestrafe of SimpleKZ, the side hop of Ocarina of Time and the uppercut of Jak. An agent that wrote no rows judged the rivals of these 24 again. One block lost the badge "source code" | Comparison with separate versions, public packages and the published sources | As above |
| 2026-12-25 | Three changes of the simulation itself: fuses and engines of thrown things run on the time of the step in which the thing moves (they were one step early); zones count from the first step of a run (they were one step late), and comparisons in formulas treat numbers within one billionth as equal | Same comparisons | As above |

## What was done differently after the freeze

Nothing above this heading was changed after the tag `forms-frozen` (2026-12-25, 01:57 UTC). Where the work differs from the plan, it is listed here.

| Experiment | Difference | Why | What it may change |
|---|---|---|---|
| all | The time of the tag is known only from our own clock. GitHub's public list of events shows the merge of the same commit (01:57:31 UTC), not the tag. The random number was drawn from the first round of the beacon ten minutes after the tag (02:07:36 UTC) | GitHub's public list of events does not show the tag | Nothing about the draw: its round was fixed by the rule before it existed |
| 1 | The agents that wrote the rows are new ones of the same two model families as those that screened the entries. They had not seen the source texts | The same agents would have recognised which cards were mixed | Makes the decoys stricter |
| 1 | The card author wrote "what is gained" and "how it happens" as separate texts, without knowing which would be put together. A program joined them | The author would otherwise have known the decoys | As above |
| 1 | Both raters read the measuring program [generality.ts](../experiments/generality.ts), whose comments say that ten decoys exist and what they are. The plan was to tell them only that some cards may not make sense | We had not forbidden it in the instructions | They were stricter than planned with cards whose two halves do not match. It cannot have raised the number of fitting entries. The count of accepted decoys (none) is weaker evidence |
| 1 | Each rater saw all verdicts of the other one before judging, also the reasons for "no" | They got the whole verdict files | Their own verdicts were already stored and did not change |
| 1 | "Different model families" means Claude Opus 5.6 (rater A, the same model that wrote the forms, in a session without that history) and Claude Sonnet 5.6 (rater B) | The plan did not name them | Both come from one company, so they can share blind spots. Rater A may share more of them with the author |
| 1 | The program that lists the glitches ([frame.ts](../experiments/frame.ts)) gave the pages of *Link's Awakening* the name of its remake and counted its DX version as a game of its own | A wrong entry in a table of web addresses, found by the audit of the sources after the results | The frame has one game fewer than stated (59 instead of 60). Our notes name none of the three, so no entry was wrongly kept or removed, and the two drawn entries keep to the limit of two per game |
| 1 | The program did not test "within 20%, if the source gives a number", and in closed places it measured the distance, not "getting there" | Forgotten when the program was written; found by the audit of the claims after the results | Nothing for the six glitches that fit: their cards give no number |
| 2 | The plan says that every control removes the effect in its own demonstration. In fact each demonstration had to end in a range that the author of the block had set, and some ranges leave more than the tenth of the gain that the experiment allows | Two different measures for the same word; found when the result was computed again by a reviewer | Nothing in the verdict. It shows that <!-- val first.cause.cause is not enough even for the scripted hands -->22<!-- /val --> of the <!-- val first.cause.failed.cause does not matter enough -->32<!-- /val --> blocks that fail because of their cause could have been seen to fail before the run |
| 2 | For <!-- val first.cause.control changes two sliders -->3<!-- /val --> of the <!-- val first.cause.passed.n -->87<!-- /val --> tested blocks the control sets two sliders of one rule, not one | The two belong together, such as the share of the speed that is kept and the amount that is added | Nothing in the verdict |
| 3 | The sheets for the second labels also leave out the sources, links and the demonstration of each block | To keep to "from their rules and texts" and to make them shorter | The labeller knows a little less |
| 3 | Additions to the analysis, listed in the next section | A reviewer tested the program on invented data and found gaps | The planned decision is unchanged |

### Additions to the analysis of experiment 3

Written on 2026-12-25, after the run of experiment 3 had ended and **before anybody had opened its results**. A reviewer wrote a second program for the rules above and compared it with ours on ten sets of invented data. All planned numbers and all ten verdicts agreed. The reviewer also found places where the text allows two readings or where the program did not report something. We settle them here:

- **"Counted at the limit".** *S* is the highest speed held for a full second. A run that touches the safety limit for a shorter time keeps its *S*. A pair counts as touching the limit if any of its ten seeds did. We report this number, separately for pairs with the same cause, and also the number of pairs whose median is at the limit.
- **All six tests are also done without the pairs that touch the limit.** The plan names only the gap without them. One same-cause pair at the limit can overturn the verdict. If the two answers differ, we say so. The preregistered verdict is the one *with* these pairs.
- Single blocks and blocks at other strengths that touch the limit are counted and named.
- The gap of the 40 pairs of the sensitivity check is also given for the usual setting, with the number of same-cause pairs among them.
- The program now also checks that no run is missing among the controls and the sensitivity runs.
- If the gap is below zero on all three scales, the report says so next to the verdict.

After these changes the program gives the same planned numbers as the frozen one on invented data, digit by digit.

### The repetition of experiments 2 to 4

Written on 2026-12-25 after the results of experiments 1, 2 and 4 were known and before experiment 3 had ended. The parts "Faults in the simulation" and "Postponed" were added later that day. No result of the repetition has been looked at. **The repetition is postponed**, see the end of this section.

**Why.** An audit found a wrong number in one of our main examples: the speed limit of the back hop is 285 units per second when you run, not 209. The plan says for this case: the bug is fixed and listed, the whole experiment is repeated, and both results are reported. To avoid correcting only the errors that we happen to see, nine agents compared all <!-- val source check.blocks -->367<!-- /val --> blocks with the badge "source code" with their sources. They reported <!-- val source check.findings -->378<!-- /val --> differences, most of them small ([all of them](../results/validation/source-check/)). Nine other agents checked every report against the source and corrected the rows. All these agents were told not to open any result of an experiment.

**What stays the same.** The programs of the experiments, all limits and rules of judgement, the random number from the beacon, the budgets, and the causes, controls and rivals that the authors of the blocks had named. No cause was changed. What a control or rival sets was touched only where its rule had changed; the cases are listed below.

**Controls and rivals that had to follow a corrected rule.** A control or rival replaces a whole slider. Where that slider is a formula and the formula was corrected, the replacement still carried the old one and would have changed two things at once. A script compared all of them with the frozen version. Every case was then settled in the same way: the replacement is the corrected formula with the one difference that it had before.

| Blocks | What changed |
|---|---|
| Controls: `push-out-source`, `void-clip-hl2-2009`, `load-elevator-hl2-2013` | The same setting of the same rule, which now has another number, because a rule was split in two |
| Controls: `short-charge`, `backwards-takeoff-smb1`, `tm-bug-slide` | The corrected formula or list, with the same one difference as before |
| Rivals of <!-- val source check.blocks whose rivals set something else -->17<!-- /val --> blocks | As above, except `aimed-ejection` (see the corrections below). The list is in [changed-rows.json](../results/validation/changed-rows.json) |

Not changed, although somebody pointed it out:

- `slide-hop-momentum`: the corrected code pushes a slide back to full speed in every step. Removing the named cause (the missing friction) now changes nothing in the demo. The prediction stays as it is and will probably fail. Its control no longer changes its own demonstration at all.
- `scramble-momentum`, `pogo-tf2`, `liberty-launcher-tf2`, `wall-boost-mirrors-edge`: the reviewers found that the control does not fit the named cause well, or removes more than one thing. `jurf-tf2`: its control acts at only one of the two moments at which the game looks for ground. All five were like this in the first run. A better control now, after the first results, would be a second try.

**The second review of the rivals.** Four agents judged the rivals of the <!-- val source check.second rival review.looked at again -->134<!-- /val --> source-code blocks whose rules changed and that name a cause and rivals. They had the instructions of the first review, wrote no rows, ran nothing and were told not to open any result. They changed <!-- val source check.second rival review.verdicts changed -->19<!-- /val --> verdicts and <!-- val source check.second rival review.third rivals changed -->21<!-- /val --> third rivals ([list](../results/validation/second-rival-review.json)). Some of the new verdicts do not come from a corrected rule: the reviewers thought that the first review had been wrong. We use the new verdicts as they are. After them `mkds-grass-proof` and `overbounce-up-quake-3` have no strong rival left and cannot be judged; `hard-landing-slide-quake-3` has one now.

**Faults in the simulation.** Fresh reviewers then looked at the whole game and found faults in the simulation itself ([review](reviews/2026-12-25-audit-of-the-game.md), [list](../docs/forms-changelog.md)). The most serious: with saved-up time one explosion pushed you once per saved step. The first step of the repetition, which only asks which tricks are fast enough, was already running, at about 40%. We stopped it, looked at none of its results, will not use them, and repaired the faults. How much the repairs matter for single tricks: of the <!-- val simulation repairs.demonstrations -->715<!-- /val --> demonstrations <!-- val simulation repairs.changed -->12<!-- /val --> gave another number, <!-- val simulation repairs.by over one percent -->5<!-- /val --> of them by more than 1%. Two of these needed a correction of their own, because they had relied on a fault:

- `kick-glitch-mirrors-edge`: the moment in which you count as walking is one step, but lasted two by a rounding error. The demonstration now presses the jump key in that step and not one later. The rule is unchanged.
- `windbomb`: its fuse was not slowed by slow motion, although the game does slow it. In the game you set the bomb off with a button and need no fuse. The row now does this for you, 0.15 seconds after the throw as before.

A third reviewer then checked the repaired simulation and found 12 more faults, four of them serious ([list](../docs/forms-changelog.md)). No demonstration changes its number. But the experiments also run tricks at strengths other than 1 and in random stacks, and there some of the faults could matter: at a strength above 1, slow motion made time run backwards. These faults were repaired as well, before the first run of experiment 3 had ended.

Two more reviewers then checked these repairs and found <!-- val simulation repairs.third round.faults -->18<!-- /val --> further faults, some of them brought in by the repairs ([list](../docs/forms-changelog.md)). Again no demonstration changes its number at strength 1. Two matter for the experiments at other strengths: stored numbers that a rule sets lost their meaning, and blocks with a jump of their own could hardly jump just below strength 1. The first run of experiment 3 had ended by then. We had not evaluated it and had looked at none of its results, and we evaluate it only after the repaired version has been published. So neither its result nor that of the repetition could influence these repairs.

Two others checked the third round in the same way and found <!-- val simulation repairs.fourth round.faults -->20<!-- /val --> more ([list](../docs/forms-changelog.md)). No demonstration changes its number at strength 1. One matters for a repetition: a wall that gives back more speed than it takes could make the program hang at strengths of 1.5 and 2.

A fifth round, again by two reviewers, found <!-- val simulation repairs.fifth round.faults -->22<!-- /val --> faults that we repaired ([list](../docs/forms-changelog.md)). No demonstration changes its number at strength 1. Two matter for a repetition: at strengths of 1.5 and 2 a held thing could make the program hang, and kicks with a limit of their own went past it.

Two more rounds followed. The sixth repaired <!-- val simulation repairs.sixth round.faults -->13<!-- /val --> faults and the seventh <!-- val simulation repairs.seventh round.faults -->15<!-- /val -->, many of them brought in by the round before ([list](../docs/forms-changelog.md)). No demonstration changes its number at strength 1. Most concern worlds that run faster than normal, stored numbers at other strengths, and copies of tricks that players save. With that we stopped looking, so faults of this kind may be left. The result of experiment 3 had still not been looked at when the last repair was made.

**When the result of experiment 3 was opened.** On 2026-12-28 the repaired version was published as `forms-corrected-2` (18:34 UTC by our clock). Only then was the first run of experiment 3 evaluated, with the program described above. That nobody looked earlier rests on our word: the finished files had been on our computer since 2026-12-25, 09:16 UTC. What GitHub's public record shows is the order of publication: the repaired version was pushed at 18:34:18 UTC, the raw files and the result of experiment 3 at 18:51:06 UTC. Afterwards we added a few descriptions to that program: each pair compared with the better one of its two tricks, medians, gaps written as factors, and what a last audit asked for, such as the means without tricks that explode at double strength. They are marked as exploratory where we report them and do not enter the verdict. All planned numbers stayed the same.

**Corrections to single rows after the same review.** None of them follows from a result of an experiment.

- `snark-climb-half-life`: you could climb without throwing a snark. Each jump in the air now needs a snark thrown at most 0.3 seconds before.
- `aimed-ejection`: a second speed limit of its own had no effect and is gone. Its first rival changed that limit, so the rival now halves the push of the wall instead. Experiment 2 does not use this block, because it is an idea of ours without source code.
- `pause-boost-hl2` is now marked as a trick that types in its own result, as the plan had said. It therefore leaves the tricks that experiment 4 may draw from.
- `mantle-glide-deadlock`: the badge is now "model" instead of "documented". Experiment 4 counts the badges of the tricks it may draw, nothing else depends on it.
- `caber-jump-tf2`: a refill by an event that nothing raises is gone. Nothing else changes.

**What else changes.** The rows, the faults in the simulation listed above, and two calculations that now use our own exact functions instead of the browser's: the start of demonstrations with a facing direction, and the size of random slider changes. Blocks that become fast enough for experiment 3 only now get their blind second label in the same way as the others.

**How it is reported.** Both runs side by side, with the verdict of each. The first run is the answer to the preregistered question about the frozen version. The repetition is the answer for the tricks as they are in the game now. If the verdicts differ, the result depends on details of the rows, and we say that instead of choosing one. We know the results of the first run, so the repetition cannot count as an independent confirmation.

**Postponed.** On 2026-12-25 the project owner postponed the repetition. Until then only its first step had been started, once, and stopped at about 40%; its partial results were never looked at. The first run of experiment 3 had ended, but nobody had looked at its result either. So this decision does not follow from a result of experiment 3 or of the repetition. The results of experiments 1, 2 and 4 were known.

The rule above says that the whole experiment is repeated after such a fault. That is not done yet, and we say so wherever we report experiments 2 to 4: their results are those of the frozen version, with the wrong numbers and the faults of the simulation that were found later. What the corrected tricks would give is unknown.

## Limits

- AI agents wrote the forms, the rows, the bot, the raters' instructions and this document. Raters from one company can share blind spots.
- After removing known games, the sampling frame consists almost only of Nintendo games. Hypothesis 1 therefore speaks about such lists, not about all games.
- Eight causes are few. Hypothesis 3 speaks about these eight.
- The bot is not a skilled player. A trick that needs very fine timing may score low although a person could do better; the bot check only covers this in part.
- Git dates can be set by the author. An archive with its own date stamp, such as [OSF](https://osf.io/) or [Zenodo](https://zenodo.org/), needs the project owner's account.
- Fun is not measured.
