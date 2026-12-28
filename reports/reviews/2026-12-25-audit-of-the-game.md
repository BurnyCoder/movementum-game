# Audit of the finished game

2026-12-25. Reviewers: AI agents that had not worked on the parts they looked at. One looked at the simulation, one at texts, keys, levels and documents, one compared the game with the [plan](../plan.md). A second agent then tried to disprove every finding by running the game's own code. After the repairs, others looked at the simulation once more and at the interface; nobody tried to disprove their findings, but the agents who repaired them confirmed the faults first.

## Result

| Topic | Findings | Confirmed | Partly right | Refuted |
| --- | --- | --- | --- | --- |
| Simulation | 15 | 11 | 4 | 0 |
| Texts, keys, levels, documents | 15 | 12 | 3 | 0 |
| Compared with the plan | 15 | 11 | 4 | 0 |

**One part was not reviewed.** A fourth agent was to look at the interface and at what happens with malformed or hostile links and files. The provider's safety filter stopped it, and we did not try to get around that. Ordinary quality of the interface was reviewed later by [another agent](#the-interface). Nobody but the author has checked how the game treats a link that somebody made to do harm. What protects you by design: links hold plain data, formulas are read by our own small parser and never run as program text ([formula.ts](../../src/forms/formula.ts)).

## Faults in the simulation, all repaired

Each got a test that failed before the repair ([clock.test.ts](../../tests/clock.test.ts)).

| Fault | How it showed |
| --- | --- |
| With saved-up time, one explosion pushed you once per saved step | A push of 5 m/s became 120 m/s after 24 saved steps |
| A time span of N steps lasted N or N+1 | Rounding, and a last moment that was counted. 0.1 s at 120 steps per second gave 12 steps in a third of the cases and 13 in the others |
| Slow motion did not slow loose bodies, fuses and engines, and slowed bombs on moving walls twice | At half speed a crate fell as fast as before |
| Walking speeds of one block were read with the length unit of a later one | Only one block was affected: moonwalk |
| A rule due more than once per step was used once | At 30 steps per second, a push every 0.01 s came 30 times instead of 100 |
| Writing out a neutral value changed something | `baseBelow: 0` switched off drag below the limit |
| `largest` was ignored when a force squeezes you out of a wall | One rival cause that had been tested changed nothing |
| A refused change still took speed from cars | No block of today combines the two |
| Pressing a stack into one block failed for 128 of 660 blocks | Blocks with length units of their own |
| One slider and two events did nothing | Slider `contacts`, events `reset` and `throw`. The first two are gone, the third works |

