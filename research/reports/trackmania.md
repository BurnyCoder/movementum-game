# Trackmania family: depth report

**Main result.** Uberbug, nosebug, nose slide and bugslide are one mechanism: the "donut" pull. It is a force that is too stiff for its time step, applied from an anchor placed one substep earlier. One explicit Euler step overshoots; the same law integrated finely never launches.

**Labels.** CODE = read by me in a community reimplementation. DOCUMENTED = the page says so (wiki pages were read through a summarising fetcher). MEASURED = my script. MODEL = my inference.

**Provenance.** The repos are reverse-engineered. tmuf_physics is AGPL-3.0 and gearbox is GPL-3.0, so use them for behaviour and do not copy code. I wrote no files.

## A. Corrections by id

- **tm-uberbug**
  - The wiki says the body must hit. CODE says the opposite: a body contact, or a wheel contact steeper than 45° sideways, cancels the pull (`circular_burnout_forces` in tmuf_physics; same test in ForeverValidator `scene_vehicle_car_handling.cpp`).
  - The hit must be a wheel on a near-vertical face in front of the leading front wheel. Recorded car-space normal is about (−0.55, 0.22–0.36, −0.77) (DOCUMENTED, internals).
  - Wheel spin is not an ingredient. No force reads wheel angular speed (CODE).
- **tm-nosebug**
  - Break-even at 391 km/h and the 432–440 gap follow from the pull law alone (section D). The gap no longer needs the "inference" label.
- **tm-nose-slide**
  - The +0.07 km/h per tick from the front suspension is DOCUMENTED on the Noseboost page. Restore it. In my model it is what carries the car across the 432–440 gap.
- **tm-bugslide**
  - The pull's tangential target is 30 **km/h** (8.33 m/s), not 30 m/s. CODE divides the curve by 3.6 (`M6GetLateralSpeedFromBurnoutRadius`). It also fits the recorded path better: 301.18 predicted against 301.29 recorded, versus 301.70 with 30 m/s.
- **tm-speedslide**
  - The unknown target ratio is 1. Quality = (demand − cap)/cap, and 1 is optimal (DOCUMENTED, TM-AlgoCrack and wiki). The code default is also 1.0.
- **tm-core, front-left wheel rule**
  - With the front-left wheel airborne, the car gets **road** values, not the last surface it touched. Each substep resets the wheel's material to Concrete (CODE in tmuf_physics and ForeverValidator; wiki agrees; the internals page is wrong).
- **tm-iceslide and wet wheels (TM2020)**
  - Icy level can fade only down to a floor set by current wetness, so wet tyres stay icy until they dry. Being in water clears the floor (CODE, gearbox `effects.rs`).
  - Drying needs at least 3 touching wheels on a drying surface; the wiki says 4. Braking also dries tyres on materials that allow it (CODE, `surface.rs`).
- **tm-wallbang**
  - A body hit removes half of the normal speed plus a tangential part capped at 0.8× the normal part (0.4 on metal).
  - One 8° contact keeps 93.7 % of speed (MEASURED). The wiki's glancing test kept 93.6 %, but its angle is not given.
- **tms-uber-slide**
  - Still unsupported by any engine source.

## B. The ordered 10 ms tick (TMNF/TMUF, CODE)

Source: `sim.c`, `dyna.c`, `car.c`, `car_forces.c`, `car_models.c`.

1. Substep count n = trunc((|v| + |ω|)·0.01/0.3) + 1. It is fixed for the whole tick, before any kick. One rad/s counts like one m/s.
2. Each substep then runs:
   - **a. Clear forces.** Apply gravity (30 grounded, 25 airborne) and airborne damping.
   - **b. Car forces, in order:**
     1. fake bump contacts
     2. wheel visuals, suspension damper, gears, steering slew
     3. coast drag and side-contact drag
     4. clamp to 1000 km/h
     5. car-wide surface from wheel 0
     6. slope factor
     7. handling model (donut, or tyre force plus engine)
     8. air control
     9. turbo
     10. clear wheel contact flags and reset materials to Concrete
   - **c. Integrate.** Position uses the old velocity, then velocity += force·dt.
   - **d. Detect contacts.** Resolve them one after another; each sees the velocity left by the previous one.
     - Wheel on ground removes 20 % of approach speed.
     - Steep wheel or body contact removes 50 %.
     - The last contact on a wheel decides its ground flag.
   - **e. Position push-out only.**

