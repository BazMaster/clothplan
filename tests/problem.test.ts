import { describe, expect, it } from 'vitest';
import { LIMITS } from '../src/core/plan.ts';
import { cutSize, prepare } from '../src/core/problem.ts';
import { mm } from '../src/core/units.ts';
import { makePart, makePlan } from './support/plans.ts';

function ready(plan: Parameters<typeof prepare>[0]) {
    const result = prepare(plan);
    if (result.status !== 'ready') {
        throw new Error(`Expected a ready plan, got ${result.status}`);
    }
    return result;
}

describe('prepare', () => {
    it('adds the padded edge and the allowance on both sides', () => {
        expect(cutSize(500, 50, 30)).toBe(660);
        const { problem } = ready(
            makePlan([makePart({ length: 500, width: 400, thickness: 50 })], { allowance: 30 }),
        );
        expect(problem.pieces[0]?.poses[0]).toMatchObject({ along: mm(660), across: mm(560) });
    });

    it('allows turning only when nothing fixes the direction', () => {
        const poses = (part = {}, fabric = {}) =>
            ready(makePlan([makePart({ length: 500, width: 400, ...part })], fabric)).problem
                .pieces[0]?.poses.length;
        expect(poses()).toBe(2);
        expect(poses({ keepDirection: true })).toBe(1);
        expect(poses({}, { directional: true })).toBe(1);
        expect(poses({}, { repeatAlong: 300 })).toBe(1);
        expect(poses({}, { repeatAcross: 300 })).toBe(1);
        expect(poses({ width: 500 })).toBe(1);
    });

    it('names parts that do not fit and keeps the rest', () => {
        const wide = makePart({ length: 900, width: 1600 });
        const huge = makePart({ length: 1700, width: 1600 });
        const good = makePart({ length: 500, width: 500 });
        const { misfits, problem } = ready(makePlan([wide, huge, good], { directional: true }));
        expect(misfits).toEqual([
            { part: 0, reason: 'too-wide-unless-turned', across: mm(1600) },
            { part: 1, reason: 'too-wide', across: mm(1600) },
        ]);
        expect(problem.pieces.map((piece) => piece.part)).toEqual([2]);
        expect(ready(makePlan([wide, huge, good])).misfits.map((misfit) => misfit.part)).toEqual([1]);
    });

    it('accepts a piece exactly as wide as the roll', () => {
        const plan = makePlan([makePart({ length: 100, width: 1400 })], { gap: 10 });
        expect(ready(plan).misfits).toEqual([]);
    });

    it('skips unfinished parts and reports them', () => {
        const unfinished = { ...makePart({ length: 1, width: 1 }), length: null };
        const result = ready(makePlan([unfinished, makePart({ length: 100, width: 100 })]));
        expect(result.incomplete).toEqual([0]);
        expect(prepare(makePlan([unfinished]))).toMatchObject({ status: 'empty' });
    });

    it('refuses bad fabric data and too many pieces', () => {
        const part = makePart({ length: 100, width: 100, quantity: LIMITS.pieces });
        expect(prepare(makePlan([part]))).toMatchObject({ status: 'ready' });
        expect(prepare(makePlan([part, part]))).toEqual({ status: 'too-many-pieces', pieces: 600 });
        expect(prepare(makePlan([part], { rollWidth: 0 }))).toEqual({ status: 'fabric-incomplete' });
    });
});
