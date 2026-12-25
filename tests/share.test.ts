import { describe, expect, it } from 'vitest';
import { LIMITS } from '../src/core/plan.ts';
import { prepare } from '../src/core/problem.ts';
import { solve } from '../src/core/search.ts';
import { cleanName, decodePlan, encodePlan, planFromHash, planToHash } from '../src/share/codec.ts';
import { toCsv } from '../src/share/csv.ts';
import { drawMap } from '../src/share/drawing.ts';
import { toSvg } from '../src/share/svg.ts';
import { JOBS, makePart, makePlan, randomPlan } from './support/plans.ts';

const pack = (data: unknown): string => `1.${Buffer.from(JSON.stringify(data)).toString('base64url')}`;
const good = [
    'mm', 'm', 0,
    [2_800_000, 0, 0, 0, 0, 5, 0],
    [['Seat', 1_000_000, 1_000_000, 0, 2, 0]],
];
/** A copy of the good data with one value replaced. */
const broken = (path: number[], value: unknown): string => {
    const copy = structuredClone(good) as unknown[];
    const last = path.at(-1) ?? 0;
    const target = path.slice(0, -1).reduce((node, key) => node[key] as unknown[], copy);
    target[last] = value;
    return pack(copy);
};

describe('plan links', () => {
    it('gives back the same plan', () => {
        const names = ['Сиденье «А»', 'Șezut', '=1+1', '<b>"x"</b>', '椅子 🪑'];
        const parts = names.map((name) => makePart({ name, length: 500.1, width: 300 }));
        for (const plan of [makePlan(parts, { pricePerMetre: 19.99 }), ...[1, 2, 3].map(randomPlan)]) {
            const hash = planToHash(plan);
            expect(hash).toMatch(/^#plan=1\.[\w-]+$/);
            expect(planFromHash(hash)).toEqual({ ok: true, plan });
        }
    });

    it('fits the largest plan', () => {
        const name = 'Ж'.repeat(LIMITS.nameLength);
        const plan = makePlan(
            Array.from({ length: LIMITS.parts }, () => makePart({ name, length: 9999.9, width: 1234.5 })),
        );
        expect(decodePlan(encodePlan(plan))).toEqual({ ok: true, plan });
    });

    it('keeps unfinished fields', () => {
        const plan = makePlan([{ ...makePart({ length: 1, width: 1 }), length: null }]);
        expect(decodePlan(encodePlan(plan))).toEqual({ ok: true, plan });
    });

    it('sees when there is no plan in the address', () => {
        expect(planFromHash('')).toBeNull();
        expect(planFromHash('#other')).toBeNull();
    });

    it.each([
        ['an empty value', ''],
        ['no version', 'abc'],
        ['bad characters', '1.<script>'],
        ['not JSON', `1.${Buffer.from('{').toString('base64url')}`],
        ['bad UTF-8', `1.${Buffer.from([0xff, 0xfe]).toString('base64url')}`],
        ['an object', pack({ __proto__: null, parts: [] })],
        ['a short list', pack(good.slice(0, 4))],
        ['an unknown unit', broken([0], 'km')],
        ['a built-in name as a unit', broken([0], 'constructor')],
        ['a negative length', broken([4, 0, 1], -5)],
        ['a zero length', broken([4, 0, 1], 0)],
        ['a huge length', broken([4, 0, 1], 1e300)],
        ['part of a step', broken([4, 0, 1], 1.5)],
        ['text for a number', broken([4, 0, 1], '1000')],
        ['too many pieces', broken([4, 0, 4], LIMITS.pieces + 1)],
        ['a name that is a list', broken([4, 0, 0], ['x'])],
        ['too many parts', broken([4], Array.from({ length: LIMITS.parts + 1 }, () => good[4]))],
        ['a zero roll', broken([3, 0], 0)],
    ])('rejects %s', (_, text) => {
        expect(decodePlan(text)).toEqual({ ok: false, reason: 'damaged' });
    });

    it('explains long links and other versions', () => {
        expect(decodePlan(`1.${'A'.repeat(40_000)}`)).toEqual({ ok: false, reason: 'too-long' });
        expect(decodePlan('2.AAAA')).toEqual({ ok: false, reason: 'other-version' });
    });

    it('cleans names', () => {
        expect(cleanName('a\u202Eb\u0000c\nd\u200B')).toBe('abcd');
        expect(Array.from(cleanName('🪑'.repeat(100)))).toHaveLength(LIMITS.nameLength);
    });
});

describe('CSV', () => {
    it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\t=1', ' =1', '|cmd', '%x'])(
        'does not let %j run as a formula',
        (text) => {
            expect(toCsv([[text]], ',')).toContain(`'${text}`);
        },
    );

    it('quotes text and writes numbers for the chosen separator', () => {
        expect(toCsv([['a,b', 'say "hi"', 1.5]], ',')).toBe('\uFEFF"a,b","say ""hi""",1.5\r\n');
        expect(toCsv([['a,b', 'c;d', 1.5]], ';')).toBe('\uFEFF"a,b";"c;d";1,5\r\n');
        expect(toCsv([['two\nlines']], ',')).toBe('\uFEFF"two\nlines"\r\n');
    });
});

describe('cutting map', () => {
    const draw = (plan: Parameters<typeof prepare>[0], horizontal: boolean) => {
        const prepared = prepare(plan);
        if (prepared.status !== 'ready') {
            throw new Error(prepared.status);
        }
        return drawMap({
            plan,
            layout: solve(prepared.problem, 1_000).layout,
            horizontal,
            pixelsPerMm: 0.3,
            formatLength: String,
            describe: (item) => plan.parts[item.part]?.name ?? '',
        });
    };

    it('keeps every piece inside the roll and swaps the sides when the roll turns', () => {
        for (const plan of Object.values(JOBS)) {
            const wide = draw(plan, true);
            const tall = draw(plan, false);
            for (const { pieces, roll } of [wide, tall]) {
                for (const piece of pieces) {
                    expect(piece.x).toBeGreaterThanOrEqual(roll.x);
                    expect(piece.y).toBeGreaterThanOrEqual(roll.y);
                    expect(piece.x + piece.width).toBeLessThanOrEqual(roll.x + roll.width + 1e-6);
                    expect(piece.y + piece.height).toBeLessThanOrEqual(roll.y + roll.height + 1e-6);
                }
            }
            expect(wide.pieces.map(({ x, y }) => [y, x])).toEqual(tall.pieces.map(({ x, y }) => [x, y]));
        }
    });

    it('writes the part number on every piece that has room', () => {
        const drawing = draw(makePlan([makePart({ name: 'Seat', length: 600, width: 500 })]), true);
        expect(drawing.pieces[0]?.labels.map(({ text }) => text)).toEqual([
            '1',
            'Seat',
            expect.stringContaining('×'),
        ]);
    });

    it('does not let a name add tags to the SVG file', () => {
        const name = '<script>alert(1)</script>&"';
        const svg = toSvg(draw(makePlan([makePart({ name, length: 900, width: 900 })]), true), name);
        expect(svg).not.toContain('<script');
        expect(svg).toContain('&lt;script&gt;alert(1)&lt;/script&gt;&amp;&quot;');
    });
});
