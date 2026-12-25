import { describe, expect, it } from 'vitest';
import type { Layout } from '../src/core/problem.ts';
import { summarise } from '../src/core/summary.ts';
import { fromSteps, mm } from '../src/core/units.ts';
import { makePart, makePlan } from './support/plans.ts';

const layout: Layout = {
    length: mm(2000),
    placements: [
        { part: 0, copy: 1, x: 0, y: 0, across: mm(700), along: mm(2000), turned: false },
    ],
};
const plan = makePlan([makePart({ length: 2000, width: 700 })], {
    sparePercent: 7,
    pricePerMetre: 10,
});

describe('summarise', () => {
    it('adds the spare and rounds up to what a shop sells', () => {
        const summary = summarise(plan, layout, mm(1990));
        expect(fromSteps(summary.buy, 'm')).toBe(2.2);
        expect(summary.price).toBeCloseTo(22);
        expect(summary.utilisation).toBeCloseTo(0.5);
        expect(summary.wasteArea).toBeCloseTo(1.4);
    });

    it('buys in eighths of a yard and keeps the price per metre', () => {
        const summary = summarise({ ...plan, buyUnit: 'yd' }, layout, mm(2000));
        expect(fromSteps(summary.buy, 'yd')).toBe(2.375);
        expect(summary.price).toBeCloseTo(2.375 * 0.9144 * 10);
    });

    it('calls a length the shortest only when it equals the bound', () => {
        expect(summarise(plan, layout, mm(2000))).toMatchObject({ isShortest: true, abovePercent: 0 });
        // Rounded up, so "at most" stays true even one step above the bound.
        expect(summarise(plan, layout, mm(2000) - 1)).toMatchObject({
            isShortest: false,
            abovePercent: 0.1,
        });
    });
});
