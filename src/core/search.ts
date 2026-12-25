import { lowerBound } from './bound.ts';
import type { Layout, Piece, Placement, Problem } from './problem.ts';
import { createRandom } from './random.ts';
import { ANY_POSE, Packer } from './packer.ts';

export interface SearchStep {
    layout: Layout;
    bound: number;
    /** From 0 to 1. */
    progress: number;
    done: boolean;
}

/**
 * The amount of work is fixed in advance, never measured with a clock.
 * That is why the same plan gives the same map on a slow and on a fast computer.
 */
const PLACEMENT_BUDGET = 1_000_000;
const MAX_TRIES = 60_000;
/** How many past results the search compares with. See `improve`. */
const MEMORY = 40;
const REPORT_EVERY = 500;
const SEED = 20_260;

interface Candidate {
    order: Int32Array;
    /** Forced pose for each piece, or ANY_POSE. */
    wanted: Int8Array;
    length: number;
    cost: number;
}

/** Yields the first layout at once, then every report with the best one so far. */
export function* search(
    problem: Problem,
    budget = PLACEMENT_BUDGET,
): Generator<SearchStep, void> {
    const bound = lowerBound(problem);
    const packer = new Packer(problem);
    const start = firstCandidate(problem, packer);
    if (start.length === bound) {
        yield { layout: toLayout(problem, packer, start), bound, progress: 1, done: true };
        return;
    }
    yield { layout: toLayout(problem, packer, start), bound, progress: 0, done: false };
    yield* improve(problem, packer, start, bound, budget);
}

/** Runs the whole search and returns only the last step. */
export function solve(problem: Problem, budget = PLACEMENT_BUDGET): SearchStep {
    let last: SearchStep | undefined;
    for (const step of search(problem, budget)) {
        last = step;
    }
    if (!last) {
        throw new Error('The search gave no result');
    }
    return last;
}

/** Tries a few natural orders, big pieces first, and keeps the best. */
function firstCandidate(problem: Problem, packer: Packer): Candidate {
    const { pieces } = problem;
    const first = (piece: Piece) => {
        const { cellAcross = 0, cellAlong = 0 } = piece.poses[0] ?? {};
        return { across: cellAcross, along: cellAlong };
    };
    const sizes: ((piece: Piece) => number)[] = [
        (piece) => first(piece).along,
        (piece) => first(piece).across,
        (piece) => first(piece).across * first(piece).along,
        (piece) => Math.max(first(piece).across, first(piece).along),
        (piece) => first(piece).across + first(piece).along,
    ];
    let best: Candidate | undefined;
    for (const size of sizes) {
        const order = Int32Array.from(
            pieces
                .map((piece, index) => ({ index, part: piece.part, size: size(piece) }))
                .sort((a, b) => b.size - a.size || a.part - b.part || a.index - b.index)
                .map(({ index }) => index),
        );
        for (const pose of [ANY_POSE, 0, 1]) {
            const candidate = measure(packer, order, Int8Array.from(pieces, ({ poses }) => (poses.length > 1 ? pose : ANY_POSE)));
            if (!best || isBetter(candidate, best)) {
                best = candidate;
            }
        }
    }
    if (!best) {
        throw new Error('There is nothing to place');
    }
    return best;
}

/**
 * Local search: change the order a little, pack again, keep the change if it is
 * not worse than the current result OR than the result MEMORY tries ago.
 * The second rule ("late acceptance") lets the search leave a dead end.
 */
function* improve(
    problem: Problem,
    packer: Packer,
    start: Candidate,
    bound: number,
    budget: number,
): Generator<SearchStep, void> {
    const random = createRandom(SEED);
    const tries = Math.min(MAX_TRIES, Math.floor(budget / problem.pieces.length));
    const past = new Float64Array(MEMORY).fill(start.cost);
    let current = start;
    let best = start;
    let changed = false;

    for (let attempt = 1; attempt <= tries && best.length > bound; attempt += 1) {
        const next = change(problem, packer, current, random);
        const slot = attempt % MEMORY;
        if (next.cost <= current.cost || next.cost <= (past[slot] ?? 0)) {
            current = next;
        }
        past[slot] = current.cost;
        if (isBetter(current, best)) {
            best = current;
            changed = true;
        }
        if (attempt % REPORT_EVERY === 0 && changed) {
            changed = false;
            yield {
                layout: toLayout(problem, packer, best),
                bound,
                progress: attempt / tries,
                done: false,
            };
        }
    }
    yield { layout: toLayout(problem, packer, best), bound, progress: 1, done: true };
}

/** Makes a copy with one small change: swap two pieces, move one, or turn one. */
function change(
    problem: Problem,
    packer: Packer,
    from: Candidate,
    random: (limit: number) => number,
): Candidate {
    const order = from.order.slice();
    const wanted = from.wanted.slice();
    const count = order.length;
    const a = random(count);
    const piece = order[a] ?? 0;
    let b = random(count);
    // Two equal pieces change nothing, so look for a different one.
    for (let retry = 0; retry < 4 && samePart(problem, piece, order[b] ?? 0); retry += 1) {
        b = random(count);
    }
    const kind = random(5);

    if (kind === 0 && (problem.pieces[piece]?.poses.length ?? 0) > 1) {
        wanted[piece] = random(3) - 1;
    } else if (kind <= 2) {
        order[a] = order[b] ?? 0;
        order[b] = piece;
    } else if (a < b) {
        order.copyWithin(a, a + 1, b + 1);
        order[b] = piece;
    } else {
        order.copyWithin(b + 1, b, a);
        order[b] = piece;
    }
    return measure(packer, order, wanted);
}

function samePart(problem: Problem, a: number, b: number): boolean {
    return problem.pieces[a]?.part === problem.pieces[b]?.part;
}

function measure(packer: Packer, order: Int32Array, wanted: Int8Array): Candidate {
    packer.pack(order, wanted);
    // Many orders give the same length. The average height tells them apart.
    const cost = packer.length + packer.average / 4;
    return { order, wanted, length: packer.length, cost };
}

function isBetter(a: Candidate, b: Candidate): boolean {
    return a.length < b.length || (a.length === b.length && a.cost < b.cost);
}

/** Copies are numbered from the start of the roll, in the order a person cuts them. */
function toLayout(problem: Problem, packer: Packer, candidate: Candidate): Layout {
    packer.pack(candidate.order, candidate.wanted);
    const placements = problem.pieces
        .map((piece, index): Placement => {
            const pose = piece.poses[packer.pose[index] ?? 0];
            if (!pose) {
                throw new Error('The packer chose a pose that does not exist');
            }
            return {
                part: piece.part,
                copy: 0,
                x: packer.x[index] ?? 0,
                y: packer.y[index] ?? 0,
                across: pose.across,
                along: pose.along,
                turned: pose.turned,
            };
        })
        .sort((a, b) => a.y - b.y || a.x - b.x);
    const copies = new Map<number, number>();
    for (const placement of placements) {
        placement.copy = (copies.get(placement.part) ?? 0) + 1;
        copies.set(placement.part, placement.copy);
    }
    return { placements, length: packer.length };
}
