# 1. Lengths are whole numbers of 0.0005 mm

**Problem.** People type millimetres, centimetres and inches. With decimal numbers, small errors add up, and "does it fit?" may depend on the last digit. Rounding inches to whole millimetres silently changes the size.

**Options.**

1. Decimal millimetres with a tolerance in every comparison.
2. Whole micrometres: 1/16 inch is 1587.5, so it is not exact.
3. Whole steps of 0.0005 mm.

**Choice.** Option 3. It is the largest step that keeps 0.1 mm (200 steps), 1/16 inch (3175 steps) and 0.01 inch (508 steps) exact. All comparisons in the packer and the checker are exact.

**Cost.** Numbers in the code look large, so tests use `mm(500)`. Areas can pass the exact range of a JavaScript number, so the lower bound sums them with BigInt. Values such as 1/32 inch are rounded by at most 0.00025 mm.
