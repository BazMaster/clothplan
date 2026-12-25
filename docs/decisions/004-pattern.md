# 4. Pattern repeat is part of the piece size

**Problem.** On patterned fabric every piece must start at the same point of the pattern, so positions are allowed only on a grid.

**Options.**

1. Move each piece to the next grid point after packing. This opens gaps and can cause overlaps.
2. Round the size a piece takes (with its gap) up to whole repeats before packing.

**Choice.** Option 2. If two starting points are on the grid, the distance between them is a whole number of repeats. So the rounded size takes nothing that another piece could use. Pieces packed edge to edge are then always on the grid, and the packer needs no special case.

Patterned fabric is never turned: the pattern would lie on its side.

**Cost.** Every piece starts at the same point of the pattern. Centring a motif on one cushion needs a larger part size.
