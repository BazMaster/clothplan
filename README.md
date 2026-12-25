# ClothPlan

A free calculator for upholsterers and small furniture makers. Enter the parts you want to cover. ClothPlan shows how much fabric to buy and how to cut it.

**Try it: https://bazmaster.github.io/clothplan/**

It runs in the browser. There is no server, no account and no tracking.

![ClothPlan with an example of two armchairs: 3.4 metres to buy, a measuring tape and a cutting map](docs/media/desktop.png)

| On a phone | Dark theme, in Romanian |
|---|---|
| <img src="docs/media/phone-map.png" width="260" alt="Cutting map on a phone, in Russian"> | <img src="docs/media/dark.png" width="520" alt="The same page in dark colours"> |

## What it does

- Adds cloth for padded edges, wrapping and staples to every part.
- Respects pile direction, pattern repeat, the gap between pieces and the roll width.
- Works in millimetres, centimetres and inches (also `12 1/2`), and buys in metres or yards.
- Shows the length to buy, the waste, the price and a cutting map with a list of positions.
- Says how far the result can be from a theoretical minimum. It says "shortest" only when that is proven.
- Shares a plan as a link, prints it, and saves the map as SVG and the list as CSV.
- Speaks English, Romanian and Russian.

## Run it

You need Node 24.15 or newer.

```sh
git clone https://github.com/BazMaster/clothplan.git
cd clothplan
npm ci
npm run dev
```

Open http://localhost:8160. An invented example is already there.

`npm run build` puts the finished site into `dist/`. It works from any folder of any static hosting, for example GitHub Pages.

Checks: `npm run lint`, `npm run typecheck`, `npm test`. For the browser tests, run `npx playwright install` once, then `npm run e2e`.

## How it works

1. **Sizes.** Lengths are whole numbers of 0.0005 mm, so both 0.1 mm and 1/16 inch are exact. With a pattern, the size a piece takes is rounded up to whole repeats. This puts every piece on the pattern.
2. **First layout.** The packer looks for the lowest gap at the front edge of the used cloth and puts in the first piece that fits. It does this for a few orders of pieces, big ones first, and shows the best layout at once.
3. **Better layouts.** A search changes the order a little, packs again and keeps good changes. It runs in a Web Worker, so the page stays responsive. The amount of work is fixed, so the same plan gives the same map on every computer.
4. **Lower bound.** Separate arithmetic finds a length that no layout can beat, for example from the area and from how many pieces fit side by side.
5. **Check.** A separate checker verifies every layout before it is shown: inside the roll, no overlaps, gaps, direction, pattern, all pieces present.

The reasons behind these choices are in [docs/decisions](docs/decisions).

## How good are the results?

`npm run bench` prints these numbers. Measured on 25 December 2026 with Node 24.20 on an Intel Core i9-9880H. Lengths are the same on every computer, times are not.

| Invented job | Pieces | First layout | Final | Lower bound | Final is above by at most | Search time |
|---|---:|---:|---:|---:|---:|---:|
| Dining chairs | 12 | 3.42 m | 3.42 m | 3.42 m | 0% | under 0.1 s |
| Sofa, 7 part types | 22 | 6.12 m | 5.84 m | 5.55 m | 5.3% | 1.4 s |
| Sofa on velvet, one direction | 14 | 7.42 m | 7.42 m | 7.42 m | 0% | under 0.1 s |
| Armchairs, 320 × 350 mm pattern | 12 | 6.34 m | 5.54 m | 4.26 m | 30.0% | 0.7 s |
| Wall panels | 40 | 7.47 m | 6.75 m | 6.40 m | 5.4% | 1.5 s |

The benchmark also cuts a full rectangle into pieces and asks ClothPlan to put it together again. The shortest length is known there. It was found in all 4 plans with 10 pieces. With 30 and 100 pieces the result was 5.0% to 7.3% longer on average.

## Limitations

- Pieces are rectangles. Shaped pieces need a rectangle around them, which wastes cloth.
- The result is good, not always the shortest. On large jobs a patient person may find a better layout.
- For patterned fabric the lower bound is weak. A large "at most" percentage there does not mean a bad layout.
- The map starts at the beginning of a pattern. If the shop cuts elsewhere, buy one more repeat.
- One plan uses one roll. A part wider than the roll is reported, not joined from two pieces.
- A plan can have up to 60 kinds of parts and 300 pieces.
- Shrinkage and faults in the cloth are not counted. Use the spare percent for them.

## Licence

[MIT](LICENSE). The built site includes the Sofia Sans fonts under the [SIL Open Font License](public/fonts-license.txt).
