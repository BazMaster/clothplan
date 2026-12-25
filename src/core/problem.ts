import { isFabricComplete, isFabricDirectional, isPartComplete, LIMITS, type Plan } from './plan.ts';
import { roundUpTo } from './units.ts';

/** One way to put a piece on the roll. */
export interface Pose {
    /** Real size of the cut piece: across the roll and along it. */
    across: number;
    along: number;
    /** Size it takes on the roll, with the gap and rounded up to the repeat. */
    cellAcross: number;
    cellAlong: number;
    /** Last allowed start across the roll. */
    maxX: number;
    turned: boolean;
}

export interface Piece {
    /** Index in `plan.parts`. */
    part: number;
    poses: Pose[];
}

export interface Problem {
    rollWidth: number;
    /** Roll width in cells: the real width plus the space a cell may hang over the edge. */
    cellWidth: number;
    repeatAlong: number;
    repeatAcross: number;
    pieces: Piece[];
}

export type MisfitReason = 'too-wide' | 'too-wide-unless-turned';

export interface Misfit {
    part: number;
    reason: MisfitReason;
    /** Smallest size across the roll that is allowed for this part. */
    across: number;
}

export type Preparation =
    | { status: 'ready'; problem: Problem; misfits: Misfit[]; incomplete: number[] }
    | { status: 'empty'; misfits: Misfit[]; incomplete: number[] }
    | { status: 'fabric-incomplete' }
    | { status: 'too-many-pieces'; pieces: number };

export interface Placement {
    part: number;
    copy: number;
    /** Distance from the left edge of the roll. */
    x: number;
    /** Distance from the start of the roll. */
    y: number;
    across: number;
    along: number;
    turned: boolean;
}

export interface Layout {
    placements: Placement[];
    /** Roll length used, from the start to the end of the last piece. */
    length: number;
}

/** Size of the cloth for one side: the panel, both padded edges, both allowances. */
export function cutSize(side: number, thickness: number, allowance: number): number {
    return side + 2 * thickness + 2 * allowance;
}

/** Checks the plan and turns parts into separate pieces to place. */
export function prepare(plan: Plan): Preparation {
    if (!isFabricComplete(plan)) {
        return { status: 'fabric-incomplete' };
    }
    const { fabric } = plan;
    const rollWidth = fabric.rollWidth ?? 0;
    const gap = fabric.gap ?? 0;
    const repeatAlong = fabric.repeatAlong ?? 0;
    const repeatAcross = fabric.repeatAcross ?? 0;
    const pieces: Piece[] = [];
    const misfits: Misfit[] = [];
    const incomplete: number[] = [];
    let total = 0;

    const makePose = (across: number, along: number, turned: boolean): Pose => ({
        across,
        along,
        cellAcross: roundUpTo(across + gap, repeatAcross || 1),
        cellAlong: roundUpTo(along + gap, repeatAlong || 1),
        maxX: Math.floor((rollWidth - across) / (repeatAcross || 1)) * (repeatAcross || 1),
        turned,
    });

    plan.parts.forEach((part, index) => {
        if (!isPartComplete(part)) {
            incomplete.push(index);
            return;
        }
        const quantity = part.quantity ?? 0;
        total += quantity;
        const along = cutSize(part.length ?? 0, part.thickness ?? 0, plan.allowance ?? 0);
        const across = cutSize(part.width ?? 0, part.thickness ?? 0, plan.allowance ?? 0);
        const mayTurn = !part.keepDirection && !isFabricDirectional(fabric);
        const poses: Pose[] = [];
        if (across <= rollWidth) {
            poses.push(makePose(across, along, false));
        }
        if (mayTurn && along !== across && along <= rollWidth) {
            poses.push(makePose(along, across, true));
        }
        if (poses.length === 0) {
            misfits.push({
                part: index,
                reason: !mayTurn && along <= rollWidth ? 'too-wide-unless-turned' : 'too-wide',
                across: mayTurn ? Math.min(across, along) : across,
            });
            return;
        }
        // Past the limit only the count matters, so do not build a huge list.
        for (let copy = 0; copy < quantity && total <= LIMITS.pieces; copy += 1) {
            pieces.push({ part: index, poses });
        }
    });

    if (total > LIMITS.pieces) {
        return { status: 'too-many-pieces', pieces: total };
    }
    if (pieces.length === 0) {
        return { status: 'empty', misfits, incomplete };
    }
    const cellWidth = Math.max(
        ...pieces.flatMap((piece) => piece.poses.map((pose) => pose.maxX + pose.cellAcross)),
    );
    return {
        status: 'ready',
        problem: { rollWidth, cellWidth, repeatAlong, repeatAcross, pieces },
        misfits,
        incomplete,
    };
}
