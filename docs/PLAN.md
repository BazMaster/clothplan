# Plan

## Problem

An upholsterer knows the sizes of the parts and has to guess how much fabric to buy. Too little stops the job. Too much is money on the shelf. Pile direction and pattern repeat make the guess harder.

## Scope of v0.1.0

| Area | Accepted when |
|---|---|
| Parts and fabric | All fields from the README work in mm, cm and inches, and bad values are explained next to the field |
| Layout | The independent checker accepts every layout. The first result appears at once, better ones follow |
| Honest result | A lower bound is shown. "Shortest" appears only when the length equals it |
| Cutting map and list | Both show the same pieces. The map is readable at 360 px |
| Share and save | A link holds the whole plan. A damaged or hostile link does not break the page |
| Export | SVG, CSV, print |
| Languages | English, Romanian, Russian with correct plurals and numbers |
| Quality | Lint, types, unit and end-to-end tests pass in Chromium, Firefox and WebKit |

## Not in this version

Shaped pieces, several rolls, fabric with a border, joining a part from two pieces, an app for shops.

## Ideas for later

1. A stronger lower bound for fabric with a pattern.
2. Moving a piece by hand on the map, with the checker showing mistakes.
3. A list of saved plans in the browser.
