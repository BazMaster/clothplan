/**
 * All lengths inside the program are whole numbers of "steps".
 * One step is 0.0005 mm. It is the largest step that keeps 0.1 mm, 1/16 inch
 * and 0.01 inch exact, so typing inches never changes the size silently.
 */
export const STEPS_PER_MM = 2_000;
export const STEPS_PER_INCH = 50_800;
export const STEPS_PER_METRE = STEPS_PER_MM * 1_000;
export const STEPS_PER_YARD = STEPS_PER_INCH * 36;

export type LengthUnit = 'mm' | 'cm' | 'in';
export type BuyUnit = 'm' | 'yd';

export const LENGTH_UNITS: readonly LengthUnit[] = ['mm', 'cm', 'in'];
export const BUY_UNITS: readonly BuyUnit[] = ['m', 'yd'];

const STEPS: Record<LengthUnit | BuyUnit, number> = {
    mm: STEPS_PER_MM,
    cm: STEPS_PER_MM * 10,
    in: STEPS_PER_INCH,
    m: STEPS_PER_METRE,
    yd: STEPS_PER_YARD,
};

/** Shops sell cloth in small steps: 10 cm for metres, 1/8 for yards. */
const BUY_STEP: Record<BuyUnit, number> = {
    m: STEPS_PER_METRE / 10,
    yd: STEPS_PER_YARD / 8,
};

export function toSteps(value: number, unit: LengthUnit | BuyUnit): number {
    return Math.round(value * STEPS[unit]);
}

export function fromSteps(steps: number, unit: LengthUnit | BuyUnit): number {
    return steps / STEPS[unit];
}

export function mm(value: number): number {
    return toSteps(value, 'mm');
}

export function roundUpTo(value: number, step: number): number {
    return Math.ceil(value / step) * step;
}

export function roundUpToBuy(steps: number, unit: BuyUnit): number {
    return roundUpTo(steps, BUY_STEP[unit]);
}

/**
 * Reads a number typed by a person. Accepts a dot or a comma as the decimal
 * sign, and fractions such as "12 1/2". Returns null when the text is unclear.
 * "1,500" is unclear on purpose: it is 1500 for some people and 1.5 for others.
 */
export function parseNumber(text: string): number | null {
    const clean = text.trim().replace(/[\s\u00a0\u202f]+/g, ' ');
    const fraction = /^(?:(\d{1,6}) )?(\d{1,4})\/(\d{1,4})$/.exec(clean);
    if (fraction) {
        const [, whole = '0', top = '0', bottom = '0'] = fraction;
        return Number(bottom) === 0 ? null : Number(whole) + Number(top) / Number(bottom);
    }
    if (/^[1-9]\d{0,2},\d{3}$/.test(clean)) {
        return null;
    }
    const plain = /^\d{1,3}( \d{3})+([.,]\d+)?$/.test(clean) ? clean.replaceAll(' ', '') : clean;
    if (!/^(\d{1,9}([.,]\d{0,9})?|[.,]\d{1,9})$/.test(plain)) {
        return null;
    }
    return Number(plain.replace(',', '.'));
}
