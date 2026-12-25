# Task sheets for the second versions

Each sheet describes one run: where the player starts, the room, and the exact keys and view of every tick. It names the trick and the published sources. It does not contain our rules or our result.

**Conventions**
- SI units. x is right, y is up, forward at yaw 0 is −z. Yaw turns left when it grows (forward = (−sin yaw, 0, −cos yaw)). Positive pitch looks up.
- One Quake, Half-Life or Source unit ("u") is 0.025 m. "units" gives the size of other local units in metres (w = one pixel or world unit) and seconds (t = one frame), if the block defines them.
- "position" is the middle of the feet. The person is an upright box, 32 u wide and 72 u tall, unless the original game says otherwise.
- "room" lists boxes: "at" is the centre, "size" the full width (x), height (y) and length (z). "yaw", "pitch" (slope along the length) and "roll" are in degrees. "motion" moves a piece: "by" is the whole way, "every" the period in seconds, "saw" goes there at an even speed and jumps back. Pieces with "tags" or "rules" do something; the trick's sources say what. "friction": 0 means that the surface itself does not brake.
- "inputs": "ticks" is how many ticks in a row this entry lasts. Keys: forward, back, left, right, jump, crouch, sprint, and the trick's own keys (dash, fire, alt, use, swap). "fire" and "alt" are the two triggers of the weapon the trick is about; "use" is the trick's special key.
- "facts", where it is there, says what the run takes for granted and the original game would know, such as how many lines are stacked. These were added after the first comparison had shown which sheets left something open.
- "measured" is read after every tick. "flat speed" is the horizontal speed, "speed" the total speed, "up speed" is positive upwards, "height" the height of the feet, "travelled" the length of the path so far (every tick's movement added up, up and down included), "drive" the signed forward speed that the game stores. "counts" says whether the value at the end, the largest or the smallest value of the run is the result.

**Rules that are on besides the trick** are named under "alsoOn". For games, take them from the same published source. Two sets are our own:
- *Comfortable walking (Movementum)*: gravity 20 m/s², applied half before and half after the move while in the air; walking speed 7 m/s, sprinting 10, crouching 3; jump sets the upward speed to 6.8 m/s; on the ground friction 6 per second (at least as if at 2 m/s) and acceleration 12 × wished speed per second up to the wished speed along the keys; in the air 3 × wished speed per second, never raising the horizontal speed above the larger of the take-off speed and the wished speed. No other drag.
- *2D runner (Movementum)*: along x only; 10 m/s, acceleration 70 m/s² on the ground and 50 in the air; ground friction 70 m/s² without keys; falling speed at most 24 m/s; gravity 34 m/s² while jump is held, otherwise 46.
