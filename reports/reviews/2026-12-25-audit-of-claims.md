# Audit of the claims about this project

> Written by a separate AI agent that had written no part of the project, on commit f94af12. All 35 points and the smaller ones were then checked and corrected. The wording "rows" in the reports and "rules" in the paper stays and is explained in both.

Independent check of the paper sections (introduction, background, framework, catalogue, validation, design, game, discussion, appendix, Experiment 1 in results), `docs/`, the reports of experiments 0 and 1, and `build/drafts/README.md`. State of the repository: commit f94af12. Nothing was changed except this file.

**Short verdict.** The counts are sound: all numbers printed with `\val{}` point to the right key, and my own recount of Experiment 1 gives the same result (6 of 30, hypothesis not supported). The problems are in sentences around the numbers. Some describe things the program does not do (1 to 4, 9 to 13, 15, 16). Experiment 1 leaves out a split of its own data that weakens its main excuse (5).

"P" = `reports/paper/sections/`.

## A. Wrong: fix before publishing

**1. The instructions for repeating the research do not work.**
P`appendix.tex` L46-58, README draft L147-155, `reports/experiments/2-cause`, `3-pairs`, `4-search` ("`git checkout forms-frozen`, then `npm run experiment -- cause`").
- `results/beacon.json` is not in the tag (it was added afterwards). `experiments/draw.ts` `beacon()` then throws "results/beacon.json is missing". This stops `cause`, `pairs` and `map`; only `eligible` runs.
- `pairs` also reads `research/second-labels.json` (`experiments/pairs.ts`, `choose`), which is not in the tag either.
- `git checkout main` afterwards refuses to run: `results/pairs/eligible.json` is tracked on main and now also exists as an untracked file. I confirmed this behaviour of git in a small test repository. More files will collide once the other results are committed.
- P`appendix.tex` L60 "the same version gives the same files": true for the result lines (sorted by key), not for `version.json`, which stores the start time.

*Correction:* use a second folder, for example `git worktree add ../frozen forms-frozen`, copy `results/beacon.json` and `research/second-labels.json` into it, run `npm ci` and the experiments there, then copy `results/` back. Try it once from a fresh clone. I derived this from the code and did not run the experiments.

**2. The game's aids are described as doing things they do not do.**
P`game.tex` L22: "Aids can hold a rhythm, look in the best direction or slow down time ... plays a moment ahead with several inputs, and shows the best."
`src/game/aids.ts`, first lines: "They only show something and never press a key." There are four (`src/ui/Panels.tsx` L84): which way to look, where you will fly and land, bars for charges and fuses, how early or late you jumped. Only the first tries several inputs (view angles). Slow time exists, but as the keys `[` and `]`.
*Correction:* "Training aids show which way to look for the most speed, where you will land, how full a charge is and how early or late you jumped. They never press a key. The first two work for any mix of rules, because the game copies its own state and plays a moment ahead." The README draft (L51) already says it correctly.

**3. "Ghost ride" is described as another trick.**
P`catalogue.tex` L33: "your own run from four seconds ago is a solid body that carries you if you land on it."
Block `ghost-ride`: pressing `use` within 2 m of the place where you were 4.1 s ago gives you a quarter of that speed, at most 4 m/s. Its note: "The ghost is felt but not drawn yet." `docs/forms-changelog.md`, known gaps: "the ghost you ride on is found by a rule, not drawn as a body."
*Correction:* "In *ghost ride*, you meet the place where you were four seconds ago, and a key press there gives you a quarter of the speed you had."

**4. The rule printed in the README does nothing.**
README draft L94: `{ "form": "pull", ..., "limit": "209 u/s", "push": "facing" }`, followed by "(The stored rule also knows the limits for crouching and sprinting.)"
The stored rule also has `"baseAbove": "none"` (correct at once, without a limit) and `"verticalChanges": 0`. The neutral value of `baseAbove` is 0. I ran `npx tsx tools/try.ts essentials back-hop --set 0.baseAbove=0`: the demonstration gives 8.8 m/s instead of 87.5, so the glitch is gone.
*Correction:* add `"baseAbove": "none", "verticalChanges": 0`, and say in words "correct the whole difference at once".

