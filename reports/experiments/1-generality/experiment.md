# Experiment 1: do the forms fit glitches they were not made for?

**In plain words:** we made twelve general rules while looking at known tricks, so it is no surprise that they describe those. The fair test is to draw glitches we had never looked at and to let somebody else try. Most of them could not be written.

**Result: hypothesis 1 is not supported.** <!-- val generality.fits.k -->6<!-- /val --> of 30 drawn glitches fit. 24 were needed.

<!-- table generality -->

| What was tried | Glitches that fit |
| --- | --- |
| All twelve forms | 6 of 30 (20%, 95% interval 8 to 39%) |
| Only the form `kick` | 3 of 30 (10%, 95% interval 2 to 27%) |
| Decoys: a gain with the wrong cause | 0 of 10 (0%, 95% interval 0 to 31%) |
| Rater A: claimed, then accepted by the other rater | 13, then 6 |
| Rater B: claimed, then accepted by the other rater | 6, then 6 |

<!-- /table -->

The form `kick` alone ("at this moment, change the speed") fits half of the glitches that fit at all. The plan says what follows if the simplest rule does nearly as well: the twelve forms explain little. With so few fitting glitches we can only say that this sample gives no good evidence for the other eleven.

![Share of drawn glitches that fit](../../../results/figures/generality.png)

## Words used here

- **Form:** a general rule with sliders. **Row:** one form with values. **Block:** a named list of rows, such as one trick.
- **Rater:** an AI agent that tries to write a glitch as rows. **Card:** the text about one glitch that the raters get, without names of games.
- **Decoy:** a card that joins the gain of one glitch with the explanation of another. Good raters should reject it.
- **95% interval:** the range of true shares that fits the count ([Clopper and Pearson 1934](https://doi.org/10.1093/biomet/26.4.404)).
- **Kappa:** how much two raters agree beyond chance; 0 is chance, 1 is perfect ([Cohen 1960](https://doi.org/10.1177/001316446002000104)).

## What was done

1. All pages with glitch lists of two public sites were listed in advance, without every game named in our research: <!-- val frame.entries -->1,457<!-- /val --> entries from <!-- val frame.games -->59<!-- /val --> games ([frame.json](../../../results/generality/frame.json); the file counts one game twice, [see here](../../preregistration.md)).
2. The forms were frozen, then a public random number put the list in order.
3. Two raters read entry by entry whether it describes a gain in movement, until 30 were found, plus 10 more for the decoys. They agreed on <!-- val generality.agreement in screening.agreement.percent -->97%<!-- /val --> of the <!-- val generality.screened -->168<!-- /val --> entries they had to read (kappa <!-- val generality.agreement in screening.kappa -->0.93<!-- /val -->).
4. Another agent rewrote each entry as a card in its own words. Ten decoys were mixed in.
5. Two fresh raters (A: Claude Opus 5.6, the same model as the author of the forms but without its history; B: Claude Sonnet 5.6) wrote rows for all 40 cards, ran them, and did the same again with only the form `kick`.
6. A program measured the gain, and what was left of it without the cause. Each rater judged the rows of the other by the [written rules](../../../experiments/rater-guide.md).

Why this way: the rules, the number needed (24) and the count of entries without an explanation as "not fitting" were all fixed in the [preregistration](../../preregistration.md) before the draw. What was done differently is listed there too.

## All 30 glitches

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

Links to the sources are in [tasks.json](../../../results/generality/tasks.json), all rows and runs in [attempts/](../../../results/generality/attempts/).

## Why the others did not fit

This part is **exploratory**: we sorted the raters' reasons after we knew the result.

<!-- table generality-why -->

| Why a glitch did not count as fitting | Glitches |
| --- | --- |
| the source gives no mechanism | 13 |
| no gain in movement | 4 |
| the size of the gain would be typed in | 3 |
| the forms cannot say it | 2 |
| disputed: restates the rule, no deeper cause | 2 |

<!-- /table -->

An agent that compared the cards with the sources afterwards judged this separately. It agreed for only <!-- val generality.cards.same view on no mechanism.k -->8<!-- /val --> of the 13 glitches of the first line. Its own count:

<!-- table generality-mechanism -->

| Does the source say why it happens? (view of the checker) | Glitches | Of these fit |
| --- | --- | --- |
| yes | 3 | 0 |
| partly | 12 | 4 |
| no | 15 | 2 |

<!-- /table -->

So the few sources that do explain a glitch give no sign that a known mechanism makes it fit. Two of those three are the two that the forms cannot say. The numbers are too small for more.

The raters also noted that no row can ignore one named solid while you stand on others, and that no slider changes the width of a body. <!-- val generality.cards.no movement gain -->6<!-- /val --> of the 30 entries describe no gain in movement in the checker's view (4 in ours) and could hardly have fit.

The checker also found <!-- val generality.cards.could change a verdict -->4<!-- /val --> cards with a difference that could have changed a verdict; <!-- val generality.cards.of these real glitches -->3<!-- /val --> of them belong to real glitches ([card-check.json](../../../results/generality/card-check.json)). Counting those as fitting would not change the result.

## What it means, and what it does not

- The framework does not turn a typical entry of a glitch list into a working rule. Our guess before the test was that it would more likely fail than pass, but not by this much.
- It does not tell us how often the forms would fit if the real mechanism were known: only three of the drawn sources gave one, and none of these fit. For an answer, one would have to draw from glitches with a published cause.
- Two gaps of the forms are real: there are no absolute coordinates for a place that was never set, and no rule can put a new solid block into the world.
- Almost all drawn games are by one company, and both raters are AI agents of one company. The plan invited the project owner to check ten entries. That has not happened yet, so no person has checked the ratings.
