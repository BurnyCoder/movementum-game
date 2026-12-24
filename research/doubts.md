# Open doubts about the research

Findings of the people and agents who turned the research into rows: places where a source, a number or our own reading looks wrong or cannot be confirmed. Rows built on them say so in their notes. Nothing here has been checked in the original games.

| Where | Doubt |
|---|---|
| Doom, straferunning at 50 | The research says 1,512 u/s. The simulation gives 1,107 u/s for SR40 and 1,222 u/s for SR50, so the research figure is probably wrong. |
| F-Zero GX, 9,990 km/h | It is a reset (you almost stop), not a speed cap. |
| Burnout, backwards boost | No text source names Burnout; the curve is fitted to the video the project started from. |
| Trackmania Sunrise, uber slide | No source for the cause. |
| Trackmania, gas in the air | Our row gives 869 and 550 km/h, the published values are 839 and 525. |
| GTA 3, mega jump | The byte scaling is known only from a quoted chat message. |
| Oblivion Remastered, Absorb Speed | The factor 1.35 only fits casts 33 to 40. |
| Skyrim, horse tilt | The cause is unresolved. |
| QuakeWorld Team Fortress, conc | The research entry says 975 at distance 100; the formula gives 950. |
| Team Fortress, pipe jump | 8 per damage point leaves out the factor for hitting yourself (0.6667 in Fortress Forever, 0.75 in QuakeWorld Team Fortress). |
| Half-Life, satchel | The entry has the button timing reversed for the current code. |
| Half-Life, train | The entry leaves out the push of the damage that comes on top. |
| Zelda: Tears of the Kingdom launches | No source supports the numbers in the research entry. |
| Wingsuit | The source is a study of gliding animals, not of people. |
| Elytra | The pull-up factor is 3.2 in one source and 3.5 in another; the row uses 3.2. |
| Satisfactory, tube cannon | The published constants do not explain the factor of 1.2 per entrance. The row is a model. |
| Pump foil | The model settles at 4.9 m/s, the source says 3.5. |
| Climb, snapped 8 ms strafes | The research says 751 u/s; the row gives 708, a separate port of the rule 709 to 731. |
| Climb, KZTimer prestrafe | The decay in the entry, 0.0045 per tick, should be about 0.00125. |
| Climb, "2.5 air stop" | It never applies when only A or D is held. |
| Climb, Momentum Mod versions | Trick Surf has not been part of the mod since 0.10.0. The changelog of 0.10.4 says nothing about caps or double ducks in the 1.6 rules, and the link to the changelog of 0.10.2 is missing. |
| Quake 3, blasts | The server grows the box of a player by one unit when it looks for blast targets. The rows leave this out. |
| 2D entries that are out of date | `sm-shinespark`, `hollow-knight-movement`, `platformer-forgiveness` and `dustforce-boosts`: the rows follow the sources, not these entries. |
| Echo strafe (own idea) | Not built: rules cannot read keys or views from the past. |
| Half-pipe pump (own idea) | Works, but gains little. |
| Speed parcel (own idea) | Gains no speed by design; it carries speed past an obstacle. |

## Rows whose own ranges were changed after a result was seen

`tm-uberbug` (lower bound), both red and roulette turbo pads, `tm20-wall-penalty`, `fzx-slide-charge`, `arma-trail`, `gta-kerb-boost`, `shield-trimp-tf2` (bound of the control), `trimp-fortress-forever` (bound of the control, after two mistakes in the row), `gauss-jump-half-life` (wrong column read), `overflow-hop` (28 to 32 became 22 to 29), `light-and-heavy-wild` (lower bound 13.5 to 12), `tailwind-turn` (bound of the control), the water rows of the basics (upper bound 0.85), `swing-set-gta4` (20 to 30 became 9 to 30), `base-cpm` (bound of the control), `hard-landing-slide-quake-3` (lower bound 16.5 to 16), `weird-jump-climb` (its hands), `backflip-soldat` (15.3 to 17.2 became 16.6 to 17.8), `grenade-boost-half-life-2` (bound of the control 8 to 8.05), and all ranges of the Fortress Forever concs, which were computed again after a mistake in the helper simulation. These ranges show that a row works as written. They are not independent predictions.

## What the forms still cannot express

The changelog of the forms ends with the list of missing sliders. Tricks that would need more than a slider, and are therefore missing or only approximated: cannons built from many pushed blocks (TNT and pearl cannons), wrapped coordinates (parallel universes), boosters that you shoot, wheels that turn on their own, blip, thrown things that something else removes, zones that forbid single keys, and rules on rails. `research/coverage.json` lists every research entry with its blocks, and the ones without.