**5. Experiment 1 leaves out the evidence against its own explanation.**
P`results.tex` L30: "It says little about how often the forms would fit if the mechanism were known." The same in `1-generality/experiment.md`, "What it means".
`results/summary.json`, `generality.cards.source gives a mechanism`: of the **3** sources that do give a mechanism, **0** fit. Partly: 4 of 12. None: 2 of 15. Two of the three (task 3 "Hazard respawn glitch", task 19 "ice rod clipping") failed *because the forms cannot say them*; the third (task 15) is not a movement gain in its source.
*Correction:* add after L21: "Of the three glitches whose source gives a mechanism, none fit; two of them are the two that the forms cannot say. Of the 12 with part of a mechanism 4 fit, of the 15 without one 2. These numbers are too small to conclude anything, but they do not show that known mechanisms would fit more often."

**6. "The agent that checked the cards came to a similar count."**
P`results.tex` L21; `experiment.md`: "found the same pattern".
The totals look alike (13 and 15), the entries do not. Of the 13 that the author sorted under "the source gives no mechanism", the card checker says "no" for 8, "partly" for 4 and "yes" for 1 (task 15). Of the checker's 15 "no", only 8 are in the author's group, and 2 are glitches that fit (tasks 17 and 34).
*Correction:* "The agent that checked the cards judged this separately and agreed on only 8 of these 13; it found a mechanism in 3 of the 30 sources, part of one in 12 and none in 15."

**7. Two of the six fitting glitches are described wrongly.** P`results.tex` L19.
- "being pushed out backwards by a closed door": card 18 has no closed door. The character walks out through a door and is pushed back by the *guard* standing in front of it. Both raters modelled the guard.
- "a move that turns old speed upwards": card 34 (Flying Wario): after a hit, while up is held, the momentum turns to the direction that is *pushed*.

*Correction:* "being pushed out of bounds by a guard who stands in the doorway" and "turning the speed of a hit into a chosen direction".

**8. The fuse error is the wrong way round.**
P`validation.tex` L12: "a fuse that burned one tick too long". `0-validation/learnings.md`, first point: "a fuse one step too long".
Fuses went off one step too *early*: changelog ("a fuse of 3.81 s went off after 3.80 s"), preregistration ("they were one step early"), commit dd49073 in `src/sim/things.ts`, and the second point of the same learnings file.
*Correction:* "a fuse that went off one tick too early".

**9. The formula of the most used form lacks the time step.**
P`framework.tex` L11, `tables/formulas.tex`, `docs/forms.md` (all from the text in `src/forms/vocabulary.ts`): "change = min(largest, base + share x gap + drag x gap^2), at most reach x gap".
`src/forms/pull.ts`, `change()`: base, share and drag are rates *per second* and are multiplied by the tick length, unless `clock` is `tick`. As printed, the formula contradicts eq. (1) of the paper, which has τ. Also not stated: base and share have separate values above and below the limit, and `share` uses at least `lowest`.
*Correction:* "change = min(largest, (base + share x gap + drag x gap^2) x time), at most reach x gap", with "gap" as a size, and a note that base and share differ above and below the limit.

**10. "One named setting changed" is not true for all controls.**
P`catalogue.tex` L13 ("Each also has a control, the same run with one named setting changed to its ordinary value"), README draft L29 ("Every trick comes with ... The control is the same trick with one slider set to its ordinary value"), P`game.tex` "Practice rooms" ("the one slider that turns the trick on and off").
Of 715 controls, **22 switch the whole block off** and **44 change more than one slider** (37 of these have a named cause, 24 of them the badge "source code"). 10 of the 725 blocks have neither demonstration nor control.
*Correction:* "In 649 of 715 blocks the control changes one setting, in 44 several at once, and in 22 without a named cause it switches the block off." Better: let `tools/counts.ts` count this. It also matters for Experiment 2, where a fix with several settings is a weaker test of "the" cause.

**11. "Each block states its sources."** P`catalogue.tex` L6; README draft L174: "every trick lists its own".
651 of 725 do (`results/counts.json`, "with sources"). Of the other 74, 31 are own ideas and 43 are not. Most of the 43 are house rules, but some are tricks of named games, such as `partner-cube-portal2` ("We found no source for this trick at all"), `long-tick-launch-ets2`, `terrain-clip-hl2`, `ghost-tilt-skyrim` and `energy-orb-jump-hl2`. All have the badge "model".
*Correction:* "651 blocks list their sources. The other 74 carry the badge 'model': house rules, ideas of ours, and some tricks for which we found no source."

