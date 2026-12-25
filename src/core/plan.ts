import { mm, type BuyUnit, type LengthUnit } from './units.ts';

/** `null` in a number field means "the text in this field is not usable". */
export interface Part {
    id: number;
    name: string;
    length: number | null;
    width: number | null;
    /** Thickness of the padded panel. The cloth goes down this side too. */
    thickness: number | null;
    quantity: number | null;
    keepDirection: boolean;
}

export interface Fabric {
    rollWidth: number | null;
    directional: boolean;
    /** Pattern repeat along the roll and across it. 0 means no pattern. */
    repeatAlong: number | null;
    repeatAcross: number | null;
    gap: number | null;
    sparePercent: number | null;
    /** 0 means "no price given". */
    pricePerMetre: number | null;
}

export interface Plan {
    unit: LengthUnit;
    buyUnit: BuyUnit;
    /** Extra cloth on each of the four sides for wrapping and stapling. */
    allowance: number | null;
    fabric: Fabric;
    parts: Part[];
}

export const LIMITS = {
    parts: 60,
    pieces: 300,
    nameLength: 60,
    side: mm(10_000),
    thickness: mm(1_000),
    allowance: mm(500),
    rollWidth: mm(5_000),
    repeat: mm(2_000),
    gap: mm(200),
    sparePercent: 100,
    price: 1_000_000,
} as const;

export function isBetween(value: number | null, min: number, max: number): value is number {
    return value !== null && Number.isFinite(value) && value >= min && value <= max;
}

export function isPartComplete(part: Part): boolean {
    return (
        isBetween(part.length, 1, LIMITS.side) &&
        isBetween(part.width, 1, LIMITS.side) &&
        isBetween(part.thickness, 0, LIMITS.thickness) &&
        isBetween(part.quantity, 1, LIMITS.pieces) &&
        Number.isInteger(part.quantity)
    );
}

export function isFabricComplete(plan: Plan): boolean {
    const { fabric } = plan;
    return (
        isBetween(plan.allowance, 0, LIMITS.allowance) &&
        isBetween(fabric.rollWidth, 1, LIMITS.rollWidth) &&
        isBetween(fabric.repeatAlong, 0, LIMITS.repeat) &&
        isBetween(fabric.repeatAcross, 0, LIMITS.repeat) &&
        isBetween(fabric.gap, 0, LIMITS.gap) &&
        isBetween(fabric.sparePercent, 0, LIMITS.sparePercent) &&
        isBetween(fabric.pricePerMetre, 0, LIMITS.price)
    );
}

/** A pattern has an up and a down, so patterned cloth is never turned. */
export function isFabricDirectional(fabric: Fabric): boolean {
    return fabric.directional || fabric.repeatAlong !== 0 || fabric.repeatAcross !== 0;
}
