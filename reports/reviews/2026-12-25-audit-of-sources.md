# Audit of the sources of the paper

> Written by a separate AI agent that had written no part of the project. All 22 points were then corrected. Point 2, the wrong speed limits of the back hop, led to a comparison of every rule with the badge "source code" with its source, and to a repetition of experiments 2 to 4.

Scope: all 55 cited keys, all footnote and body URLs, and the uncited statements about games and programs in the introduction, background, related work, framework and validation sections. No project file was changed.

**Result.** Every key resolves, and every DOI, arXiv id and web link works. Authors, titles and pages match the registries. One year is wrong and two entries print without their book. The sentences need more work than the entries: one novelty claim has a counterexample, two game facts are wrong, one table row names the wrong game, and about ten sentences say more than their source.

## Problems, most important first

### A. Wrong, or contradicted by evidence

**1. related.tex, "We found no system that writes tricks from many games as values of one small rule set"**
- Counterexample: Xonotic. It ships settings files for one shared movement code, headed "Quake 1", "Quake 2", "match Quake3", "match CPMA" and "match Warsow 0.42", plus several Nexuiz versions. A server option lets each player choose a set.
- The Quake file holds 43 settings, among them a separate air speed limit of 30. Bunny hopping and strafe jumping should follow from such values (my inference; I did not run it).
- Limits of the counterexample: one engine family, whole rulesets and not single tricks, and the shared code has special branches (for example CPMA air control). It does not test generality.
- Evidence: [physicsQ.cfg](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physicsQ.cfg), [physicsQ3.cfg](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physicsQ3.cfg), [physicsCPMA.cfg](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physicsCPMA.cfg), [physicsWarsow.cfg](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physicsWarsow.cfg), [physics.cfg, lines 9-11](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/physics.cfg), [player.qc](https://gitlab.com/xonotic/xonotic-data.pk3dir/-/raw/master/qcsrc/common/physics/player.qc).
- Proposed: "Xonotic writes the walking rules of Quake, Quake 2, Quake III, CPMA and Warsow as settings of one movement code [cite]. This is the closest system we found. It covers one family of shooters, whole rulesets and not single tricks. We found no system that does this across genres, and no test of whether such a rule set is general."

**2. appendix.tex and tables/back-hop.txt: the speed limits of the back hop do not match the source**
- The listing has crouched 104.5, sprinting 352, otherwise 209. The block carries the badge "source code".
- Published code: limit = top speed x (1 + p), with p = 0.5 when neither sprinting nor ducked and 0.1 otherwise. Top speeds are 150 walking, 190 normal, 320 sprinting. That gives **normal 285, walking 225, sprinting 352, crouched 209**. 104.5 is exactly half of 209 and has no basis in this code.
- The SourceRuns wiki also gives 209 crouched and 352 sprinting. The project's own notes agree (research/checked-claims.json lines 227-235, research/mechanics.json line 5644).
- Evidence: [gamemovement.cpp, lines 2466-2494](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/gamemovement.cpp), [hl2_player.cpp, lines 86-88](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/server/hl2/hl2_player.cpp), [SourceRuns](https://wiki.sourceruns.org/wiki/Accelerated_Back_Hopping).
- Proposed: correct the data to `if([action:crouch], 209, if([key:sprint], 352, 285))`, rerun what uses it, and log it as a change after the freeze. If the frozen version must stay, state the error next to the listing. The block is not in tables/validation.tex, so that comparison could not catch it.
- Smaller, same listing: 3500 is a limit **per axis** in Source, not on the whole horizontal speed ([movevars_shared.cpp](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/movevars_shared.cpp)).

**3. introduction.tex, "gain speed when their nose touches the inside of a curved wall"**
- No citation, and the community documentation describes something else: the car stands on its nose on the ground, with accelerator, brake and a direction held, and gains speed above about 391 km/h (with a gap near 432-440). No curved wall is needed.
- The cause was worked out for Nations Forever and United Forever only. For Trackmania 2020 it is open.
- Evidence: [Nosebug](https://www.trackmania.wiki/wiki/Nosebug), [Noseboost](https://www.trackmania.wiki/wiki/Noseboost).
- Proposed: "In TrackMania Nations Forever, a car that stands on its nose at more than about 390 km/h gains speed while accelerator, brake and steering are held [cite]."

**4. tables/generality-tasks.tex, row "pitwalking": wrong game**
- The table says "Link's Awakening (Switch)". The link is /la/, the site's section for the original Link's Awakening and its DX version. The Switch remake is /las/.
- Cause: experiments/frame.ts line 23 maps `la` to "(Switch)" and `las` to "(Switch), old pages".
- Evidence: [pitwalking](https://www.zeldaspeedruns.com/la/tech/pitwalking), [Like Like launch, Switch](https://www.zeldaspeedruns.com/las/tech/like-like-launch).
- Effect: probably none on the result. The notes, docs and data outside the cached pages do not name the game, so nothing was wrongly kept, and two entries from original plus remake respect the limit of two. But "DX" was counted as a separate game, so the frame's count of 60 games is one too high.
- Proposed: name the row "Link's Awakening" and mention the mapping error under "Changes after the freeze".

### B. The sentence says more than the source

**5. background.tex, "Explicit integration can add energy to a system at every step" [hairer2003]**
- Too general. Stoermer-Verlet, the subject of that paper, is itself explicit for ordinary mechanical systems, and the abstract stresses its long-time energy conservation. The statement holds for the explicit **Euler** method.
- I could not open the full text (access was refused), so I cannot confirm that the paper shows the Euler case.
- Proposed: "The explicit Euler method can add energy ..." and cite [Fiedler, Integration Basics](https://gafferongames.com/post/integration_basics/), which shows a damped spring gaining energy with it.

**6. background.tex, "has no upper end" and "unlimited speed"**
- True for the rule alone, and the cited page supports the square-root growth. But Quake then clamps each velocity component at 2000 ([sv_phys.c, lines 45 and 109-112](https://github.com/id-Software/Quake/blob/master/WinQuake/sv_phys.c)).
- Proposed: add "by this rule; Quake separately cuts each component of the velocity at 2000 units per second".

**7. related.tex, "Curious agents find holes in collision maps" [gordillo2021]**
- The authors removed the collision box on purpose to validate the method, and say they introduced known bugs.
- The agents also found things nobody had planted: a climbable corner, and a gap where the physics engine threw stuck agents into the sky. The second is close to this paper's topic.
- Evidence: [arXiv:2103.13798](https://arxiv.org/abs/2103.13798), section III, figures 7, 8 and 12.
- Proposed: "Curious agents leave a level through a hole that the authors had planted, and also found an unplanned one."

**8. background.tex, "have exploited such errors" [lehman2018creativity, baker2019hide]**
- Lehman fits very well: creatures sank into the ground because of a large time step, and the corrective push gave free energy.
- Baker does not fit "numerical" errors. Box surfing works because agents may push themselves while off the ground, which is a rule of that world.
- Proposed: keep Lehman here. Move Baker to a separate clause: "and agents have exploited a rule that lets them push themselves in the air".

**9. design.tex, "models of one family make the same mistakes more often" [kim2025correlated]**
- Supported. But the same abstract reports that larger, more accurate models have highly correlated errors even across providers. That weakens the independence of the two raters and is not mentioned.
- Proposed: add this to the first limitation in discussion.tex.

**10. catalogue.tex, "which is Fermi's mechanism for accelerating particles" [fermi1949]**
- The 1949 paper is about collisions with moving magnetic fields in interstellar space. Its random clouds are now called second-order Fermi acceleration. Two walls are closer to the later [Fermi-Ulam model](https://en.wikipedia.org/wiki/Fermi%E2%80%93Ulam_model) (1961, one wall fixed and one moving).
- Evidence: [Fermi acceleration](https://en.wikipedia.org/wiki/Fermi_acceleration); abstract only of the 1949 paper.
- Proposed: "an idea related to Fermi's mechanism ...".

**11. introduction.tex and figure caption: details of Half-Life 2**
- The main claim is right: above the limit the code adds (limit - speed) along the view, so new speed = 2 x speed - limit when flying backwards.
- Missing: this is in the single-player branch only. According to SourceRuns it applies to the Orange Box engine versions. Holding the back key flips the sign, so then it brakes.
- Caption, "multiplies speed at every hop": the **excess over the limit** doubles. With a limit of 352, 400 becomes 448.
- Proposed: "The current version of Half-Life 2 ..." and "doubles the excess over the limit at every hop".

**12. background.tex, "if a rule is applied per tick and not per second" [fiedler]**
- Partly. The article's main point is that results depend on the time step **even when** the step is passed in correctly.
- Proposed: "A result can depend on the frame rate, because the length of the step changes it".

**13. related.tex, "Several papers prove that deciding whether a level can be finished is hard, one mechanic at a time"**
- Partly. The Zelda paper finds some mechanics polynomial, and the Portal paper finds some cases pseudo-polynomial. The TrackMania paper treats whole tracks.
- Proposed: "Several papers classify how hard it is to decide whether a level can be finished, often one mechanic at a time".

**14. related.tex, "with existing taxonomies of software weaknesses" [forward2024mario]**
- Incomplete: they also propose 7 new weaknesses that existing taxonomies miss, which matters for this paper's argument. Proposed: add it.

**15. introduction.tex, "more than a hundred times its running speed within a second"**
- Possible, but uncited and only with near-perfect input. Running speed is 32, each long jump multiplies by 1.5, and there is no lower limit. From -16 it takes 14 jumps to pass -3200. At one press every second frame (30 frames per second) that is 0.93 s, ignoring air drag.
- Evidence: [mario.c, lines 868-872](https://github.com/n64decomp/sm64/blob/master/src/game/mario.c), [mario_actions_moving.c, lines 434-444](https://github.com/n64decomp/sm64/blob/master/src/game/mario_actions_moving.c).
- Proposed: add "with frame-perfect input" and cite `sm64`, which is in the .bib file but unused.

**16. Smaller wording points**
- related.tex, "a small set" of operational logics: I found no "small" in the paper. It says logics are more general and more fundamental than mechanics. Drop "small".
- related.tex, "how movement feels" [pichlmair2020feel]: the survey covers game feel in general. Movement is one of three areas.
- related.tex, VGDL [ebner2013vgdl]: this chapter proposes the language. For the working version add [Schaul 2013](https://doi.org/10.1109/CIG.2013.6633610).
- related.tex, "with high accuracy": right for ForeverValidator (its authors say bit-exact) and as Kinoko's goal. RocketSim says it is not perfectly accurate and that small errors add up.
- framework.tex, "exactly specified by the language standard": the code uses Math.sqrt, which is exact only since ECMAScript 2025; the 2024 edition allowed approximation. Name the edition ([current text](https://tc39.es/ecma262/#sec-math.sqrt)).
- framework.tex, "Fast bodies then pass through thin walls, as they do in many games": uncited. Fiedler's article mentions exactly this.
- validation.tex, Half-Life train: Blocked() in [plats.cpp](https://github.com/ValveSoftware/halflife/blob/master/dlls/plats.cpp) supports the sentence. The engine code that moves trains is not in this SDK, so write "the published SDK code".

### C. Earlier work that should be named

**17. Three relevant works are missing from the paper**
- Bainbridge and Bainbridge 2007, [Creative Uses of Software Errors: Glitches and Cheats](https://doi.org/10.1177/0894439306289510), Social Science Computer Review 25(1), 61-77: 751 glitches from 155 games. It does not test common rules as far as the abstract shows, but it is the obvious earlier cross-game collection. The project's literature review already lists it.
- Balla and others 2021, [Illuminating Game Space Using MAP-Elites](https://martinballa.github.io/files/AI-Games-20_paper_5.pdf): MAP-Elites over the parameters of a game, judged by a playing agent. It is the nearest precedent for experiment 4. "We found no earlier paper that does this for speed glitches" still stands, but the sentence should cite it.
- Cook and others 2013, Mechanic Miner (`cook2013miner`, in the .bib file but uncited): evolutionary search for game mechanics, judged by simulated play.

**18. Other novelty claims: no counterexample found in a short search**
- "nobody has tested" common rules: none found.
- "no peer-reviewed treatment" of strafing mathematics: none found. Nearest: a bachelor's thesis ([Peltola, Source air strafing in Unity](https://www.theseus.fi/server/api/core/bitstreams/37fec86f-348b-4df6-acf2-dc45adeabbbf/content)) and a web project that trains an agent to bunny hop ([BunnyRL](https://bunnyrl-bevy-client.pages.dev/)).

### D. Bibliography entries

**19. phipson2016: wrong year.** Published in 2010, Statistical Applications in Genetics and Molecular Biology 9(1), article 39, [doi:10.2202/1544-6115.1585](https://doi.org/10.2202/1544-6115.1585). 2016 is only the arXiv upload.

**20. Two entries print without their book** (the BibTeX log warns about both).
- demaine2018portal: needs `booktitle` (FUN 2018, LIPIcs vol. 100). `journal` is ignored for this type.
- ebner2013vgdl: prints as a stand-alone book. Needs `@incollection`, book title "Artificial and Computational Intelligence in Games", Dagstuhl Follow-Ups vol. 6, pages 85-100.

**21. Preprints cited although a published version exists**
- forward2024mario: GAS 2024, pp. 36-43, doi:10.1145/3643658.3643917
- pichlmair2020feel: IEEE Transactions on Games 14(2), 138-152, 2022, doi:10.1109/TG.2021.3072241
- lehman2018creativity: Artificial Life 26(2), 274-306, 2020, doi:10.1162/artl_a_00319
- gordillo2021: IEEE CoG 2021, doi:10.1109/CoG52621.2021.9619048
- lu2022goexplore3d: IEEE Transactions on Games 16, 235-240, 2024, doi:10.1109/TG.2022.3228401
- xiao2023phyfu: ASE 2023, 1579-1591, doi:10.1109/ASE56229.2023.00054
- kim2025correlated: accepted at ICML 2025 (arXiv comment)

**22. Cosmetic**
- Capitals lost in print: "portal and other 3d", "Charda". Protect them with braces.
- "CLOPPER", "PEARSON" are in capitals. "Digitial Games Research Association" is a typing error from the registry.
- `month=June/July` triggers BibTeX warnings, and web entries have no year.
- 15 entries are never cited: cameron2008, celeste, cook2013miner, halflife, jenkins2013, kogelbauer2024, lehman2011novelty, macklin2019steps, morris2019ademp, physixfails2025, puschl2018, pyribs, richardson2011, sims1994, sm64.

## Uncited statements that were checked and are right

| Statement | Source checked |
|---|---|
| Quake's air limit looks only at speed along the pressed direction; equation 1 | WinQuake/sv_user.c, SV_AirAccelerate (limit 30, wished speed uncapped in the product) |
| 90 degrees is best when L < tau M A | follows from equation 1; also on Chong's page |
| Quake III keeps the length of the velocity after clipping (overbounce) | bg_pmove.c, lines 790-798 |
| Up to four contacts per step in Quake III | bg_slidemove.c, `numbumps = 4` |
| Jump before friction in Source | gamemovement.cpp, lines 2083-2098 |
| All 30 drawn glitches exist under their links | each page opened, title found on each; one wrong game name (problem 4) |

## All citations

"Basis" says what I read: F = relevant full text or code, A = abstract or registry record, S = secondary sources only.

| Key | Entry right? | Supports the sentence? | Basis |
|---|---|---|---|
| baker2019hide | yes (preprint) | partly: a movement rule, not a numerical error | F |
| berger1982 | yes | yes | A |
| bosboom2022zelda | yes (preprint) | partly: some mechanics are polynomial | A |
| chong | yes | yes, both uses | F |
| clopper1934 | yes (capitals) | yes, standard reference | registry only |
| cohen1960 | yes | yes, standard reference | registry only |
| demaine2018portal | partly: no book title in print | partly: some cases not hard | A |
| dernoncourt2014trackmania | yes | partly: whole tracks, not one mechanic | A |
| drand | yes | yes | link only |
| ebner2013vgdl | partly: book and pages missing | partly: a proposal | A |
| ecoffet2021goexplore | yes | yes | A |
| erdil2023 | yes | yes | A |
| fasterholdt2016jump | yes | yes: three 2D games; the word "glitch" does not occur in it | F |
| fermi1949 | yes | partly: moving magnetic fields, not two walls | A |
| fiedler | yes | partly: the point is wider | F |
| forward2024mario | yes (preprint) | partly: also 7 new weaknesses | F |
| foucquier2015 | yes | yes | A |
| gordillo2021 | yes (preprint) | partly: holes were planted | F |
| hairer2003 | yes | unchecked in full; wording too general | A |
| isaksen2018space | yes | yes | A |
| kim2025correlated | yes (preprint) | yes, but a contrary finding is left out | F |
| kinoko | yes | yes: accuracy is its goal | F |
| knight1986 | yes | yes | A |
| krackhardt1988qap | yes | yes | S |
| lederle2017strafe | yes (key says 2017, year is 2016) | yes | F |
| lehman2018creativity | yes (preprint) | yes, very well | F |
| lewis2010bugs | yes | yes | A |
| loftus1978 | yes | yes | S |
| lu2022goexplore3d | yes (preprint) | yes | A |
| mariowiki | yes | yes | F |
| momentum | yes | yes, both uses | F |
| mouret2015 | yes | yes | A |
| mover | yes | yes (Epic marks it experimental) | F |
| muller2007pbd | yes | yes: velocity comes from the change of position | F |
| nosek2018 | yes | yes | A |
| phipson2016 | **no: year is 2010** | yes, formula confirmed | F |
| pichlmair2020feel | yes (preprint) | partly: game feel in general | A |
| pugh2016qd | yes | yes (it credits a 2015 paper by the same group) | F |
| quake | yes | yes | F |
| quake3 | yes | yes, both uses | F |
| raid2026 | yes | yes: agents trained in sequence, six exploits | F |
| rocketsim | yes | partly: "not perfectly accurate" by its own words | F |
| sdk2013 | yes | yes, both uses; details in problem 11 | F |
| solver2d | yes | yes | F |
| sourceruns | yes (now redirects to /en/home) | yes | link only |
| summerville2017charda | yes | yes | F |
| threejs | yes | yes | link only |
| toolkit | yes | yes: "over 30 variables" | F |
| validator | yes | yes: described as bit-exact | F |
| vanderweele2014 | yes | yes | A |
| wardrip2009logics | yes | partly: "small set" not found | F |
| webstrafe | yes | yes | F |
| xiao2023phyfu | yes (preprint) | yes | A |
| zeller2002dd | yes | yes | A |
| zsr | yes | yes | F |
| footnote: prismarine-physics | works | yes | F |
| footnote: lr-core | works | yes | F |
| footnotes and links to the project's repository and game (5) | work | not judged | link only |

## What was not checked

- Full texts of Hairer, Krackhardt, Loftus and the other papers marked A or S. The University of Geneva and McGill copies of Hairer refused access, and I did not try to get around that.
- The reason given for the Trackmania difference in validation.tex ("the source does not contain the weight of the car"). It is plausible, because ForeverValidator needs the tuning files of an installed game.
- Statements about the project's own results, and numbers in the results section.
- The robots files of trackmania.wiki and jwchong.com allow general clients but exclude several AI crawlers by name, Anthropic's among them. I had read two pages and one page there before I looked, and read nothing more after that. tasvideos.org was not fetched.
