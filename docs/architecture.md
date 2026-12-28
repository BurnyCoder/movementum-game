# How the game is built

For people who want to read or change the code. To write tricks you need no code: see [writing-rows.md](writing-rows.md).

## The idea in one picture

```mermaid
flowchart TB
  subgraph data["data/ (every name lives here)"]
    T["tricks/*.json<br/>rules with slider values"]
    B["bodies, world pieces, levels"]
  end
  subgraph rows["src/rows"]
    R["registry.ts<br/>stack: which blocks, in which order,<br/>with which slider changes;<br/>names of tricks and games end here"]
    C["compile.ts<br/>turns words and formulas into functions"]
  end
  subgraph sim["src/forms and src/sim (know no game)"]
    S["schedule.ts<br/>one tick: 17 moments in order"]
    F["one file per form<br/>pull, kick, turn, memory, ..."]
    M["move.ts, collide.ts, brush.ts<br/>sweeps, contacts, being stuck"]
  end
  subgraph out["What you see"]
    G["src/game/session.ts<br/>rewind, replays, ghosts"]
    V["src/render, src/ui"]
    X["src/finder<br/>bot and glitch search"]
  end
  T --> R --> C --> S
  B --> R
  S <--> F
  S <--> M
  S --> G --> V
  S --> X
```

## One tick

`step(program, world, input)` in [schedule.ts](../src/sim/schedule.ts) is the whole simulation. It changes the world by one tick (1/120 s unless a block sets another rate) and depends on nothing else: no clock, no outside randomness, no screen. Rules that need chance read a generator that is part of the world.

1. Moving pieces and thrown things advance. Fuses that end put a blast into the world.
2. Loose objects run their own rules.
3. The player's rules run through 17 named moments:

```mermaid
flowchart LR
  a[input] --> b[timers] --> c[blast] --> d[stuck] --> e[ground] --> f[jump] --> g[state] --> h[friction] --> i[accelerate] --> j[force] --> k[before move] --> l["move ⇄ hit"] --> m[after move] --> n[late force] --> o[landing] --> p[end]
```

Each form has a natural moment, and a rule can pick another one, because the *order* is what makes many glitches work. A rule that listens to an event (`"when": "land"`) runs at once when the event is raised. At most 300 events may be raised per body and tick, so a loop cannot hang the game.

Some rules are not actions but settings: ground check, hit response and clock. When the simulation asks "how far below the feet does the ground count?", the last rule in the stack that sets this slider answers ([settings.ts](../src/forms/settings.ts)). Two sliders of the clock (`moving` and `world`) multiply instead, and a strength between 0 and 1 blends.

## Collision

Pieces are convex blocks. A body is an upright box. [collide.ts](../src/sim/collide.ts) sweeps the box through the world and finds the first contact; up to five contacts are handled per step, with a rule for the crease between two surfaces. This is the scheme of [Quake III's slide move](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_slidemove.c), written anew. A block can switch to checking only the end point of a step, as many games do; then fast bodies can pass through thin walls.

Being inside a solid is a normal state here, not an error. The world then knows how deep you are, the shortest way out and for how long. The form `spring` with the target `overlap` decides what happens: pushed out gently, or shot out.

## Same result everywhere

The same inputs give the same run, bit by bit, in every browser and in Node.js. The language standard leaves the last digits of functions such as `Math.sin` open, so [dmath.ts](../src/sim/dmath.ts) has its own versions, and a lint rule forbids the built-in ones in the simulation. This has three uses: replays store inputs and settings but no positions, records are checked by running them again, and experiments can be repeated exactly. [check.html](https://burnycoder.github.io/movementum-game/check.html) tests your browser.

## Limits that keep it finite

Every amount that a rule computes is limited, and speed ends at 1,000,000 m/s. Reaching that limit is shown as "runaway" with the rule that did it.

## Where to find things

| Folder | What it does |
|---|---|
| [src/forms](../src/forms) | the twelve forms, their list of sliders ([vocabulary.ts](../src/forms/vocabulary.ts)), formulas and readings |
| [src/sim](../src/sim) | the tick, movement, collision, thrown things, replays, exact math |
| [src/rows](../src/rows) | checks and compiles rows; slider changes, morph between two tricks, nearest known trick, share links |
| [src/hands](../src/hands) | scripted hands: what a player does with keys and mouse, used by demos, aids and tests |
| [src/finder](../src/finder) | the search bot and the glitch finder ([MAP-Elites](https://arxiv.org/abs/1504.04909)) |
| [src/game](../src/game), [src/modes](../src/modes) | a running session with rewind and ghosts, keys, storage in the browser, training aids and helpers; first run, courses, puzzles, lab, editor |
| [src/render](../src/render), [src/ui](../src/ui) | picture and sound ([three.js](https://threejs.org/), Web Audio); interface ([Preact](https://preactjs.com/)) |
| [tools](../tools) | try a trick, build and solve levels, medals, search for shortcuts, write these reference pages |
| [experiments](../experiments), [analysis](../analysis) | the experiments and their statistics |

## How a new trick gets in

1. Write it in `data/tricks/<family>.json` with a demo and a control (the same demo with the cause set to its ordinary value).
2. `npx tsx tools/try.ts <family> <id> --trace` shows what happens.
3. `npm run docs`, then `npm run check`. The tests run every demo and every control, and look for names of games in the code (names of up to three letters and [everyday words](../tools/everyday-words.txt) are exempt).

If the forms cannot express it, a slider may be added to [vocabulary.ts](../src/forms/vocabulary.ts) if it has a value that does nothing and makes sense for at least two unrelated tricks. The changes are logged in [forms-changelog.md](forms-changelog.md).
