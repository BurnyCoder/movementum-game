# Learnings from experiment 4

- **Choose the baseline that can win.** Hill climbing cannot do well on a score that rewards variety. Random search can, and it filled most of the map. The comparison with random search is the one to quote.
- **Know what your curves show by construction.** For the first 2,000 of 20,000 runs all three curves are alike, because all three methods start with random runs. We first read this as a finding. What counts is how soon they part afterwards: at 3,000 runs the map search led random search in <!-- val first.maps.ahead of random search after.3000 -->19<!-- /val --> of <!-- val first.maps.seeds -->20<!-- /val --> seeds.
- **Keep out faults of the simulation.** Mixes that reach the safety limit, or whose speed depends on the tick rate, are not entered. Without this rule the search collects numerical accidents, as [others have seen](https://arxiv.org/abs/1803.03453).
- **Variety is not speed.** Hill climbing found single runs that are about as fast; random search did not. For the game this suggests a map for "show me something new" and a simple climb for "make this faster". We did not test it with players, nor with mixes that change.