**12. The history of the sliders is described too favourably.** P`framework.tex` L29-31, `docs/forms-changelog.md` header, `docs/architecture.md` last paragraph.
- "from 145 in its first version", "No slider was removed": commit b939fe6 is the *fourth* state of `vocabulary.ts`. The first (3eed87b) has 144 sliders. After it `action.lateBy` was removed and `blast.strength` renamed to `damage`.
- The changelog says it lists changes since b939fe6, but its first rows (`damage`, `flat speed before`, `what`/`direction`/`nowhere`, `held`, the keys `load` and `pause`) are already in b939fe6.
- "by 2 readings" does not count `drop ahead:` and `share in:` (`src/forms/readings.ts` L144-145), nor the new formula functions, options and settings of thrown things.
- "makes sense for at least two unrelated tricks" was the rule, but of the 12 added sliders only **5** are used by two or more games. Three are used by one (`blast.aimedFrom`, `action.again`, `clock.gridWay`) and four by none (`spring.rounds`, `place.through`, `hit.edgeDrop`, `hit.uphill`). `spring.rounds` is used by nothing in the project, although the changelog names three uses for it.

*Correction:* "The list grew from 144 sliders in the first commit to 157; one was removed and one renamed on the way. Each addition had to make sense for two unrelated tricks. In the finished catalogue 5 of the last 12 additions are used by at least two games."

**13. Up to five contacts, not four.** P`framework.tex` L78, `docs/architecture.md` L54, README draft L72, comment in `src/sim/move.ts` L2.
`src/sim/move.ts` L163: `for (let i = 0; i < 5 && time > 0; i++)`. Only the mode that tests the end point uses 4.
*Correction:* change the text to five. Do not change the code: the experiments run on the frozen version.

**14. The Trackmania block is about a car in the air.** P`validation.tex` L8: "a car driving straight in Trackmania"; the preregistration says the same.
Sheet `tm-air-gas`: start at a height of 4,000 m, gas held, 1.5 s of flight. `experiment.md` ("Car in the air") is right.
*Correction:* "a flying car with the gas held in Trackmania".

**15. A test is described that does not exist.** `docs/architecture.md` L84: "The tests run ... every trick together with others".
No test in `tests/` does this. `rows.test.ts` runs each demonstration and control; `tools.test.ts` checks *morphing* between pairs.
*Correction:* delete it, or add the test.

**16. "At most 300 rules may run this way per body and tick."** `docs/architecture.md` L48.
`MOST_EVENTS = 300` in `src/sim/schedule.ts` limits the events *raised*, not the rules run.
*Correction:* "At most 300 events may be raised per body and tick".

## B. Stronger than the evidence, or something is left out

**17. The jump from 12 to 23 agreeing blocks needs one more sentence.** P`validation.tex` L8, `0-validation/experiment.md`.
Eleven blocks changed from "off" to "same". In **9 of the 11 the result of the separate version changed**; in 5 of these ours moved by less than 1% (double jump CPM, Quake II grapple, elevator load, SimpleKZ prestrafe, Half-Life 2 side hop). Only in 2 did our result alone change (conc throw, hyper dash). For some sheets, facts were added after the first comparison (`experiments/second/facts.json`). So the second count partly shows that the separate versions were corrected toward agreement. The files do not say whether the version or its task sheet was at fault.
*Proposed:* add this split. The best single number for independent agreement is 12 of 29.

**18. Public packages: 8 of 13 became 15 of 16 with other runs.** Same sections.
The three first runs with red lines ("on one spot, after one frame") were replaced by six others. The remaining mismatch (16 stacked lines: 369.8 against 332 m/s, 11%) appears only in the table.
*Proposed:* "The runs with red lines were replaced by six new ones, because ... One run still differs: 16 stacked lines, by 11%."

**19. Some drawn "glitches" could never fit.** P`results.tex`.
4 of the 30 have no gain in movement by the author's sorting, 6 by the card checker's (tasks 4, 6, 15, 21, 26, 35). The text does not say so; only the table shows the 4. The conclusion stays: 6 of 24 to 26 is 23 to 25%, far below 80%.

**20. Agreement between the raters includes the easy decoys.** P`results.tex` L17: "82% of the 40 cards (κ = 0.536)".
Both rejected all ten decoys. On the 30 real glitches they agree on 23 (77%, κ = 0.49). Report both. The value is exactly 82.5%, so "82%" is a rounding effect.

**21. "A program measures conditions 1, 4 and 5."** P`design.tex` L18.
`analysis/generality.py` L22-26 tests for at least 10% change and less than 10% left. The preregistration (L58) also asks for "within 20% if the source gives a number" and, for closed places, "getting there". The program does not test these, and whether less or more counts as gain comes from the rater. The list of differences does not mention this. It does not affect the six fits, whose cards give no number. Add a line to the list of differences.

