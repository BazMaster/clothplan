# 3. The search is limited by work, not by time

**Problem.** A search that stops after three seconds gives different maps on different computers. Two people who open the same link could cut from different maps.

**Options.**

1. Stop by time.
2. Stop after a fixed amount of work, with a fixed random seed.
3. Save the layout in the link.

**Choice.** Option 2. The number of tries depends only on the number of pieces. The random numbers come from a small seeded generator. The clock is used only to decide how often the page is updated.

**Cost.** A slow phone waits longer. The first result is there at once, so the page stays useful. A new version of the algorithm may give another map for an old link.
