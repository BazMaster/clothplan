import { describe, expect, it } from 'vitest';
import { fromSteps, parseNumber, roundUpToBuy, toSteps } from '../src/core/units.ts';

describe('units', () => {
    it('keeps 0.1 mm, 1/16 inch and 0.01 inch exact', () => {
        for (let count = 1; count <= 2_000; count += 1) {
            expect((count / 10) * 2_000).toBeCloseTo(toSteps(count / 10, 'mm'), 6);
            expect(toSteps(count / 16, 'in')).toBe(count * 3_175);
            expect(toSteps(count / 100, 'in')).toBe(count * 508);
        }
    });

    it('knows how units relate', () => {
        expect(toSteps(1, 'in')).toBe(toSteps(25.4, 'mm'));
        expect(toSteps(1, 'yd')).toBe(toSteps(36, 'in'));
        expect(toSteps(1, 'm')).toBe(toSteps(100, 'cm'));
        expect(fromSteps(toSteps(19.6875, 'in'), 'in')).toBe(19.6875);
    });

    it('rounds up to what a shop sells', () => {
        expect(roundUpToBuy(toSteps(5.21, 'm'), 'm')).toBe(toSteps(5.3, 'm'));
        expect(roundUpToBuy(toSteps(5.3, 'm'), 'm')).toBe(toSteps(5.3, 'm'));
        expect(fromSteps(roundUpToBuy(toSteps(5.01, 'yd'), 'yd'), 'yd')).toBe(5.125);
    });
});

describe('parseNumber', () => {
    it.each([
        ['12', 12],
        [' 12.5 ', 12.5],
        ['12,5', 12.5],
        ['.5', 0.5],
        ['1 200', 1200],
        ['1\u00a0200,5', 1200.5],
        ['3/8', 0.375],
        ['12 1/2', 12.5],
        ['0,125', 0.125],
    ])('reads %j', (text, value) => {
        expect(parseNumber(text)).toBe(value);
    });

    it.each(['', 'abc', '-5', '1e9', '1.2.3', '1/0', '12 5', 'Infinity', '0x10', '1,500', '5 mm'])(
        'does not guess %j',
        (text) => {
            expect(parseNumber(text)).toBeNull();
        },
    );
});