**22. Contradiction about the decoys.** P`design.tex` L20: "The raters know only that some cards may make no sense." P`appendix.tex` L36 says both had read that ten decoys exist. Write "were meant to know only ... (but see appendix)".

**23. "Strength": a + k(b − a) is not general.** P`framework.tex` L25: "more exaggerates it".
`place` and `action` only distinguish 0 from not 0. A pull without its own push direction never goes beyond the limit, so a higher k often changes nothing. Shares of `turn` stop at 1. Choices in ground, hit and clock switch fully on.
*Proposed:* "For most rules ... Rules that move you to a place or start an action are only on or off."

**24. Sliders used by no game.** P`catalogue.tex` L31.
The counts 117, 24 and 16 are right. But 14 of the 16 are used by *no block at all*, and 11 of these by nothing in the project (3 occur in world pieces). "Our own ideas" count as a game here: 2 of the 24 (`spring.acts`, `place.give`) are used only by ideas, and 3 of the 117 (`pull.reach`, `memory.leakShare`, `spring.direction`) by one game plus ideas.
*Proposed:* "16 by none; 11 of these are not used anywhere yet."

**25. "First run ... about five minutes."** P`game.tex` L14, README draft L47.
No measurement supports this. The stored run takes 23.7 s, and the level's own text says "a new trick every half minute" (seven hints). Say "a few minutes" or measure it.

**26. "A search program looked for ways around it."** P`game.tex`, puzzles.
The search (`results/puzzle-shortcuts.json`) tried 102 other choices of tricks for up to 20 s each, with sliders as they stand at the start, and found none. Afterwards a shortcut in "Run-up" was found and closed (b3420c0), and that puzzle was not searched again. Add: "It found none, but we later found one by hand, so more may exist." (By hand is my guess; check.)

**27. "Games we had never looked at."** P`introduction.tex` L21, `experiment.md`.
Games were removed if their exact name occurs in the notes (`experiments/frame.ts`, `named`). I searched for the 23 drawn games under other names and found none. Their titles had been seen, as P`design.tex` says. More exact: "games that our research notes do not mention".

**28. "Two rival explanations" for each trick.** P`introduction.tex` L22.
Only 543 of 725 blocks have a named cause. Of these, 530 have two rivals, 1 has one, 12 have none. Experiment 2 tests only blocks with the badge "source code" and a strong or added rival. The README's "tests by intervention why each of them gains speed" (L19) is too strong for the same reason: write "why many of them".

**29. The name check has exceptions.** P`framework.tex` L29, README draft L59, `docs/architecture.md`.
`tools/check-names.ts` skips names of up to three letters and the words in `tools/everyday-words.txt`, among them *portal*, *source*, *dash*, *bounce* and *kart*. Names are dropped in `Registry.stack()` (`src/rows/registry.ts`), not by the compiler; names of thrown things, tags, memories and actions stay. Mention the exceptions.

**30. "Only operations whose results are exactly specified by the language standard."** P`framework.tex` L84.
The simulation uses `Math.sqrt`. As far as I remember, ECMAScript calls it "implementation-approximated" like `Math.sin`; IEEE 754 is what fixes it (please check the standard). `src/hands/demo.ts` L31 also uses `Math.cos` for demonstrations with a start facing; this folder is outside the lint rule. Write "only operations that IEEE 754 rounds the same way everywhere", and use `dmath.cos` there after the experiments.

**31. "A replay stores only inputs."** P`framework.tex` L84; README draft L141; `docs/architecture.md` L60.
It also stores the level, the body, the stack, every change of a slider, rewinds, saves and loads, and a check value (`src/game/session.ts`, `Replay` and `Command`). Write "stores inputs and settings, not positions".

**32. "Screening."** `1-generality/experiment.md`, step 3: "until 30 were found. They agreed on 97% of the 168 entries they had to read."
The 30th was at place 126. Place 168 is where the 40th was found (30 + 10 for the decoys).

**33. `1-generality/learnings.md`: 62% against 20%.** The 62% are quick judgements by searchers about 93 finds, the 20% are written, run and cross-judged rules. "Had quietly selected those whose cause is known" was not tested. Write "may have".

**34. The owner's check.** The preregistration (L52) invites the project owner to check ten entries, "if that does not happen, the report says so". The paper says it in its limitations, `experiment.md` does not.

**35. More limits of the forms were noted than the text says.** P`results.tex` L21 names two. Rater A also wrote that no rule can ignore one named solid while you stand (tasks 11 and 24) and that no slider changes the width of a body (task 1). Rater B named the state of a level (task 22).