**What this means for the experiments.** The first run used the frozen version, faults included. Of <!-- val simulation repairs.demonstrations -->715<!-- /val --> demonstrations <!-- val simulation repairs.changed -->12<!-- /val --> give another number after the repairs, <!-- val simulation repairs.by over one percent -->5<!-- /val --> of them by more than 1% ([list](../../results/validation/simulation-repairs.json)). Two had relied on a fault and were corrected. The most serious fault, saved-up time together with explosions, did not reach a result of experiment 3: the trick that saves up time was not among the 32 that were drawn, nor was any trick whose demonstration changed. The repetition of experiments 2 to 4 had just begun and was started again; the [preregistration](../preregistration.md#the-repetition-of-experiments-2-to-4) says how.

## A second look at the repaired simulation

A fifth agent, who had not seen the first findings being repaired, then checked the simulation again. It found 12 more faults. Most were older. Two came from the first repairs and are marked. All are repaired, each with a test that failed before ([clock.test.ts](../../tests/clock.test.ts), [full list](../../docs/forms-changelog.md)).

| Weight | Fault | How it showed |
| --- | --- | --- |
| High | A strength above 1 turned slow motion round | Half speed at strength 3 gave minus a half: the world ran backwards |
| High | Saved-up steps were all spent in one moment | A push that should last 12 steps lasted 17 after 5 saved steps and 36 after 24 |
| High | In slow motion, moving floors carried you and loose things too slowly | New. A crate on a platform moved half as far as the platform at half speed |
| High | Bodies that store one driving speed lost the forward part of explosions | A car got 0 instead of 5 m/s |
| Medium | Times of loose things ran on at full speed in slow motion | A crate that should wait 0.2 s of its own time waited 0.1 s at half speed |
| Medium | Settings started by an event lasted one step too few | New. 5 steps instead of 6 |
| Medium | A rule with a clock of its own ignored it in time spans and counted double in two slots | 120 uses instead of 10 |
| Medium | The game stopped with an error when the stack changed while an explosion was waiting | |
| Medium | Three choices did something else than they said | Speed relative to the wind used 1 m/s, whatever the wind |
| Medium | A direction of the past inside another one was the present one | |
| Low | Two settings did not agree with slow motion of your own | |
| Low | A step could see moving solids where a look ahead had left them | |

None of the <!-- val simulation repairs.demonstrations -->715<!-- /val --> demonstrations changes by a single digit (<!-- val simulation repairs.second round.changed -->0<!-- /val --> changed). That is good news for the tricks and a warning about the tests: the faults sit in combinations that no single trick uses, and combinations are what this game is about.

## A third look

Two more agents, who did not know of each other, then tried to break the second round of repairs. One read every changed line, the other compared thousands of random runs with the state before. Together they found <!-- val simulation repairs.third round.faults -->18<!-- /val --> faults; six of them were found by both. Four came from our own repairs of the second round (marked "New"), and two older ones had been made worse by them. Again no demonstration changes (<!-- val simulation repairs.third round.changed -->0<!-- /val -->), and again each repair has a test that failed before.

| Weight | Fault | How it showed |
| --- | --- | --- |
| High | A stored number that is set was stored in part at other strengths than 1 | A "yes" (1) swung between 2 and 0 at strength 2. A boost that ends 1.5 s after a key press lasted 0 to 7 s, depending on when you pressed |
| High | A block with its own jump could hardly jump just below strength 1 | Sonic's slope jump: 5.58 m high at strength 1, 0.00 m at 0.999 |
| Medium | Kicks and blasts that take speed away turned you round above strength 1 | "Stop" at strength 2 gave minus 10 m/s from plus 10 |
| Medium | New. Slow motion after an event did not begin while saved steps were unspent, or while the event kept coming | 0 slowed steps instead of 12, and 0 instead of 234 |
| Medium | New. A belt did not carry you while your own time stood still | 2.4 of 12 m with lag travel |
| Medium | Your own clock ran on when more time was held than can be saved | In the slow motion zone an action of 12 steps lasted 6 |
| Medium | Between two slopes, what carries you became your own speed | 444 m/s from a belt of 6 m/s in slow motion; 23.5 without. The second round had made it worse |
| Medium | New. Demonstrations that measure a time measured 0 | No stored one does |
| Medium | A portal took the speed of bodies that store one driving speed | 9.7 became 0.7 m/s |
| Low | Eight smaller ones: wind and held things in slow motion, rules with a clock of their own inside time spans (two), changes paid over time, rails, limits of stored numbers, fractions of saved steps, and settings that do nothing, among them mutes of blasts | See the [list](../../docs/forms-changelog.md) |

What this says about our way of working: every round of repairs so far brought in faults of its own, and only readers who wanted to break them found those. The third round found more than the second, and a fourth look (next section) found more again, so we cannot claim that no fault is left.

## A fourth look

The third round of repairs was attacked in the same way, again by one reader and one agent with random runs who did not know of each other. The random runs covered every demonstration at nine strengths, 9,000 random stacks at strength 1 and 77,760 runs of random pairs. At strength 1 nearly all stacks end exactly as before the third round; the 17 that do not each belong to one of the repairs. The agent reported nine things. Three of them the reader had found too, five more were real, and one is a trick that we left as it is (last paragraph).

| Weight | Fault | How it showed |
| --- | --- | --- |
| High | A wall that gives back more speed than it takes could make the program hang for ever, when the steps were small enough to meet it many times in one step | *Closing walls* at strength 1.5 or 2. The speed passed the largest number a computer can hold, and a loop over the cells of the map never ended |
| High | New. Above strength 1 a kick multiplied what it adds. A kick of the kind "keep nothing, add your present speed" then grew without end | *Hover climb*: 30 m/s at strength 1, 46,000 at 2. Now 35 |
| Medium | New. Timers that a trick sets and lets run down became shorter with more strength | Superslide: 13.5 m/s at strength 1, 0 at 1.5 and 2 |
| Medium | New. A portal that turns you ignored its smallest and largest speed for bodies that store one driving speed | Mario's walk came out of a turned portal with 3.7 m/s instead of 7.5 |
| Medium | New. While your own time stands still, a rule that a contact starts was used up without an effect on your speed | A belt carries you into a wall while your time is frozen, and the wall jump is gone without a jump |
| Medium | Turns by a share and settings on the way between two directions went past the goal above strength 1 | A side hop went backwards |
| Medium | A belt that pushes you into a wall at an angle held you there | You now slide along the wall |
| Medium | The time span of a rule for walls began with the first wall, however late that was | "For 0.2 s after a key" still worked after 5 s |
| Medium | New, brought in by a repair of this very round. Above strength 1 a kick that sets a speed anew in every step swung around that speed | *Slide spin* gained nothing at strength 2. It is now twice as fast |
| Medium | New. Below strength 1 the limits of a stored number counted before the change, so a cost and its refund did not cancel | *Refund of a climb jump*: a cost was left at strength 0.5 that exists neither at 0 nor at 1 |
| Medium | New. A rule that makes one step longer did so for every step that you had saved up | 42 m instead of 4.4 m in one step |
| Low | A kick that is only a ceiling cut below that ceiling above strength 1; the speed that a wall pays back could pass the limit of the number range; a push out of a wall moved you while your own time was paused (this last one is new) | *Brute launch* was slower at strength 2 than at 1 |
| Low | Six smaller ones: a kick's upper limit, a kick's limit for the whole speed at small strengths, lists that could grow without end, rules that would never count, sentences about strength that were not true, and the timing aid after a restart | See the [list](../../docs/forms-changelog.md) |

"New" marks faults that the third round had brought in. Again no demonstration changes by more than rounding (<!-- val simulation repairs.fourth round.changed -->0<!-- /val --> of <!-- val simulation repairs.demonstrations -->715<!-- /val -->), and each repair has a test that failed before.

Afterwards we ran every demonstration at five strengths from 0 to 2. Nothing hangs. But the strength slider is no promise of "more": many tricks need their exact numbers or timing, and a stronger rule can also run out of breath sooner. One trick does the opposite of what you expect: *Zigzag* makes you a little faster for the move and takes that back afterwards. The two cancel only at strength 1, so at half strength you get faster and faster (8 becomes over 30 m/s). We left it, because a repair would change the trick at strength 1, and say so on its card.

## A fifth look

Two more reviewers attacked the fourth round of repairs, again without knowing of each other. One took time, walls and loose things, the other the strength slider. Together they reported 24 things. We repaired <!-- val simulation repairs.fifth round.faults -->22<!-- /val -->, each with a test that failed before ([bodies.test.ts](../../tests/bodies.test.ts), [strength.test.ts](../../tests/strength.test.ts)). Two we left: a kick that brakes you to a set speed brakes less with more strength (it holds k times that speed; now written in the [guide](../../docs/writing-rows.md)), and *Closing walls* gets slow to compute after it has run away.

| Weight | Fault | How it showed |
| --- | --- | --- |
| High | A thing that you hold was thrown past your hand and back at strengths above 1, faster each time, until the program hung | *Object boost* at strength 1.5 or 2; five other tricks with held things fell apart |
| High | New. Above strength 1 a kick that is only a floor or ceiling did less than at strength 1 if you moved the other way faster than the limit | A wall jump while falling fast |
| Medium | New. A pause while you are inside a wall paid you the push in every paused step, and used up a push that comes only once | After ten paused steps you left the wall much faster, or never |
| Medium | New. A neutral slider that was written out (`world: 1`) changed how long a long step lasts | 1 step became 24 |
| Medium | Kicks went past their own ceiling above strength 1, weak kicks past their limit for the whole speed | *Drop dash* 35.1 instead of at most 32.4 m/s; *Barnacle* 14.4 instead of 11.25 m/s at strength 0.5 |
| Medium | Kicks that set a speed for a time span, or from a stored number, swung around it above strength 1 | *Dash (Hollow Knight)* 33.9 m/s at strength 2, now 56 |
| Medium | Actions, places and stored values that another block replaces by its own went on acting below strength 1 | A crouch jump did nothing at 0.5 |
| Medium | Chance in the condition of a setting was drawn twice in one step, and the two could disagree | Looking ahead in a copy of the world changed the run |
| Medium | Saved-up steps pushed a loose thing once for each step | After 24 saved steps a crate was 12 times as fast as you were when you ran into it |
| Medium | When two loose things met, their order in the level decided who gave way | Two equal crates met head-on; one stopped, the other flew back at full speed |
| Medium | What a push-out does to the other one ignored the strength | At strength 0.001 you stayed, and the scooter flew off |
| Low | Eleven smaller ones: counts in fractions, clocks that hold time without being in force, causes of speed that were none, and others | See the [list](../../docs/forms-changelog.md) |

"New" marks faults that the fourth round had brought in. All <!-- val simulation repairs.demonstrations -->715<!-- /val --> demonstrations keep their numbers, bit by bit.

## A sixth look

Two new reviewers attacked the fifth round, with the same split. A restart of the computer ended their work early. Their scripts and measurements were still there, so we worked from those and repaired <!-- val simulation repairs.sixth round.faults -->13<!-- /val --> faults, again each with a test that failed before.

| Weight | Fault | How it showed |
| --- | --- | --- |
| High | New. In a world that runs faster than normal, wished speeds went past their goal | A loose thing left a wall too far, a hovering one swung ever higher, a held one flew off |
| High | New. A kick doubled your speed in every step above strength 1, if another block had stored that speed | Two blocks that share a stored number |
| Medium | New. Charges counted up in whole steps and down in fractions | Two charges lasted for five uses at strength 0.25 |
| Medium | New. Looking for what stored numbers read took ten times as long for each further number | With 40 numbers that read each other the game never started |
| Medium | New. An ordinary rule found a 0 in its first step if a weak block stands in for the rule that stores the number | At strength 0.001 you stopped dead |
| Medium | Kicks that set a speed from a reading that is not a speed swung around it above strength 1 | `20 * [throttle]` |
| Medium | A floor that pushes you went past the ceiling of the same kick, and being moved out of a wall went past the way out | Strengths of 1.5 and more; in a narrow corridor through the walls |
| Low | Six smaller ones, among them a solid at an extremely distant place that stopped the program | See the [list](../../docs/forms-changelog.md) |

## A seventh look

The last two reviewers finished their work. They reported 19 things, one of them twice. We repaired <!-- val simulation repairs.seventh round.faults -->15<!-- /val --> and left three small ones, which are written down in the [list](../../docs/forms-changelog.md).

| Weight | Fault | How it showed |
| --- | --- | --- |
| High | New. Your speed in a direction did not count as your own speed | A kick with `[along facing]` doubled it in every step at strength 2 |
| High | New. Tricks that you save, press together or morph ran their timers and counts at the wrong pace | *Superslide* saved at strength 2: 0 instead of 27 m/s |
| Medium | New. `[wish speed]` counted as your own speed as soon as any block's turning depends on your speed | A kick to the wished speed swung between 57 and 63 m/s instead of holding 120 |
| Medium | New. The ordinary rule that stands in for a missing number acted only once, and not at strength 1 | A stored grip stayed frozen at its first value |
| Medium | Saved copies forgot the strength of thrown things and of what they switch off | *Rocket jump (Quake)* saved at strength 2 was as weak as at 1 |
| Medium | Two timers of the same name ran at once below strength 1 | A timer of two seconds lasted one |
| Medium | Wished speeds with a clock of their own went past the goal in fast worlds and were too weak in slow motion | A hovering crate jumped between the floor and 2.5 m |
| Medium | Holding something as heavy as you, with its push on you, never came to rest | You swung at 85 m/s |
| Medium | A crate that falls on your head pushed you through the floor | With the ordinary walking rules, at strength 1 |
| Low | Six smaller ones | See the [list](../../docs/forms-changelog.md) |

The comparison after these repairs: <!-- val simulation repairs.demonstrations -->715<!-- /val --> demonstrations keep their numbers at five strengths, 6,712 random pairs of tricks too, and all 1,426 saved copies now do what their originals do.

**We stopped here.** The number of faults did not fall from round to round: 12, 18, 20, 22, 13 (cut short), 15. So more are probably left, most likely where several unusual settings meet: other strengths, worlds at another speed, and loose things.

## Texts, keys and levels

| Fault | Repair |
| --- | --- |
| 36 instructions named the wrong key: E and F swapped, or P, which stops the simulation, instead of the game's own pause key O | Corrected. A test compares the keys in all cards, tips and signs with the keys their rules listen to |
| The tip of one puzzle did not solve it | New tip, new stored solution |
| The air race could never give a medal, and the first run counted as "glitchless" | The kind of run is worked out correctly |
| The only instruction of the air race hung behind its goal | Moved to the start |
| "u/s" was never explained | Explained where the number stands |
| The guide for repeating the experiments named a file that a fresh copy does not have | Corrected |

## Compared with the plan

| Promised | Found | Now |
| --- | --- | --- |
| Every researched trick is in the game | Some are not, and the README said the opposite | The README names how many are missing |
| Splits, race against the demonstration, warning when an old recording plays differently | Missing | Added |
| A switch for the cause of a trick in its practice room | Only a switch for the whole trick | Added |
| Records without teleport tricks | Some teleport tricks were let through | Marked by hand in the data |
| Help with jumping and steering in the air | Missing | Two settings; runs that use them do not count as records |
| Tests that everything can be stacked, that neutral values do nothing, and that known numbers fail where they should | Missing | [stacking.test.ts](../../tests/stacking.test.ts), [numbers.test.ts](../../tests/numbers.test.ts) |
| Training aids as data, walking rules of five more games, a tank, sequences in Trick Surf, a level for the speed parcel | Not built | Listed as differences in the [plan](../plan.md) |

## The interface

A sixth agent looked at the interface: storage, links between players, keys, drawing, sound, and use without a mouse. It worked with the real program parts and a stand-in for the browser. It found 15 faults and some smaller ones. Three other agents repaired them and wrote tests ([storage](../../tests/storage.test.ts), [keys and panels](../../tests/input.test.ts), [drawing](../../tests/scene.test.ts), [time](../../tests/session.test.ts), [modes](../../tests/modes.test.ts)). Most of these tests failed on the old program because of the fault itself. Some failed only because a button had another name, and the ones for modes were not tried on the old program.

| Weight | Fault | Now |
| --- | --- | --- |
| High | The page stayed empty when the browser forbids storage, or when one stored entry was broken | The game runs and says that nothing is kept |
| High | With full storage, a finished run was lost and checked again at every picture | The result shows, with the advice to save the recording as a file |
| High | Your own tricks from an earlier version were deleted without a word | They stay in the list with the reason why they do not work |
| High | A link from somebody else replaced your own trick when both had the same name | Both are kept |
| High | Panels and the finish dialog could not be used with the keyboard | Tab, Enter and Escape work, and the focus goes where it belongs |
| Medium | Changing keys went wrong in six ways | One key at a time, a taken key is swapped, "Original keys" brings all back |
| Medium | Rewinding was 3 to 12 times as fast as time, depending on the screen | 1.5 times on every screen |
| Medium | Every restart left about 13 MB of graphics memory behind in the playground | Freed (counted, not measured on a graphics card) |
| Medium | A link with a trick morphed into your own trick broke the stack panel | The link carries both |
| Medium | Broken links and old maps failed without a message | The reason is shown |
| Medium | A run in slow motion could win gold | It counts as "anything goes", without medal and record |
| Medium | Clock and speed were light text on a light sky | Dark background, contrast above 4.5 to 1 |
| Medium | Clicks fell through the edges of the menu | They no longer do |
| Medium | Many controls had no name for screen readers | All controls on all cards have one |
| Low | The wind went on in the menu and in hidden tabs | It stops |

**A second check of these repairs.** Another agent then tried to break the repaired interface. It put 40 of the old faults back, one at a time, to see whether the new tests notice, and found eleven more things:

| Weight | Fault | Now |
| --- | --- | --- |
| Medium | After "Remove" the button that had the focus was gone. The next Tab closed the panel and caught the mouse | Tab moves the focus as long as a panel is open |
| Medium | Keys 1 and 2 spoiled a recording that you watch, and Z a demonstration | They do nothing then, and say why |
| Medium | A recording with a fall back to a checkpoint could end wrong when watched, depending on the pictures per second | It ends as recorded at every rate tested, from 20 to 144 |
| Medium | A link that was cut off showed an empty message | It says that the link is not complete |
| Low | Four of the 40 old faults were noticed by no test | Each has one now |
| Low | A run could be shared although one of its tricks had been deleted | It is refused, with the reason |
| Low | A key stored twice, or Escape stored as a key, by an earlier version stayed | Put right at the start |
| Low | After one broken trick was deleted, one click deleted the next | It asks each time |
| Low | In puzzles, key B opened the list of all tricks | It does nothing there |
| Low | Two texts were out of date: a comment, and a line in the README | Corrected |

You can now also turn your view with the keyboard (J and K).

**A third check.** One more agent tried to break these repairs. It played 140 random games, and all of them ended as recorded when played again. It put 43 old faults back, and the tests caught 38. Two of the other five were gaps in the tests, two could not be noticed by a player, and one is caught by another test file. It found six smaller faults, all repaired, each with a test that failed before:

| Weight | Fault | Now |
| --- | --- | --- |
| Medium | Key N, the Build button and "Put down" still spoiled a recording or demonstration that you watch | They do nothing then, and say why |
| Medium | With a panel open at the goal the world went on. If you then fell, the result of the run disappeared | The world stands still at the end of a run |
| Low | A link to a run of more than half an hour was called damaged | It is called too long, and such a run cannot be shared or saved as a file |
| Low | Buttons that a recording refuses still left a new block of your own behind | Nothing is left behind |
| Low | A key pressed during a demonstration was played in the first moment of your own turn | It is forgotten |
| Low | After watching the first level, you started with the tricks that it hands out on the way | You start with those of the beginning. While repairing this we found the same after a fall back to a checkpoint |

Not solved: a saved recording with your own tricks plays only in a browser that has them. A link carries them along.

## Did the reviewers of the tricks see results?

They were told not to open any result of an experiment. Two wrote afterwards that a search had shown them more than they wanted: one saw a few lines of the experiment programs, the other a few lines of the first rival review. Neither file contains a result. We used their work.

## Limits

- All reviewers are AI agents of one kind and can share blind spots.
- That 45 of 45 findings held at least partly says that the reviewers were careful, not that they found everything. The later looks at the simulation prove the point: each found more than ten.
- Whether the game is fun, and whether the steering feels right, only a person can judge.
