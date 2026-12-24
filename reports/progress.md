# Progress

Newest entry first. Times are in UTC.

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
