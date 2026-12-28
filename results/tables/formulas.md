| Form | Formula |
| --- | --- |
| Pull toward a speed | gap = limit - measured speed; change = min(largest, (base + share × gap + drag × gap²) × time), at most reach × gap; base and share differ above and below the limit |
| Kick | for each direction: new = clamp(keep × old + add, floor, ceiling) |
| Turn | goal = blend of your motion and the new direction; move toward it by at most the largest change |
| Memory | value = clamp(keep × value + add + (fill - leak - leakShare × value) × time, smallest, largest) |
| Blast | push = direction × min(largest, damage(distance) × push per point × size factor) × after |
| Spring and push-out | stretch = distance - rest; force = stiffness × stretch to the power of `power` - damping × speed, or speed = share × stretch / time |
| Carried along | for each direction: change = share × min(cap, giver's speed - already × your speed) |
| Ground check | standing = floor within the probe, slope not too steep, not moving away faster than the lift-off speed |
| Hit response | v = v - bounce × (part into the surface); then part of the lost speed is given back along the surface |
| Action | enter on an event; while active other rules are scaled, your shape changes and standing may be forced |
| Clock and number grid | substeps = max(fixed, floor(travel / largest travel) + 1); stored = round(value / grid) × grid |
| Move to a place | position = target + offset, or the first free spot of a search; v = keep × v, turned with the exit |
