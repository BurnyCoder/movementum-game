# Review of the preregistration

2026-12-24. Reviewer: an AI agent that wrote none of the reviewed text. Scripts: [`research/raw/scratch-rows/review/`](../../research/raw/scratch-rows/review/).

## Verdict

**Do not freeze yet.** The arithmetic is right and known facts are stated honestly. But experiment 3 can pass for a technical reason, or be unable to pass, whatever the truth is. Experiment 1 accepts almost any row, experiment 2 is lenient towards rivals, and experiment 4 leaves its comparison undefined.

## Findings, most severe first

**1. Experiment 3: blocks that switch each other off look like "same cause combines worse".**
- *Wrong:* `replaces` turns down other blocks' rules by tag, so two air-control blocks delete each other. In the current code, air strafing reaches 14.1 m/s; with bunny hopping, or with a copy of itself, 8.0, the same as with neither.
- *Why it matters:* Among the 42 rows with a cause so far, tags clash in 9% of same-cause and 4% of different-cause pairs. In my simulation, such clashes alone gave "supported" in 15–19% of cases, not 5%. One dead pair in each of four causes gave 71%.
- *Change:* "Blocks with an `exclusive` word are not eligible. A block is skipped if its `replaces` names a tag used by a taken block, or the reverse. A self-pair is one block at strength 2."

**2. Experiment 3: one very fast block makes "supported" impossible.**
- *Wrong:* The additive score is in m/s, so the fastest pairs dominate.
- *Why it matters:* With a true 10% loss for same-cause pairs, all four tests passed in 98% of simulations. With one block at 300 or 3,000 m/s: 0%.
- *Change:* Use `log(S_ab / max(1, S_a + S_b − S_0))`. It is also zero when gains add. Together with finding 3, power then stayed at 91% or more.

**3. Experiment 3: ordinary physics can pass as an effect of causes.**
- *Wrong:* The literature review says strafing adds to speed *squared*. If gains add that way and typical gains differ between causes, both planned scales show a gap although causes do not interact.
- *Why it matters:* "Supported" came out in 8% of cases (30% of the variation in gain lies between causes) and 22% (60%).
- *Change:* Require both tests on a third score as well: `log(S_ab / √max(1, S_a² + S_b² − S_0²))`. This gave 3%.

**4. Experiment 1: "fits" can hardly fail.**
- *Wrong:* Only typing in the *final* speed is forbidden. The row "on a key press, add 5 m/s" raises 7.0 to 11.4 m/s, has the right direction and vanishes when removed. Raters judge their own rows and may try forever.
- *Why it matters:* A pass would not show general forms.
- *Change:* (a) "Every event, condition and direction in a row must be named in the source text. A number that sets the size of the gain must come from the source, or the gain must follow from other rules." (b) At most five attempts, all stored. (c) The *other* rater judges each row. (d) Baseline: the same raters may use only `kick`; report both counts. (e) Ten decoys, whose stated cause was swapped with another entry's; report how many "fit".

**5. Experiment 1: the sampling frame is undefined, and one sentence about it is wrong.**
- *Wrong:* "We have looked at the index pages only" is not true. `research/` cites more than ten SourceRuns pages, more than ten ZeldaSpeedruns pages and the Mario Wiki list for Mario Kart DS.
- Removing games found in `research/` removes Half-Life, Half-Life 2, Portal 1 and 2 and Black Mesa, so SourceRuns adds almost nothing. The only two ZeldaSpeedruns folders named after glitches belong to removed games.
- The Mario category has 76 "List of … glitches" pages with many entries each. Is a "title" a page or an entry? Are remakes the same game? Who decides eligibility?
- *Change:* Correct the sentence and the Limits section. Unit: "one section heading in a list page, or one technique page". Store the URL folders and removed games, remakes included, in a file. Draw at most two entries per game. Both raters decide eligibility before writing rows; if they disagree, the entry is in. For "reaches a closed place", success is getting there.

