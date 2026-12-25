import { describe, expect, it } from 'vitest';
import { checkLayout } from '../src/core/check.ts';
import type { Layout, Placement } from '../src/core/problem.ts';
import { mm } from '../src/core/units.ts';
import { makePart, makePlan } from './support/plans.ts';

const part = makePart({ length: 300, width: 200, quantity: 2 });

function layout(second: Partial<Placement>, length = 300): Layout {
    const base = { part: 0, x: 0, y: 0, across: mm(200), along: mm(300), turned: false };
    return {
        placements: [
            { ...base, copy: 1 },
            { ...base, copy: 2, x: mm(210), ...second },
        ],
        length: mm(length),
    };
}

describe('checkLayout', () => {
    it('accepts a good layout', () => {
        expect(checkLayout(makePlan([part], { gap: 10 }), layout({}), [])).toEqual([]);
        // Diagonal neighbours need the gap in one direction only.
        expect(
            checkLayout(makePlan([part], { gap: 10 }), layout({ x: mm(100), y: mm(310) }, 610), []),
        ).toEqual([]);
    });

    it.each([
        ['an overlap', {}, { x: mm(199) }, 300, /closer than the gap/],
        ['a small gap', { gap: 11 }, {}, 300, /closer than the gap/],
        ['a piece over the edge', {}, { x: mm(1201) }, 300, /outside the roll/],
        ['a negative place', {}, { y: -1 }, 300, /outside the roll/],
        ['a wrong size', {}, { across: mm(150) }, 300, /wrong size/],
        ['a repeated number', {}, { copy: 1 }, 300, /same number/],
        ['a wrong length', {}, {}, 299, /last piece ends/],
        ['a miss across the pattern', { repeatAcross: 100 }, {}, 300, /off the pattern across/],
        ['a miss along the pattern', { repeatAlong: 100 }, { y: mm(1) }, 301, /off the pattern along/],
        [
            'a turned piece on cloth with a direction',
            { directional: true },
            { turned: true, across: mm(300), along: mm(200) },
            300,
            /direction is fixed/,
        ],
    ])('finds %s', (_, options, second, length, message) => {
        const problems = checkLayout(makePlan([part], options), layout(second, length), []);
        expect(problems.join('\n')).toMatch(message);
    });

    it('finds a missing piece', () => {
        const short = layout({});
        short.placements.pop();
        expect(checkLayout(makePlan([part]), short, [])).toEqual([
            'part 1: 1 pieces instead of 2',
        ]);
    });
});
