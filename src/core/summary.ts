import type { Plan } from './plan.ts';
import type { Layout } from './problem.ts';
import { fromSteps, roundUpToBuy } from './units.ts';

export interface Summary {
    used: number;
    buy: number;
    /** Share of the used cloth that becomes pieces, from 0 to 1. */
    utilisation: number;
    /** Square metres of used cloth that are left over. */
    wasteArea: number;
    price: number | null;
    bound: number;
    isShortest: boolean;
    /** How much longer than the lower bound, in percent, rounded up to 0.1. */
    abovePercent: number;
}

export function summarise(plan: Plan, layout: Layout, bound: number): Summary {
    const { fabric } = plan;
    const metres = (steps: number): number => fromSteps(steps, 'm');
    const cut = layout.placements.reduce(
        (sum, { across, along }) => sum + metres(across) * metres(along),
        0,
    );
    const usedArea = metres(layout.length) * metres(fabric.rollWidth ?? 0);
    const withSpare = Math.round((layout.length * (100 + (fabric.sparePercent ?? 0))) / 100);
    const buy = roundUpToBuy(withSpare, plan.buyUnit);
    return {
        used: layout.length,
        buy,
        utilisation: cut / usedArea,
        wasteArea: Math.max(0, usedArea - cut),
        price: fabric.pricePerMetre ? fabric.pricePerMetre * metres(buy) : null,
        bound,
        isShortest: layout.length === bound,
        abovePercent: Math.ceil(((layout.length - bound) / bound) * 1000 - 1e-9) / 10,
    };
}
