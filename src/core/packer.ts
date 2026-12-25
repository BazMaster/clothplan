import type { Problem } from './problem.ts';

/** Which way to put a piece: let the packer choose, or force one pose. */
export const ANY_POSE = -1;

/**
 * Lays pieces on the roll by filling gaps.
 *
 * The front edge of the used cloth looks like a city skyline: flat steps of
 * different heights. The lowest step is the next gap to fill. The packer takes
 * the first piece in the given order that fits its width, but prefers a piece
 * that fills the width exactly. If nothing fits, the gap is lost and closed.
 *
 * Cell sizes are whole pattern repeats, so every step begins on the pattern
 * grid, and pieces placed against the steps match the pattern for free.
 */
export class Packer {
    readonly x: Float64Array;
    readonly y: Float64Array;
    readonly pose: Int8Array;
    /** Roll length used by the last packing. */
    length = 0;
    /** Average height of the front edge. Lower means a tighter packing. */
    average = 0;

    private readonly problem: Problem;
    private readonly waiting: Int32Array;
    /** Cell width and last start of pose 0 and pose 1 of every piece, side by side. */
    private readonly widths: Float64Array;
    private readonly lastStarts: Float64Array;
    /** Left end of each step. One more entry marks the edge of the roll. */
    private readonly left: Float64Array;
    private readonly height: Float64Array;
    private steps = 0;

    constructor(problem: Problem) {
        const count = problem.pieces.length;
        this.problem = problem;
        this.x = new Float64Array(count);
        this.y = new Float64Array(count);
        this.pose = new Int8Array(count);
        this.waiting = new Int32Array(count);
        // Flat arrays make the search several times faster than reading objects.
        this.widths = new Float64Array(2 * count).fill(Infinity);
        this.lastStarts = new Float64Array(2 * count);
        problem.pieces.forEach(({ poses }, piece) => {
            poses.forEach((pose, index) => {
                this.widths[2 * piece + index] = pose.cellAcross;
                this.lastStarts[2 * piece + index] = pose.maxX;
            });
        });
        // One piece turns one step into two at most.
        this.left = new Float64Array(count + 3);
        this.height = new Float64Array(count + 3);
    }

    pack(order: Int32Array, wanted: Int8Array): void {
        const { left, height, waiting } = this;
        left[0] = 0;
        height[0] = 0;
        left[1] = this.problem.cellWidth;
        this.steps = 1;
        this.length = 0;
        waiting.set(order);
        let count = order.length;

        while (count > 0) {
            const gap = this.lowestStep();
            const place = this.findPiece(gap, count, wanted);
            if (place === -1) {
                this.closeGap(gap);
                continue;
            }
            this.put(waiting[place] ?? 0, gap);
            waiting.copyWithin(place, place + 1, count);
            count -= 1;
        }

        let area = 0;
        for (let step = 0; step < this.steps; step += 1) {
            area += (height[step] ?? 0) * ((left[step + 1] ?? 0) - (left[step] ?? 0));
        }
        this.average = area / this.problem.cellWidth;
    }

    private lowestStep(): number {
        let lowest = 0;
        for (let step = 1; step < this.steps; step += 1) {
            if ((this.height[step] ?? 0) < (this.height[lowest] ?? 0)) {
                lowest = step;
            }
        }
        return lowest;
    }

    /** Returns a place in `waiting`, or -1. Saves the chosen pose in `this.pose`. */
    private findPiece(gap: number, count: number, wanted: Int8Array): number {
        const { waiting, widths, lastStarts } = this;
        const start = this.left[gap] ?? 0;
        const width = (this.left[gap + 1] ?? 0) - start;
        let found = -1;
        for (let place = 0; place < count; place += 1) {
            const piece = waiting[place] ?? 0;
            const only = wanted[piece] ?? ANY_POSE;
            for (let index = 0; index < 2; index += 1) {
                const across = widths[2 * piece + index] ?? Infinity;
                if (
                    across > width ||
                    start > (lastStarts[2 * piece + index] ?? 0) ||
                    (only !== ANY_POSE && only !== index)
                ) {
                    continue;
                }
                if (across === width) {
                    this.pose[piece] = index;
                    return place;
                }
                if (found === -1) {
                    this.pose[piece] = index;
                    found = place;
                }
            }
        }
        return found;
    }

    /** Puts the piece at the side of the gap where the edge comes out more even. */
    private put(piece: number, gap: number): void {
        const pose = this.problem.pieces[piece]?.poses[this.pose[piece] ?? 0];
        if (!pose) {
            throw new Error('The packer chose a pose that does not exist');
        }
        const start = this.left[gap] ?? 0;
        const y = this.height[gap] ?? 0;
        const end = y + pose.cellAlong;
        const right = (this.left[gap + 1] ?? 0) - pose.cellAcross;
        const goRight =
            right <= pose.maxX &&
            Math.abs(this.levelOf(gap + 1) - end) < Math.abs(this.levelOf(gap - 1) - end);
        const x = goRight ? right : start;
        this.x[piece] = x;
        this.y[piece] = y;
        this.length = Math.max(this.length, y + pose.along);
        this.split(gap, x, x + pose.cellAcross, end);
        this.joinEqualSteps();
    }

    /** Height next to a gap. The edges of the roll are "far away". */
    private levelOf(step: number): number {
        return step < 0 || step >= this.steps ? Number.MAX_VALUE : (this.height[step] ?? 0);
    }

    /** Lifts the gap to its lower neighbour. The cloth under it is waste. */
    private closeGap(gap: number): void {
        if (this.steps === 1) {
            throw new Error('A piece that does not fit the roll reached the packer');
        }
        this.height[gap] = Math.min(this.levelOf(gap - 1), this.levelOf(gap + 1));
        this.joinEqualSteps();
    }

    /** Raises the part of a step between `from` and `to`. The rest stays a gap. */
    private split(step: number, from: number, to: number, level: number): void {
        const { left, height } = this;
        const start = left[step] ?? 0;
        const end = left[step + 1] ?? 0;
        const old = height[step] ?? 0;
        if (from === start && to === end) {
            height[step] = level;
            return;
        }
        left.copyWithin(step + 1, step, this.steps + 1);
        height.copyWithin(step + 1, step, this.steps);
        this.steps += 1;
        left[step + 1] = from === start ? to : from;
        height[step] = from === start ? level : old;
        height[step + 1] = from === start ? old : level;
    }

    private joinEqualSteps(): void {
        const { left, height } = this;
        const edge = left[this.steps] ?? 0;
        let last = 0;
        for (let step = 1; step < this.steps; step += 1) {
            if (height[step] !== height[last]) {
                last += 1;
                left[last] = left[step] ?? 0;
                height[last] = height[step] ?? 0;
            }
        }
        this.steps = last + 1;
        left[this.steps] = edge;
    }
}