**Timing consequence.** Contact flags written in (d) are read once, in the next substep's (b). The 1000 km/h clamp runs before the pull, so one substep can exceed it.

**Survives substeps:** per-wheel slipping flag, damper compression, donut centre/direction/timers, last slip tick, turbo timer, gear state, air spin memory, current steering.

**TM2020 differences (CODE, gearbox):**
- A wheel's ground flag is an OR over contacts, and normals are summed. A single stray contact cannot flip it as in TMNF.
- The same donut state machine exists, but it is blocked on ice-type materials and by icy tyres.

## C. Hidden state and timing

1. **Order is entry, then hit, then pull, across two substeps.**
   - The anchor is placed perpendicular to the current velocity, 5.27 m away.
   - If the hit comes before entry, the anchor is re-placed and outward speed is about 2.5 m/s, so nothing happens (MEASURED: 260 → 260 km/h).
   - At 324 km/h the usable window is therefore one 3.3 ms substep.
2. **Entry gate measures only nose-direction speed** (11–75 km/h). This fixes a slip-angle window (MEASURED):

   | Speed (km/h) | Slip window | Width |
   |---|---|---|
   | 200 | 68.0–86.9° | 18.9° |
   | 300 | 75.5–87.9° | 12.4° |
   | 500 | 81.4–88.8° | 7.4° |
   | 800 | 84.6–89.2° | 4.6° |

3. **Why nosebugs chain and flat bugslides do not** (MODEL).
   - In a flat bugslide the kick points along the nose, adding 9–47 km/h of forward speed at 250–400 km/h (MEASURED). That pushes the car out of the entry gate. The wiki reports a donut only every 40–60 ms and about 100 km/h forward after a pull.
   - On the nose, the forward axis is vertical, so the horizontal kick does not touch the gate. The pull repeats every second substep, or 2–5 times per tick.
4. **Direction out.**
   - The car leaves toward the anchor, which is ahead of the nose when slip is near 90°.
   - My model gives a 75–87° turn from the post-hit path for strong ubers. The published A01 path turns roughly 90°.
5. **Why it looks chaotic.**
   - Each 1 m/s of outward speed changes the pull by 22 %.
   - Going from 3 to 4 contacts roughly doubles it.
   - Best results sit near the 45° cutoff, where the pull is cancelled outright.
   - Triangle joints add contacts, which plausibly explains why joints work better (MODEL).
6. **Typical figures (DOCUMENTED).**
   - Recorded cases: 384 → 281 → about 1120 km/h, 212 → about 1000 (capped), 276 → 696, 222 → 545.
   - Lowest TAS setups are 201 and 216 km/h; 250–270 is considered controllable.
7. **Brake starts slides through a latch (CODE).** If brake demand exceeds its cap, all wheels are marked slipping, and slipping wheels get lower side grip, lower still while braking.
   - MODEL: the wiki's 191 km/h could be where brake demand crosses its cap. Below it, a neoslide would have to overshoot sideways grip instead.
8. **Speedslide pays from a meter, not from the force.** The bonus reads sideways speed. The real tyre force separately depends on suspension compression (CODE). Landing or unloading should therefore change the cost without changing the bonus (MODEL).
9. **TM2020 acceleration penalty (CODE).**
   - It is an engine-scaling timer. Impact speed adds duration, up to a limit.
   - A similar timer exists for fresh wheel impacts, consistent with rough landings triggering it.
10. **TM2020 gears (CODE).** Target rpm uses total horizontal speed if any wheel is on ice-type material, otherwise forward speed only. Leaving ice while sideways should drop the rpm target.

## D. Minimal models

### Donut pull (point mass)

- Entry: anchor at R = 5.266 m, perpendicular to v. Next substep, with h = 0.01/n:
- E = (r − R) + 0.2·v_out
- K = (v_t²/r)·e^E·h
- new radial speed = K − v_out (toward the anchor)
- new tangential speed = v_t − 2(v_t − 8.33)h

**Against published figures (MEASURED vs DOCUMENTED):**

