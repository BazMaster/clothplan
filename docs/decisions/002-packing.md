# 2. Fill the lowest gap, then improve the order

**Problem.** Finding the shortest layout of rectangles is a hard problem: the number of layouts grows too fast to try them all. The person wants a good answer in seconds.

**Options.**

1. Simple rows. Easy, but wastes cloth when heights differ.
2. Place each piece where its end comes out lowest.
3. Take the lowest gap and put in the first piece that fits, preferring an exact width.
4. An exact solver. Too slow for more than a few pieces.

**Choice.** Option 3, plus a local search that changes the order of the pieces a little and packs again. The first versions of 2 and 3 were compared on the same plans during development. Option 3 left clearly less waste on large jobs and is shorter to explain.

The search keeps a change if it is not worse than the current result or than the result 40 tries ago ("late acceptance"). This lets it leave a dead end and needs only one setting.

**Cost.** No promise of the shortest layout. The page says how far the result may be from a proven minimum.
