# Progress

Newest entry first. Times are in UTC.

## 2026-12-24, 23:50

**In plain words:** every puzzle now really needs its trick, 44 more tricks are in, and the simulation is faster. The programs for the experiments are written and tested with invented data. No experiment has been run yet.

| Step | State |
|---|---|
| Tricks: 725 blocks, 44 more than at the last entry | done |
| Puzzle shortcuts: the solver tried 102 wrong choices of blocks | done, none works |
| First run, courses, puzzles, editor, glitch finder | done |
| Experiment programs and statistics | written; checked on invented data with a known answer |
| Review of the rival explanations by agents that wrote no rows | in progress |
| Balance, playing every mode by hand | in progress |
| Experiments | open; none has been run |
| Paper, poster, final README and audit | open |

**What went wrong since the last entry**
- Seven wrong choices solved four puzzles. Gaps, walls and decoys were changed; the solver then found no more shortcuts. A miss is evidence, not proof.
- Portals sent you out backwards if you came from their back. The front is now the side you come from.
- Firefox on Linux without a graphics driver showed a blank page. Players now get an explanation, and the automatic check runs Firefox with a virtual screen.
- The glitch finder searched on levels whose named pieces, such as boosters, had no rules yet. An automatic review comment found it.
- Trial runs showed that experiment 3 would take far longer than planned. Part of that was waste: settings were rebuilt about eight times per tick, and pieces that never move were visited every tick. After the repairs, and with belts instead of moving platforms on the course, 15 workers manage about 1,200 runs of five seconds per second. All stored runs still give identical results.

## 2026-12-24, 22:15

**In plain words:** the game now has everything it was planned to have except polish: a guided first run, 17 timed courses, 24 puzzles, a map editor and a bot that looks for new glitches. No experiment has been run yet.

| Step | State |
|---|---|
| Rows for all researched tricks and my own ideas (681 blocks without the test ones) | done; doubts are listed per trick on its card |
| First run, 17 courses, 24 puzzles, each with a run by the search bot that finishes it | done |
| Morph, family view, share links, rewind, ghosts, medals, replay files, map editor, glitch finder | done |
| Looking for puzzle shortcuts, balance, playing every mode by hand | in progress |
| Experiments | open; none has been run |
| Paper, poster, final README and audit | open |

**What went wrong since the last entry**
- Two opposite walls touched in the same tick stopped the body dead, and at the seam between two pieces it hit an invisible edge. Both were faults of the collision code, found while trying the ideas. They are fixed and tested.
- Crouch was on Ctrl. Ctrl+W closes the browser tab, so crouching while walking forward could end the game. It is now C or X.
- Two puzzles could not be solved by the search bot in 40 minutes. One needed more speed than its start allowed, the other a jump at the limit of what the bot can do. Both were given new measurements, and a run now solves each.
- The glitch finder first called any steady engine a "loop". It now needs at least two rules, each of which stops the growth when it is taken away.

## 2026-12-24, 20:40

**In plain words:** you can already walk, bunny-hop, surf, back-hop and rocket-jump in a small sandbox at <https://burnycoder.github.io/movementum-game/>, and turn every rule with sliders. Most tricks are still only text in `research/`; they are being turned into playable rows now.

| Step | State |
|---|---|
| Research imported, reviews written | done |
| Twelve forms with sliders, simulation, rows, sandbox, practice rooms | done, first version |
| Each form proven with a real case (signed speed, car, kart, plane, ball, 2D runner, rope, rail, ladder, water, portal, squeezed launch, void clip) | done |
| Preregistration | written, under review |
| About 500 drafted rows, 107 web finds, 32 own ideas as playable rows | in progress |
| Morph, family view, share links, search bot, rewind | open |
| First run, speedrun courses, puzzles, editor, glitch finder | open |
| Experiments | open; none has been run |
| Paper, poster, final README and audit | open |

**What went wrong so far**
- A slider of the blast form was called `strength`, like the shared slider of every rule. A rocket jump went 1,954 m high. It is now called `damage`, and a test forbids such double names.
- The default walking rules capped *all* speed gained in the air, also speed from other tricks. Every trick had to switch the cap off. It now limits only the air steering itself.
- Failed search directions of "move to a place" were not undone. Void clipping needs exactly that, except for the last direction.
- TASVideos looked like a good public list for experiment 1, but its rules ask AI tools to stay away, so other lists are used.
