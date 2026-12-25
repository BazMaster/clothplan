import type { Part, Plan } from '../core/plan.ts';
import { mm } from '../core/units.ts';
import { t } from '../i18n/index.ts';

export function newPart(id: number): Part {
    return { id, name: '', length: null, width: null, thickness: 0, quantity: 1, keepDirection: false };
}

export function emptyPlan(): Plan {
    return {
        unit: 'cm',
        buyUnit: 'm',
        allowance: mm(30),
        fabric: {
            rollWidth: mm(1400),
            directional: false,
            repeatAlong: 0,
            repeatAcross: 0,
            gap: mm(5),
            sparePercent: 5,
            pricePerMetre: 0,
        },
        parts: [newPart(1)],
    };
}

/** Two armchairs. The sizes and the price are invented. */
export function examplePlan(): Plan {
    const rows: [string, number, number, number, number][] = [
        [t('exampleSeat'), 560, 580, 60, 2],
        [t('exampleBack'), 640, 560, 40, 2],
        [t('exampleArm'), 520, 300, 30, 4],
        [t('exampleFront'), 160, 600, 0, 2],
        [t('exampleStrip'), 1000, 45, 0, 4],
    ];
    const plan = emptyPlan();
    return {
        ...plan,
        fabric: { ...plan.fabric, pricePerMetre: 24 },
        parts: rows.map(([name, length, width, thickness, quantity], index) => ({
            id: index + 1,
            name,
            length: mm(length),
            width: mm(width),
            thickness: mm(thickness),
            quantity,
            keepDirection: false,
        })),
    };
}
