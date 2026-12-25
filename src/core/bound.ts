import type { Pose, Problem } from './problem.ts';

const MAX_COLUMNS = 12;

/**
 * A length that no layout can beat. It is the best of four simple arguments,
 * so a real layout may still be longer even when it is the shortest possible.
 */
export function lowerBound(problem: Problem): number {
    const { pieces } = problem;
    const poses = pieces.flatMap((piece) => piece.poses);

    // 1. The roll is at least as long as the longest piece.
    const longest = Math.max(...pieces.map((piece) => smallest(piece.poses, 'along')));

    // The next arguments count cells. A cell may stick out past its piece.
    const overhang = Math.max(...poses.map((pose) => pose.cellAlong - pose.along));
    const cells = Math.max(
        areaBound(problem),
        ...Array.from({ length: MAX_COLUMNS }, (_, index) => columnBound(problem, index + 1)),
        ...Array.from({ length: MAX_COLUMNS }, (_, index) => stackBound(problem, index + 1)),
    );
    const bound = Math.max(longest, cells - overhang);

    // With a pattern, a piece can only end at "whole repeats + its own length".
    const repeat = problem.repeatAlong;
    if (repeat === 0) {
        return bound;
    }
    return Math.min(
        ...poses.map(
            ({ along }) => along + Math.max(0, Math.ceil((bound - along) / repeat)) * repeat,
        ),
    );
}

/** 2. All cells together need this much area. BigInt keeps the sum exact. */
function areaBound({ cellWidth, pieces }: Problem): number {
    const area = pieces.reduce(
        (sum, { poses }) =>
            sum +
            poses
                .map((pose) => BigInt(pose.cellAcross) * BigInt(pose.cellAlong))
                .reduce((least, next) => (next < least ? next : least)),
        0n,
    );
    return Number(divideUp(area, BigInt(cellWidth)));
}

/**
 * 3. Look at any line across the roll. If at most `columns` pieces of some width
 * fit side by side, each of them uses 1/columns of that line, not just its width.
 * A width of exactly j/(columns + 1) of the roll keeps its real share.
 */
function columnBound({ cellWidth, pieces }: Problem, columns: number): number {
    const roll = BigInt(cellWidth);
    const count = BigInt(columns);
    // Shares are counted in 1 / (columns * (columns + 1)) of the roll width.
    const share = (pose: Pose): bigint => {
        const scaled = BigInt(pose.cellAcross) * (count + 1n);
        const whole = scaled / roll;
        return scaled % roll === 0n ? whole * count : whole * (count + 1n);
    };
    const total = pieces.reduce(
        (sum, { poses }) =>
            sum +
            poses
                .map((pose) => share(pose) * BigInt(pose.cellAlong))
                .reduce((least, next) => (next < least ? next : least)),
        0n,
    );
    return Number(divideUp(total, count * (count + 1n)));
}

/**
 * 4. If at most `columns` pieces fit side by side, the pieces can be sorted into
 * that many columns, and one column gets at least pieces / columns of them.
 * That column is at least as long as the shortest pieces put end to end.
 */
function stackBound({ cellWidth, pieces }: Problem, columns: number): number {
    const lengths = pieces
        .filter((piece) => smallest(piece.poses, 'cellAcross') * (columns + 1) > cellWidth)
        .map((piece) => smallest(piece.poses, 'cellAlong'))
        .sort((a, b) => a - b);
    return lengths
        .slice(0, Math.ceil(lengths.length / columns))
        .reduce((sum, length) => sum + length, 0);
}

function smallest(poses: Pose[], key: 'along' | 'cellAlong' | 'cellAcross'): number {
    return Math.min(...poses.map((pose) => pose[key]));
}

function divideUp(value: bigint, by: bigint): bigint {
    return (value + by - 1n) / by;
}