| Quantity | Model | Published |
|---|---|---|
| A01 pull, E and exit speed | 0.900, 301.18 | 0.899, 301.29 |
| Loss at 350 km/h, per tick | −2.36 | about −2.3 |
| Loss at 380 | −1.06 | about −1 |
| Break-even | 393 | 391 |
| Gap | 432–439.8 | 432–440 |
| Median kick, 400s / 500s / 600s / 700s / 800s | 1.5 / 8.5 / 26 / 65 / 123 | 2.6 / 7.4 / 24 / 56 / 108 |
| Ka_ky uber | 310 m/s | 311 m/s |
| A12 uber | 536 km/h | 545 km/h |

**Ablations (MEASURED):**

| Change | Nosebug | Ka_ky uber (260 before the pull) |
|---|---|---|
| Full | gains from 393 | 1115 km/h |
| No radial-speed term | always loses | 257 |
| No stretch term | gains from 394 | 952 |
| Linear instead of exponential | not run | 248 |
| Substeps fixed at 4 | gap disappears | not run |
| No tangential drag | gains from 266 | not run |
| Same law, 2 / 5 / 50 micro-steps | at 600 km/h, 16+ substeps per tick lose | 556 / 285 / 245 |

**Necessary ingredients:** the radial-speed exponent and the coarse explicit step. The stretch term is nearly irrelevant.

**Where it fails:**
- From 400 km/h it stalls near 431–441. Adding the suspension push gets it through, reaching 990 km/h in 1.1 s. Good noseboosts take about 0.5 s.
- The wiki's validator test gained about 65 km/h in 0.7 s; my model gains 36–40.
- It ignores spin, repeated contacts and nose balance.

### Uber hit model

- Each contact removes 20 % of normal speed, so k contacts remove f = 1 − 0.8^k.
- v_out is roughly f·V·|n_x|·|n_z|, largest just inside the 45° cutoff.
- Minimum speed for a net gain: 266 km/h (2 contacts), 211 (3), 198 (4), 173 (8). This is close to the 201 and 216 setups, but k was free, so it is consistency and not proof.
- It is too generous: 65 % of random hits at 300 km/h gain. It assumes entry has already happened and ignores rotation and body contact.

### Speedslide

| Surface, speed | Full-bonus sideways speed | Angle | Engine gain (m/s²) |
|---|---|---|---|
| Road, 250 | 7.1 m/s | 5.9° | +3.0 |
| Road, 402 | 6.0 | 3.1° | +4.5 |
| Road, 600 | 5.5 | 1.9° | +4.5 |
| Dirt, 250 | 1.8 | 1.5° | +2.7 |
| Grass, 250 | 1.1 | 0.9° | +1.2 |

- **Failure:** nominal side grip on road at 402 km/h is about 240 m/s² in total. Net gain needs less than 84. The missing reduction (slipping scale × suspension factor) is in the game packs, so I cannot reproduce the net gain.

### Landing on the body

- Horizontal loss is about 0.4× fall speed for one contact, up to 0.8× for many. A 20 m/s fall costs 29–58 km/h, whatever the forward speed.
- This omits rotation.

## E. General chains with sliders

Original values first. Useful ranges are my proposals (MODEL).

**1. Anchor launch** (uber, nosebug, bugslide)
- Links: entry gate → anchor placed sideways → drift or hit adds outward speed → exponential pull in one step → payout toward the anchor.
- Normally limited by the abort tests and by small steps.
- Sliders:
  - anchor distance 5.27 m (2–12)
  - radial gain 0.2 per m/s (0–0.4)
  - stretch gain 1 per m
  - steps per second 100–1000, set by travel 0.3 m
  - gate speed 3–20.83 m/s
  - gate axis (nose, up, side)
  - steepness cutoff 0.707
  - output cap 1000 km/h
- Break-even scales roughly as √(R/(gain·h)). With gain 0.1 it moves to 640 km/h; with 0.4 to 208 km/h.
- Person: a grapple hook thrown sideways, then a wall kick. Ball: a tether gated by speed along one axis. Plane: a banked turn whose centre pulls exponentially, hit by a gust.

**2. Meter-paid thrust** (speedslide)
- Links: sideways demand → ratio to grip → thrust blend.
- Sliders: grip 80 → 55, surface factor 1/0.25/0.15, target ratio 1, slide thrust 10, normal thrust steps 16/11/7/5.5/1.
- Person: strafing past shoe grip switches to a constant push. Ball: spin mismatch pays. Plane: sideslip pays.

