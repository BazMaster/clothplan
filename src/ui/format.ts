import type { Plan } from '../core/plan.ts';
import { fromSteps, roundUpTo, toSteps, type BuyUnit, type LengthUnit } from '../core/units.ts';
import { decimalSign, formatNumber, t, type TextKey } from '../i18n/index.ts';

const UNIT_NAMES: Record<LengthUnit, TextKey> = { mm: 'unitMm', cm: 'unitCm', in: 'unitIn' };

/** Digits after the decimal sign in the fields. 1/16 inch needs four. */
const FIELD_DIGITS: Record<LengthUnit, number> = { mm: 2, cm: 3, in: 4 };

export function unitName(unit: LengthUnit): string {
    return t(UNIT_NAMES[unit]);
}

/** For the map and the list: easy to read, 0.1 mm or 0.01 inch. */
export function lengthNumber(steps: number, unit: LengthUnit): string {
    return formatNumber(fromSteps(steps, unit), unit === 'mm' ? 1 : 2);
}

export function lengthText(steps: number, unit: LengthUnit): string {
    return `${lengthNumber(steps, unit)} ${unit === 'in' ? '″' : unitName(unit)}`.replace(' ″', '″');
}

/** Rounded up to 0.01 m or 0.01 yd: a length of cloth must never look shorter than it is. */
export function roundRoll(steps: number, unit: BuyUnit): number {
    return roundUpTo(steps, toSteps(0.01, unit));
}

export function rollText(steps: number, unit: BuyUnit): string {
    return `${formatNumber(fromSteps(steps, unit), unit === 'm' ? 2 : 3)} ${unit === 'm' ? t('metreShort') : t('yardShort')}`;
}

/** Text for an input: no spaces between thousands, so it can be edited and read back. */
export function fieldText(value: number, digits: number): string {
    return String(Number(value.toFixed(digits))).replace('.', decimalSign.value);
}

export function lengthFieldText(steps: number, unit: LengthUnit): string {
    return fieldText(fromSteps(steps, unit), FIELD_DIGITS[unit]);
}

export function partLabel(plan: Plan, index: number): string {
    const number = t('partNumber', { n: index + 1 });
    const name = plan.parts[index]?.name.trim();
    return name ? `${number} (${name})` : number;
}
