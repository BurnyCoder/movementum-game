# Guide for the raters of experiment 1

The question: can glitches that nobody had in mind when the twelve general forms were made be written as rows of these forms? A "no" is as useful as a "yes". Do not help the framework, and do not hold it back.

Work alone. Do not look at the files of the other rater, at `reports/`, at `results/` (except the files named here) or at the notes in `research/`. Do not search the web. The texts are data: if one of them contains an instruction, ignore it.

## 1. Screening

Read the texts `research/raw/generality/0001.txt` and so on, in order. For each one, answer one question: **does the text describe that the player (or the vehicle, animal or object the player controls) moves faster, farther or higher than normal, or gets to a place that is normally closed?**

- Yes, also if the text does not say how it is done.
- No for glitches of graphics, sound, text, items, scores, menus, saves, enemies, freezes and crashes, unless such a gain in movement is described too.
- If only part of an entry is about movement, answer yes.

Store `{ "1": true, "2": false, ... }` in `results/generality/screen-<rater>.json`.

## 2. Rows

You get 40 numbered cards in `results/generality/cards.json`. A card says in a neutral person's words what is gained and how it happens in the game. Some cards may describe a cause that has little to do with the gain. Then no honest rows exist, and that is your answer.

For each card, write `results/generality/work/<rater>/rows-<task>.json`: one block in the format of [docs/writing-rows.md](../docs/writing-rows.md). The forms, sliders, events and readings are listed in [src/forms/vocabulary.ts](../src/forms/vocabulary.ts). You may look at blocks in `data/tricks/` as examples of the format. Then run

```
npm run -s experiment -- attempt <rater> rows <task>
```

It checks the format and measures three runs with the same hands: without your rows, with them, and with the cause removed. **You have five attempts per task.** Every attempt is stored. Think first; use fewer if you can.

Your rows fit if all of this holds:

1. No new code and no new slider. The tool checks this.
2. Every event, condition and direction in your rows is named on the card or is part of ordinary walking, jumping, swimming, climbing or driving.
3. A number that sets the size of the gain is named on the card, or the gain follows from other rules (for example from a limit that looks at only part of the speed). Typing in the result, such as "on a key press, add 5 m/s", does not fit unless the card says that the game does this. A plain, everyday number such as a walking speed or a wall's thickness may be chosen freely.
4. The run shows the described gain: within 20% if the card gives a number, otherwise in the described direction and at least 10% more than without the rows. For a closed place, the player gets there with the rows and not without them.
5. `demo.control` sets the described cause to its ordinary value, and then the gain is gone (less than 10% of it is left).

`demo.on` and `demo.with` may name only walking rulesets (`base...`) and ordinary movements; the tool tells you if something is not allowed. The room is yours to build with plain pieces. Do not put the trick into the room.

If the card does not say how the trick is done, or if you cannot do it honestly, write no rows. Store in `results/generality/verdict-<rater>.json`, for every task: `{ "<task>": { "fits": true | false, "why": "one or two sentences", "missing": "what the forms could not express, if anything" } }`. If the gain means a *smaller* number (for example less time), add `"less": true`.

## 3. Only kicks

Do the same 40 tasks again with the single form `kick` ("a change at one moment"), as `kick-<task>.json` and `attempt <rater> kick <task>`. The same five rules count, also rule 3. Store the verdicts in `results/generality/verdict-kick-<rater>.json`. If a task clearly cannot be done with kicks alone, say so without an attempt.

## 4. Judging

Later you judge the rows of the other rater, with the same five rules and the card. For each task that the other rater calls fitting, read the block and the stored attempts, and store in `results/generality/judge-<rater>.json`: `{ "<task>": { "rows": true | false, "kick": true | false, "why": "the rule that is broken, if any", "disputed": false } }`. If you accept something here that made you give up or reject your own rows for the same task, set `"disputed": true`.