## C. Smaller points and wording

- P`background.tex` L20: "We call the changed value the *cause* of the trick, and the changed setting its *fix*." One cannot tell the two apart. Proposed: "The setting that must change is the *cause*; its ordinary value is the *fix*."
- P`introduction.tex`, caption of Fig. 1: "multiplies speed at every hop". What doubles is the speed *above the limit* (400, 591, 973, 1737, 3265 with a limit of 209).
- `docs/architecture.md` L37: "no random numbers". The world holds a seeded generator (reading `random`). Write "no outside randomness".
- `docs/architecture.md`: "the last rule in the stack that sets this slider answers". Exceptions: `clock.moving` and `clock.world` multiply (the changelog says so), and strengths between 0 and 1 blend.
- README draft, "120 times per second" (L59, L141, diagram): the default. 157 of 725 blocks bring their own rate (20 to 1,000 per second).
- README draft L59: "Every trick is a small text file". 725 blocks stand in 16 JSON files. Write "a small piece of text".
- README draft L122: "as a model of unknown cause 238" includes the 59 own ideas; 179 are others.
- README draft L3: `reports/summary.md` does not exist yet. All other local links work.
- P`discussion.tex`, known gaps: "The full list is in the repository". Name the files; the gaps listed there (camera cone and others) are not the ones in `docs/forms-changelog.md`.
- `0-validation/experiment.md`: the difference "2.6e+12%" for the train boost (26.4 against 0). Write "separate version: no gain".
- `2,646 rules` leaves out 91 rules inside thrown things.
- Preregistration, table of differences: "GitHub does not publish the time of a lightweight tag". `forms-frozen` is an *annotated* tag with a time (01:57:34 UTC, own clock). The conclusion stays right.
- P`design.tex`, Experiment 3: say that the tests are one-sided.
- The reports say "rows", the paper says "rules". Use one word, or explain it once.
- "Shared settings", "readings", "moments" and "stack" are explained where they first occur. I found no term used against its usual meaning in game physics or statistics.

## D. Checked and correct

- **Experiment 1**, recounted with my own script from the raw files: 1,457 entries, 60 games, 35 removed; the order follows from the beacon; the sample and the decoys can be reproduced; 6 of 30 fit (interval 7.7 to 38.6%), 3 with `kick`, 0 of 10 decoys; rater A 13, rater B 6, all among A's; 5 rejected, 2 disputed; screening 97%, κ 0.93; cards 31 of 40 faithful, 4 could change a verdict. Accepting all of A's claims would still fail. The analysis follows the preregistered rules except for item 21.
- **Order of events:** the tag (own clock) and the merge lie before the beacon round of 02:07:36 UTC. The text above the heading "What was done differently" is unchanged since the tag. So are `src/forms`, `src/sim`, `src/rows`, `src/finder`, `src/hands` and `experiments/`.
- **Catalogue:** 725 blocks, 143 games, 22 families, 367/120/238 badges, 59 ideas, 543 causes, 715 demonstrations, 157 sliders, 21 settings, 45 readings, the tables of forms and causes, 91 pieces, 17 courses, 24 puzzles, 43 famous glitches.
- **Numbers:** all 51 keys used in the paper exist, and each belongs to its sentence.
- **Validation:** 12 and 23 of 29, 8 of 13 and 15 of 16, and every remaining difference in the text match the files.
- **Framework:** 17 moments and their order, jump before friction, end-point collision, speed limit of 10^6 m/s, overbounce through `givenBack`. The formulas other than Pull match the code in their main part.
- **Appendix example and Fig. 1:** as stored; 87.5 and 8.8 m/s reproduce with the command in the README. The name check finds nothing (1,450 names, 70 files).
- **Game:** splits, medals, ghosts, replay files, the check before a record counts, sharing by link and all key bindings in the README. The three browser engines are tested on every push to main and every pull request.
- **docs/writing-rows.md:** default tags, rooms, key rhythm, lift-off speed and commands match. `docs/forms.md` is generated, and a test compares it with the code.

## E. Not checked

- What the raters, card author and labeller really saw, and which model families they were. The files do not say; the paper should name the models. The decoy marks stand in `results/generality/tasks.json`, and I cannot exclude that a rater opened it.
- Whether blocks agree with the original games' code, and the claims about other literature.
- Experiments 2 to 4 (still running), the run times in the README, the contents of the images and the film.
- Whether the game contains no foreign code or art. I saw no sign of any, but did not search for it.
