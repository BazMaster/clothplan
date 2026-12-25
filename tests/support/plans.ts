import type { Part, Plan } from '../../src/core/plan.ts';
import { createRandom } from '../../src/core/random.ts';
import { mm } from '../../src/core/units.ts';

/** All plans here are invented. Sizes are in millimetres to keep them readable. */
export function makePart(part: Partial<Part> & { length: number; width: number }): Part {
    return {
        id: 1,
        name: 'Part',
        quantity: 1,
        keepDirection: false,
        ...part,
        length: mm(part.length),
        width: mm(part.width),
        thickness: mm(part.thickness ?? 0),
    };
}

export function makePlan(
    parts: Part[],
    options: Partial<{
        rollWidth: number;
        gap: number;
        allowance: number;
        directional: boolean;
        repeatAlong: number;
        repeatAcross: number;
        sparePercent: number;
        pricePerMetre: number;
    }> = {},
): Plan {
    return {
        unit: 'mm',
        buyUnit: 'm',
        allowance: mm(options.allowance ?? 0),
        fabric: {
            rollWidth: mm(options.rollWidth ?? 1400),
            directional: options.directional ?? false,
            repeatAlong: mm(options.repeatAlong ?? 0),
            repeatAcross: mm(options.repeatAcross ?? 0),
            gap: mm(options.gap ?? 0),
            sparePercent: options.sparePercent ?? 0,
            pricePerMetre: options.pricePerMetre ?? 0,
        },
        parts: parts.map((part, index) => ({ ...part, id: index + 1 })),
    };
}

/** Any mix of sizes and rules, including parts that may not fit the roll. */
export function randomPlan(seed: number): Plan {
    const random = createRandom(seed);
    const between = (from: number, to: number): number => from + random(to - from + 1);
    const parts = Array.from({ length: between(1, 8) }, () =>
        makePart({
            length: between(40, 1600),
            width: between(40, 1500),
            thickness: random(3) === 0 ? between(5, 80) : 0,
            quantity: between(1, 6),
            keepDirection: random(4) === 0,
        }),
    );
    return makePlan(parts, {
        rollWidth: between(900, 1600),
        gap: random(2) === 0 ? between(1, 25) : 0,
        allowance: random(2) === 0 ? between(10, 60) : 0,
        directional: random(3) === 0,
        repeatAlong: random(4) === 0 ? between(50, 700) : 0,
        repeatAcross: random(4) === 0 ? between(50, 700) : 0,
    });
}

/**
 * Cuts a full rectangle of cloth into pieces with straight cuts. Nothing is left
 * over, so the length of the rectangle is the shortest possible length.
 */
export function plansWithKnownLength(seed: number, pieces: number, directional: boolean): Plan {
    const random = createRandom(seed);
    const rollWidth = 1400;
    const rectangles = [{ across: rollWidth, along: pieces * 120 }];
    while (rectangles.length < pieces) {
        rectangles.sort((a, b) => b.across * b.along - a.across * a.along);
        const biggest = rectangles.shift();
        if (!biggest) {
            break;
        }
        const share = (30 + random(41)) / 100;
        if (biggest.across > biggest.along) {
            const cut = Math.round(biggest.across * share);
            rectangles.push({ ...biggest, across: cut });
            rectangles.push({ ...biggest, across: biggest.across - cut });
        } else {
            const cut = Math.round(biggest.along * share);
            rectangles.push({ ...biggest, along: cut });
            rectangles.push({ ...biggest, along: biggest.along - cut });
        }
    }
    return makePlan(
        rectangles.map(({ across, along }) => makePart({ length: along, width: across })),
        { rollWidth, directional },
    );
}

export const KNOWN_LENGTH_PER_PIECE = 120;

/** Everyday jobs. */
export const JOBS: Record<string, Plan> = {
    'Dining chairs, 6 seats and backs': makePlan(
        [
            makePart({ name: 'Seat', length: 460, width: 480, thickness: 40, quantity: 6 }),
            makePart({ name: 'Back', length: 380, width: 440, thickness: 25, quantity: 6 }),
        ],
        { allowance: 40, gap: 5 },
    ),
    'Sofa, 7 part types': makePlan(
        [
            makePart({ name: 'Seat cushion', length: 620, width: 700, thickness: 70, quantity: 3 }),
            makePart({ name: 'Back cushion', length: 520, width: 700, thickness: 60, quantity: 3 }),
            makePart({ name: 'Arm outside', length: 620, width: 860, quantity: 2 }),
            makePart({ name: 'Arm inside', length: 420, width: 760, quantity: 2 }),
            makePart({ name: 'Arm front', length: 600, width: 160, quantity: 2 }),
            makePart({ name: 'Front rail', length: 240, width: 1050, quantity: 2 }),
            makePart({ name: 'Piping strip', length: 1000, width: 45, quantity: 8 }),
        ],
        { allowance: 25, gap: 5 },
    ),
    'Sofa on velvet (one direction)': makePlan(
        [
            makePart({ name: 'Seat cushion', length: 620, width: 700, thickness: 70, quantity: 3 }),
            makePart({ name: 'Back cushion', length: 520, width: 700, thickness: 60, quantity: 3 }),
            makePart({ name: 'Arm outside', length: 620, width: 860, quantity: 2 }),
            makePart({ name: 'Arm inside', length: 420, width: 760, quantity: 2 }),
            makePart({ name: 'Arm front', length: 600, width: 160, quantity: 2 }),
            makePart({ name: 'Front rail', length: 240, width: 1050, quantity: 2 }),
        ],
        { allowance: 25, gap: 5, directional: true },
    ),
    'Armchairs with a 320 x 350 mm pattern': makePlan(
        [
            makePart({ name: 'Seat', length: 560, width: 580, thickness: 60, quantity: 2 }),
            makePart({ name: 'Back', length: 700, width: 580, thickness: 30, quantity: 2 }),
            makePart({ name: 'Arm', length: 520, width: 380, quantity: 8 }),
        ],
        { allowance: 30, gap: 5, repeatAlong: 320, repeatAcross: 350 },
    ),
    'Wall panels, 40 pieces of 3 sizes': makePlan(
        [
            makePart({ name: 'Large', length: 600, width: 300, thickness: 30, quantity: 16 }),
            makePart({ name: 'Medium', length: 300, width: 300, thickness: 30, quantity: 12 }),
            makePart({ name: 'Small', length: 450, width: 150, thickness: 30, quantity: 12 }),
        ],
        { allowance: 30, gap: 5 },
    ),
};
