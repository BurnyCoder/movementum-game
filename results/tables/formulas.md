| Form | Formula |
| --- | --- |
| Pull toward a speed | gap = limit - measured speed; change = min(largest, (base + share x gap + drag x gap^2) x time), at most reach x gap; base and share differ above and below the limit |
| Kick | for each direction: new = clamp(keep x old + add, floor, ceiling) |
| Turn | goal = blend of your motion and the new direction; move toward it by at most the largest change |
| Memory | value = clamp(keep x value + add + (fill - leak - leakShare x value) x time, smallest, largest) |
| Blast | push = direction x min(largest, damage(distance) x push per point x size factor) x after |
| Spring and push-out | stretch = distance - rest; force = stiffness x stretch^power - damping x speed, or speed = share x stretch / time |
| Carried along | for each direction: change = share x min(cap, giver's speed - already x your speed) |
| Ground check | standing = floor within the probe, slope not too steep, not moving away faster than the lift-off speed |
| Hit response | v = v - bounce x (part into the surface); then part of the lost speed is given back along the surface |
| Action | enter on an event; while active other rules are scaled, your shape changes and standing may be forced |
| Clock and number grid | substeps = max(fixed, floor(travel / largest travel) + 1); stored = round(value / grid) x grid |
| Move to a place | position = target + offset, or the first free spot of a search; v = keep x v, turned with the exit |