**6. The random draws can be steered.**
- *Wrong:* Experiment 1 uses the hash of a commit that the authors make; experiment 3 sorts by hashes of ids that they choose. Amending or renaming gives a new draw without a trace.
- *Change:* Sort by SHA-256 of (beacon value + title or id). The beacon value is the first [drand](https://drand.love/) output after a time written here, later than the public push of the tag.

**7. Experiment 2: the rule favours the prediction.**
- *Wrong:* A rival counts as "not needed" even if fixing it destroys 89% of the gain. The block's author writes the rivals. A control may be `"off": true`; "cause fixed" is then the same as "without the block".
- *Change:* "A rival is not needed if at least 50% of the gain stays; between 10% and 50% the block fails as *partly needed*. The cause fix changes one named slider; `off` is not allowed." Add a control: fix one randomly drawn slider per block. If those pass as often as rivals, the rivals were weak.

**8. Experiment 2: noise can fail correct blocks, and the sample size is open.**
- *Wrong:* 10% of a 1 m/s gain is 0.1 m/s. If seeds differ by 0.2 m/s (standard deviation), a perfect block fails 29% of the time.
- *Change:* Require a gain of at least 20 times that standard deviation (failures then about 1%). Below 20 blocks: "inconclusive" (22 qualify on paper today). Add a Clopper–Pearson interval. Name each block's room and measured quantity.

**9. Experiment 4: the comparison is undefined.**
- *Wrong:* Random search and hill climbing keep no map. If only their final best counts, MAP-Elites wins almost by definition. The [cited paper](https://arxiv.org/abs/1504.04909) records every solution the controls evaluate and keeps the best per cell. It is also open whether runs for the tick-rate check count, and which settings MAP-Elites uses. With speeds up to 10⁶, one cell can decide the sum.
- *Change:* "All methods fill the same map from every solution they evaluate, with the same filter; check runs count. Cell score = log *S*." State the settings. Use 20 seeds, as in that paper.

**10. Experiment 3: search effort is not equal.**
- *Wrong:* A pair rests on 3 × 1,500 = 4,500 runs, not 3,000. Its two starting solutions are probably more varied when causes differ, which favours the hypothesis.
- *Change:* Five seeds start from A's best run only, five from B's.

**11. Experiment 3: the selection rule has gaps and may not find 32 blocks.**
- *Wrong:* The walking rules under every pair are not named, although existing rows were made for seven different rule sets. "Variant" has no data field. No solo gain on the course is required. Replacing a block can break the clash rule. No minimum number of causes is given. Authors who know the hypothesis label the causes.
- *Why it matters:* Of 42 rows with a cause, 24 set a tick rate. About 18 are left, in five causes.
- *Change:* Name the base block. Add `variantOf`. Require a solo score of at least 1.1 × *S₀*. After a failed bot check, mark the block ineligible and rerun the whole selection. With fewer than six causes the result is "inconclusive"; degrees of freedom are causes minus one. A second agent, blind to the hypothesis, labels causes; disagreements are not eligible.

**12. The bug rule contradicts the freeze.**
- *Wrong:* Forms "do not change" after the tag, yet crashes are fixed. An unwelcome result could be called a bug.
- *Change:* "A bug is a failed test against a source or this text. Results before and after the fix are both reported."

**13. Smaller points.**
- Say what happens if eight segments last less than 5 seconds.
- "About 4 hours" leaves out strength curves (0.8 h) and sensitivity.
- Explain in one line each: the eight causes, Clopper–Pearson interval, kappa, bootstrap, SHA-256, badge.

## Checked and found fine

- Passing chances 2.9%, 60.7% and 97.4%; intervals 61–92% (24/30) and 52–72% (58/93).
- 496 = 48 + 448 pairs. The old plan's 21 hours is about right.
- *p* = (b + 1) ÷ 10,000. Requiring all tests needs no correction. The 22% matches the methods review's table (not rerun).
- The QD-score matches its source. `prismarine-physics` has elytra code; `lr-core` is a Line Rider engine. The robots.txt files do not forbid the named pages.

## Not checked

- Entries of the glitch lists (deliberately unread).
- Berger, Krackhardt and most other papers in full. The two papers for experiment 4 were read in part.
- Real noise and gain sizes. My simulations assume log-normal gains and 5% noise per pair. They show what can happen, not how often it will.
- Rows added later.