**3. Repeated contact** (seams, triangle joints, rammstein)
- Links: many patches → each takes a share → total 1 − share^k.
- Sliders: share kept 0.8 (ground) or 0.5 (steep), patch count 1–11, push point (contact or centre height).
- Works unchanged for any body.

**4. Grip shield** (bugslide)
- Links: restart a timer → grip falls to 1 % → recovers in 500 ms → restart before recovery.
- Sliders: floor 0.01, recovery 500 ms, exit 150 ms, restart condition.
- Person: re-triggered slide. Plane: re-triggered stall.

**5. Stored surface** (icy, wet)
- Links: touch → level rises → fades by separate ground, air and slow timers → scales another rule's grip. One level can hold another up.
- Sliders: rise, three fade times, minimum grip, coupling on/off. Original values are in packs.

**6. One foot decides** (front-left wheel)
- Links: one contact supplies the whole body's surface; no contact falls back to a default.
- Sliders: which contact, default surface, averaging on/off.

**7. Skip** (water)
- TMNF bounce depends on horizontal speed divided by fall speed. Code default gate is 200 km/h horizontal.
- TM2020 adds lift that depends on speed, fall speed and heading × (gas − brake) (CODE).
- Sliders: gate speed, bounce curve, heading lift.

**8. Spin memory** (air control)
- Counter-steer damping ×3, brake cancels one pitch direction, 30 s window.

## F. New techniques or combinations

All untested in game.

- **Lifted-wheel road engine:** keep the front-left wheel off grass or dirt to get full road engine and top speed. Grip stays per wheel. (CODE rule, MODEL use)
- **Frozen-wet tyres (TM2020):** take wet tyres onto ice to hold the icy level up afterwards. (CODE)
- **Brake-drying (TM2020):** brake on a drying material to shed wetness faster. (CODE)
- **Wet sideways thrust (TM2020):** with wet tyres, sideways speed gives forward force whichever way the car slides. This is a likely cause of the old water wiggle. (CODE force, MODEL link)
- **Pedal-steered water skip (TM2020):** gas or brake at impact changes lift while no wheel touches. (CODE)
- **Spin-shifted gap:** because spin counts toward substeps, extra rotation moves the nosebug gap lower by about 3.6 km/h per rad/s. (MODEL)

## G. Still unknown

- **TM2020 numbers** for icy, wet, reactor, turbo, water and penalty: stored in game packs, which I did not open.
- **Bobsleigh and ice wiggle causes.** Gearbox blocks the slide bonus on ice-type materials. That may be the 2022–23 patch, but nothing dates it.
- **Stadium slipping grip and suspension-grip curve:** in packs. They block a full speedslide model.
- **Random landing bug:** the wiki reports it could not be reproduced in ForeverValidator. Flat clean landings lost at most about 7 %.
- **Nose "balance", neoslide mechanism, noslide:** no source gives a cause.
- **Wood:** gearbox has a thrust-by-alignment curve per material, but I could not tie it to wood.
- **TM2 and Sunrise:** no engine source found.
- **Uber hit counts:** no published contact count per hit, so my k stays a guess.

## H. Sources

- https://github.com/Teero888/tmuf_physics (`src/reference/`)
- https://github.com/Skycrafter-dev/ForeverValidator (`src/engine/scene/`)
- https://github.com/Skycrafter-dev/ForeverProof (`docs/uber-model.md`, A01 path data)
- https://github.com/cheatoskar/trackmania-internals (`physics/`)
- https://github.com/Mergemat/gearbox (`packages/engine/src/vehicle/`)
- https://github.com/TomashuTTTT7/TM-AlgoCrack (`cracks/`)
- https://github.com/adonis-singh/TMNF-C (`src/vehicle_model6.h`)
- https://www.trackmania.wiki/wiki/ pages: Uberbug, Nosebug, Noseboost, Bugslide, Speedslide, Neoslide, Noslide, Wallbang, Wet_wheels, Icy_tires, Iceslide, Wiggle, Bobsleigh, Water, Landing_bug, Acceleration_Penalty, Physics, Surfaces
