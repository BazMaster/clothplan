import type { Problem } from '../../src/core/problem.ts';

/**
 * Finds the true shortest length for a few small pieces by trying every place on
 * a grid. Slow and simple on purpose: it is used to judge the real algorithm.
 */
export function shortestLength(problem: Problem, grid: number): number {
    const { pieces } = problem;
    let best = Infinity;
    const placed: { x: number; y: number; w: number; h: number }[] = [];

    const visit = (index: number, length: number): void => {
        if (length >= best) {
            return;
        }
        const piece = pieces[index];
        if (!piece) {
            best = length;
            return;
        }
        for (const pose of piece.poses) {
            const stepX = problem.repeatAcross || grid;
            const stepY = problem.repeatAlong || grid;
            for (let y = 0; y + pose.along < best; y += stepY) {
                for (let x = 0; x <= pose.maxX; x += stepX) {
                    const free = placed.every(
                        (other) =>
                            x >= other.x + other.w ||
                            other.x >= x + pose.cellAcross ||
                            y >= other.y + other.h ||
                            other.y >= y + pose.cellAlong,
                    );
                    if (free) {
                        placed.push({ x, y, w: pose.cellAcross, h: pose.cellAlong });
                        visit(index + 1, Math.max(length, y + pose.along));
                        placed.pop();
                    }
                }
            }
        }
    };
    visit(0, 0);
    return best;
}
