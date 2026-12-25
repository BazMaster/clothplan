import { isFabricDirectional, isPartComplete, type Plan } from './plan.ts';
import type { Layout, Placement } from './problem.ts';

/**
 * Checks a finished layout against the plan. It shares no code with the packer
 * and works out sizes again, so one mistake cannot hide in both places.
 * Returns a list of problems. An empty list means the layout is good.
 */
export function checkLayout(plan: Plan, layout: Layout, misfitParts: readonly number[]): string[] {
    const problems: string[] = [];
    const { fabric, parts } = plan;
    const rollWidth = fabric.rollWidth ?? 0;
    const gap = fabric.gap ?? 0;
    const extra = 2 * (plan.allowance ?? 0);
    const label = (item: Placement): string => `piece ${item.part + 1}.${item.copy}`;

    parts.forEach((part, index) => {
        const placed = layout.placements.filter((item) => item.part === index);
        const expected = isPartComplete(part) && !misfitParts.includes(index) ? part.quantity : 0;
        if (placed.length !== expected) {
            problems.push(`part ${index + 1}: ${placed.length} pieces instead of ${expected}`);
        }
        if (new Set(placed.map((item) => item.copy)).size !== placed.length) {
            problems.push(`part ${index + 1}: two pieces have the same number`);
        }
    });

    let end = 0;
    for (const item of layout.placements) {
        const part = parts[item.part];
        if (!part) {
            problems.push(`${label(item)}: unknown part`);
            continue;
        }
        const padded = 2 * (part.thickness ?? 0) + extra;
        const length = (part.length ?? 0) + padded;
        const width = (part.width ?? 0) + padded;
        const along = item.turned ? width : length;
        const across = item.turned ? length : width;
        if (item.along !== along || item.across !== across) {
            problems.push(`${label(item)}: wrong size`);
        }
        if (item.turned && (part.keepDirection || isFabricDirectional(fabric))) {
            problems.push(`${label(item)}: turned, but the direction is fixed`);
        }
        if (!(item.x >= 0 && item.y >= 0 && item.x + item.across <= rollWidth)) {
            problems.push(`${label(item)}: outside the roll`);
        }
        if (fabric.repeatAcross && item.x % fabric.repeatAcross !== 0) {
            problems.push(`${label(item)}: off the pattern across the roll`);
        }
        if (fabric.repeatAlong && item.y % fabric.repeatAlong !== 0) {
            problems.push(`${label(item)}: off the pattern along the roll`);
        }
        end = Math.max(end, item.y + item.along);
    }
    if (end !== layout.length) {
        problems.push(`the length is ${layout.length}, but the last piece ends at ${end}`);
    }

    layout.placements.forEach((a, index) => {
        for (const b of layout.placements.slice(index + 1)) {
            const apartAcross = Math.max(b.x - (a.x + a.across), a.x - (b.x + b.across));
            const apartAlong = Math.max(b.y - (a.y + a.along), a.y - (b.y + b.along));
            if (apartAcross < gap && apartAlong < gap) {
                problems.push(`${label(a)} and ${label(b)}: closer than the gap`);
            }
        }
    });
    return problems;
}
