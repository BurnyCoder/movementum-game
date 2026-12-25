# Movementum

**Play it:** <https://burnycoder.github.io/movementum-game/> (keyboard and mouse, desktop browser)

Movementum is a game about moving fast. You can run, jump and surf, but also bunny-hop, hop backwards at absurd speed, ride rocket blasts and be shot out of walls that squeeze you.

None of these tricks is programmed one by one. Each is a handful of numbers in twelve general rules, such as "pull toward a speed", "kick" or "push out of a solid". You can open any trick, drag its numbers, mix it with others, and find out what happens. For example, the speed cap of one game and its most famous speed glitch are the *same* rule; only the direction of its push differs by 180 degrees.

We also use it for research. Can so few rules describe tricks they were not made for? Which tricks strengthen each other? What we will measure, and what would prove us wrong, is written down in advance in the [preregistration](reports/preregistration.md).

> **Status (2026-12-25):** playable from start to end: a first run, a sandbox with a map editor, 17 timed courses, 24 puzzles, a practice room per trick and a bot that searches for new glitches. 29 tricks were [compared with separately written versions](results/validation/compare.json) of the published rules: 12 agreed within 1% at the first try, 23 after corrections on both sides. **No experiment has been run yet.** See [progress](reports/progress.md) and the [plan](reports/plan.md).

## How it works

```mermaid
flowchart LR
  A["Trick as data<br/>data/tricks/*.json"] -->|names removed| B["Compiler<br/>src/rows"]
  F["12 general forms<br/>src/forms"] --> B
  B --> C["Simulation, 120 ticks per second<br/>src/sim"]
  I["Your keys, or a bot"] --> C
  C --> D["Picture, sound, graphs<br/>src/render, src/ui"]
  C --> E["Tests: every trick must work,<br/>and its control must not"]
```

The simulation never learns the name of a trick or game, so it cannot treat one specially. An automatic check looks for such names in the code.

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

All sliders are listed in [src/forms/vocabulary.ts](src/forms/vocabulary.ts). How to write your own trick: [docs/writing-rows.md](docs/writing-rows.md).

## Controls

WASD move, mouse looks, Space jumps, C crouches, Shift sprints, left mouse button fires. **Tab** your tricks, **B** catalogue, **G** graphs, **H** glitch finder, **N** build, **R** restart, **Z** rewind, **P** pause, **[** and **]** slower and faster time, **1** save a place, **2** return to it.

**Training aids** (in Settings) work for every mix of tricks, because the game copies itself and plays a moment ahead: which way to look for the most speed, where you will land, bars for charge and fuses, and how early or late you jumped. **Famous glitches** on the menu opens a practice room for each of 43 games.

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

Every run that ships with the game must end in the same state, down to the last bit, in Chromium, Firefox and WebKit. Try your own browser on [this page](https://burnycoder.github.io/movementum-game/check.html).

Test one trick from the command line: `npx tsx tools/try.ts essentials back-hop --trace`.

## What is where

| Folder | Content |
|---|---|
| `src/` | the forms, the simulation, drawing and interface |
| `data/` | tricks, bodies, world pieces and levels; the only place with names of games and glitches |
| `research/` | what is known about each trick, with sources and the verdict of a separate check |
| `docs/` | [architecture](docs/architecture.md), [all forms and sliders](docs/forms.md), [all tricks](docs/catalogue.md), [changes to the forms](docs/forms-changelog.md) |
| `experiments/`, `analysis/`, `results/` | the programs of the experiments, their statistics and their raw results |
| `reports/` | [literature](reports/literature-review.md), [state of the art](reports/state-of-the-art-review.md) and [methods](reports/standardized-methods-review.md) reviews, [preregistration](reports/preregistration.md), [plan](reports/plan.md), [progress](reports/progress.md) |
| `tests/`, `tools/` | checks and helpers |

Built with [TypeScript](https://www.typescriptlang.org/), [three.js](https://threejs.org/), [Preact](https://preactjs.com/), [Vite](https://vite.dev/) and [Vitest](https://vitest.dev/).

## Sources

The rules were written anew from published source code, decompilations, guides and measurements; every trick lists its own. The main ones are [Quake](https://github.com/id-Software/Quake), [Quake III Arena](https://github.com/id-Software/Quake-III-Arena), [Half-Life](https://github.com/ValveSoftware/halflife), the [Source SDK](https://github.com/ValveSoftware/source-sdk-2013), [Super Mario 64](https://github.com/n64decomp/sm64) and [Celeste](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs). Related work is discussed in the [literature review](reports/literature-review.md).

## Next steps

- [x] all researched tricks as playable rows
- [x] morph between two tricks, compare one trick across games, share links
- [x] first run, speedrun courses, puzzles, level editor, glitch finder
- [x] shortcuts in puzzles closed, as far as the search bot finds them
- [ ] experiments, then the paper

Game names only say where a trick comes from. This project is not affiliated with any of the games and contains none of their code, maps, music or art. MIT licence.
