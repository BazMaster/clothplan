import { isFabricComplete, isPartComplete, LIMITS, type Part, type Plan } from '../core/plan.ts';
import { BUY_UNITS, LENGTH_UNITS } from '../core/units.ts';

/**
 * A plan as text, for links and for saving in the browser.
 *
 * Format: "1." + base64url(JSON). The number is the format version. The JSON is
 * a list of values without names, which keeps links short. Text from outside is
 * never trusted: every value is checked, and one bad value rejects all of it.
 */
const VERSION = '1';
const MAX_TEXT = 32_000;
const HASH_KEY = '#plan=';

/** A value for a field that a person has not finished. Only for local saving. */
type Saved = number | null;

export type DecodeResult =
    | { ok: true; plan: Plan }
    | { ok: false; reason: 'too-long' | 'other-version' | 'damaged' };

export function encodePlan(plan: Plan): string {
    const { fabric } = plan;
    const data = [
        plan.unit,
        plan.buyUnit,
        plan.allowance,
        [
            fabric.rollWidth,
            Number(fabric.directional),
            fabric.repeatAlong,
            fabric.repeatAcross,
            fabric.gap,
            fabric.sparePercent,
            fabric.pricePerMetre,
        ],
        plan.parts.map((part) => [
            part.name,
            part.length,
            part.width,
            part.thickness,
            part.quantity,
            Number(part.keepDirection),
        ]),
    ];
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
    const base64 = btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    return `${VERSION}.${base64}`;
}

export function decodePlan(text: string): DecodeResult {
    if (text.length > MAX_TEXT) {
        return { ok: false, reason: 'too-long' };
    }
    const [version, body, ...rest] = text.split('.');
    if (/^\d{1,4}$/.test(version ?? '') && version !== VERSION) {
        return { ok: false, reason: 'other-version' };
    }
    if (version !== VERSION || !body || rest.length > 0 || !/^[\w-]+$/.test(body)) {
        return { ok: false, reason: 'damaged' };
    }
    try {
        const binary = atob(body.replaceAll('-', '+').replaceAll('_', '/'));
        const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
        const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        return { ok: true, plan: readPlan(JSON.parse(json)) };
    } catch {
        return { ok: false, reason: 'damaged' };
    }
}

export function planToHash(plan: Plan): string {
    return HASH_KEY + encodePlan(plan);
}

/** Returns null when the address has no plan at all. */
export function planFromHash(hash: string): DecodeResult | null {
    return hash.startsWith(HASH_KEY) ? decodePlan(hash.slice(HASH_KEY.length)) : null;
}

/** Only finished plans are shared: the other person cannot see what is missing. */
export function isShareable(plan: Plan): boolean {
    return isFabricComplete(plan) && plan.parts.every(isPartComplete);
}

/** Removes control and invisible direction characters that can disguise text. */
export function cleanName(name: string): string {
    return Array.from(name.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}]/gu, ''))
        .slice(0, LIMITS.nameLength)
        .join('');
}

function readPlan(data: unknown): Plan {
    const [unit, buyUnit, allowance, fabric, parts] = readList(data, 5);
    const [rollWidth, directional, repeatAlong, repeatAcross, gap, sparePercent, price] =
        readList(fabric, 7);
    if (!Array.isArray(parts) || parts.length > LIMITS.parts) {
        throw new Error('Bad list of parts');
    }
    return {
        unit: readChoice(unit, LENGTH_UNITS),
        buyUnit: readChoice(buyUnit, BUY_UNITS),
        allowance: readSteps(allowance, 0, LIMITS.allowance),
        fabric: {
            rollWidth: readSteps(rollWidth, 1, LIMITS.rollWidth),
            directional: readChoice(directional, [0, 1]) === 1,
            repeatAlong: readSteps(repeatAlong, 0, LIMITS.repeat),
            repeatAcross: readSteps(repeatAcross, 0, LIMITS.repeat),
            gap: readSteps(gap, 0, LIMITS.gap),
            sparePercent: readNumber(sparePercent, 0, LIMITS.sparePercent),
            pricePerMetre: readNumber(price, 0, LIMITS.price),
        },
        parts: parts.map((part, index) => readPart(part, index + 1)),
    };
}

function readPart(data: unknown, id: number): Part {
    const [name, length, width, thickness, quantity, keepDirection] = readList(data, 6);
    if (typeof name !== 'string') {
        throw new Error('Bad name');
    }
    return {
        id,
        name: cleanName(name),
        length: readSteps(length, 1, LIMITS.side),
        width: readSteps(width, 1, LIMITS.side),
        thickness: readSteps(thickness, 0, LIMITS.thickness),
        quantity: readSteps(quantity, 1, LIMITS.pieces),
        keepDirection: readChoice(keepDirection, [0, 1]) === 1,
    };
}

function readList(data: unknown, length: number): unknown[] {
    if (!Array.isArray(data) || data.length !== length) {
        throw new Error('Bad list');
    }
    return data;
}

function readChoice<T>(value: unknown, choices: readonly T[]): T {
    const found = choices.find((choice) => choice === value);
    if (found === undefined) {
        throw new Error('Unknown choice');
    }
    return found;
}

function readNumber(value: unknown, min: number, max: number): Saved {
    if (value === null) {
        return null;
    }
    if (typeof value !== 'number' || !(value >= min && value <= max)) {
        throw new Error('Number out of range');
    }
    return value;
}

/** Lengths and counts are whole numbers. */
function readSteps(value: unknown, min: number, max: number): Saved {
    const number = readNumber(value, min, max);
    if (number !== null && !Number.isInteger(number)) {
        throw new Error('Not a whole number');
    }
    return number;
}
