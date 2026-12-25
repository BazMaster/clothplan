import { describe, expect, it } from 'vitest';
import { lowerBound } from '../src/core/bound.ts';
import { checkLayout } from '../src/core/check.ts';
import type { Plan } from '../src/core/plan.ts';
import { prepare, type Problem } from '../src/core/problem.ts';
import { createRandom } from '../src/core/random.ts';
import { search, solve } from '../src/core/search.ts';
import { mm } from '../src/core/units.ts';
import { shortestLength } from './support/exhaustive.ts';
import {
    JOBS,
    KNOWN_LENGTH_PER_PIECE,
    makePart,
    makePlan,
    plansWithKnownLength,
    randomPlan,
} from './support/plans.ts';

function problemOf(plan: Plan): Problem {
    const prepared = prepare(plan);
    if (prepared.status !== 'ready') {
        throw new Error(prepared.status);
    }
    return prepared.problem;
}

/** A short search, so that many plans can be checked quickly. */
const SHORT = 5_000;

describe('search', () => {
    it('gives correct layouts for 400 random plans', () => {
        let checked = 0;
        for (let seed = 1; seed <= 400; seed += 1) {
            const plan = randomPlan(seed);
            const prepared = prepare(plan);
            if (prepared.status !== 'ready') {
                continue;
            }
            const misfits = prepared.misfits.map(({ part }) => part);
            for (const step of search(prepared.problem, SHORT)) {
                expect(checkLayout(plan, step.layout, misfits), `seed ${seed}`).toEqual([]);
                expect(step.layout.length, `seed ${seed}`).toBeGreaterThanOrEqual(step.bound);
                checked += 1;
            }
        }
        expect(checked).toBeGreaterThan(400);
    });

    it('gives the same final result for the same plan', () => {
        const plan = JOBS['Wall panels, 40 pieces of 3 sizes'];
        if (!plan) {
            throw new Error('The job is missing');
        }
        const again = structuredClone(plan);
        expect(solve(problemOf(plan), 200_000)).toEqual(solve(problemOf(again), 200_000));
    });

    it('only gets better, and ends with a finished step', () => {
        const steps = [...search(problemOf(plansWithKnownLength(2, 30, true)), 200_000)];
        const lengths = steps.map((step) => step.layout.length);
        expect(lengths).toEqual(lengths.toSorted((a, b) => b - a));
        expect(steps.map((step) => step.done)).toEqual(steps.map((_, i) => i === steps.length - 1));
        expect(lengths.at(-1)).toBeLessThan(lengths[0] ?? 0);
    });

    it('finds the known shortest length of small jobs cut without waste', () => {
        for (const directional of [true, false]) {
            for (const seed of [1, 2, 3, 4, 5]) {
                const result = solve(problemOf(plansWithKnownLength(seed, 10, directional)));
                expect(result.layout.length, `seed ${seed}`).toBe(mm(10 * KNOWN_LENGTH_PER_PIECE));
                expect(result.bound).toBe(result.layout.length);
            }
        }
    });

    it('comes close to the known shortest length with 30 pieces', () => {
        const result = solve(problemOf(plansWithKnownLength(1, 30, true)), 200_000);
        expect(result.layout.length / mm(30 * KNOWN_LENGTH_PER_PIECE)).toBeLessThan(1.1);
    });

    it('turns a piece when that saves cloth', () => {
        const part = makePart({ length: 1300, width: 300 });
        expect(solve(problemOf(makePlan([part]))).layout.length).toBe(mm(300));
        expect(solve(problemOf(makePlan([part], { directional: true }))).layout.length).toBe(mm(1300));
    });

    it('starts pieces on the pattern', () => {
        const part = makePart({ length: 500, width: 500, quantity: 4 });
        const { layout, bound } = solve(
            problemOf(makePlan([part], { repeatAlong: 300, repeatAcross: 400 })),
        );
        // Two across at 0 and 800, and the second row starts at 600.
        expect(layout.placements.map(({ x, y }) => [x, y])).toEqual([
            [0, 0],
            [mm(800), 0],
            [0, mm(600)],
            [mm(800), mm(600)],
        ]);
        expect(layout.length).toBe(mm(1100));
        expect(bound).toBe(mm(1100));
    });

    it('handles the largest allowed job', () => {
        const parts = Array.from({ length: 60 }, (_, index) =>
            makePart({ length: 100 + index * 13, width: 90 + ((index * 37) % 500), quantity: 5 }),
        );
        const plan = makePlan(parts, { gap: 3 });
        for (const step of search(problemOf(plan), SHORT)) {
            expect(checkLayout(plan, step.layout, [])).toEqual([]);
        }
    });
});

describe('lowerBound', () => {
    it('is never above the true shortest length (150 small jobs, all places tried)', () => {
        const random = createRandom(7);
        let equal = 0;
        let found = 0;
        for (let round = 0; round < 150; round += 1) {
            const patterned = random(3) === 0;
            const parts = Array.from({ length: 2 + random(3) }, () =>
                makePart({
                    length: 1 + random(6),
                    width: 1 + random(6),
                    keepDirection: random(3) === 0,
                }),
            );
            const plan = makePlan(parts, {
                rollWidth: 6 + random(4),
                gap: random(2),
                repeatAlong: patterned ? 1 + random(3) : 0,
                repeatAcross: patterned ? 1 + random(3) : 0,
            });
            const problem = problemOf(plan);
            const truth = shortestLength(problem, mm(1));
            const result = solve(problem, 20_000);
            expect(lowerBound(problem), `round ${round}`).toBeLessThanOrEqual(truth);
            expect(result.layout.length, `round ${round}`).toBeGreaterThanOrEqual(truth);
            equal += Number(result.bound === truth);
            found += Number(result.layout.length === truth);
        }
        // Not a promise for big jobs. The search should be nearly perfect on tiny ones,
        // and the bound should be exact in about half of them.
        expect(found).toBeGreaterThanOrEqual(145);
        expect(equal).toBeGreaterThanOrEqual(75);
    });

    it('sees that only two wide pieces fit side by side', () => {
        // By area 5 pieces need 2.5 rows. Counting columns gives the real 3 rows.
        const part = makePart({ length: 400, width: 500, quantity: 5, keepDirection: true });
        expect(lowerBound(problemOf(makePlan([part])))).toBe(mm(1200));
    });
});
