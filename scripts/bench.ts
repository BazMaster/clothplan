/**
 * Measures how good and how fast the packer is. Run it with `npm run bench`.
 * Every number about quality or speed in the README comes from this script.
 */
import { cpus } from 'node:os';
import { checkLayout } from '../src/core/check.ts';
import type { Plan } from '../src/core/plan.ts';
import { prepare } from '../src/core/problem.ts';
import { search } from '../src/core/search.ts';
import { fromSteps } from '../src/core/units.ts';
import { JOBS, KNOWN_LENGTH_PER_PIECE, plansWithKnownLength, randomPlan } from '../tests/support/plans.ts';

interface Run {
    pieces: number;
    first: number;
    last: number;
    bound: number;
    firstMs: number;
    totalMs: number;
}

function run(plan: Plan): Run | null {
    const prepared = prepare(plan);
    if (prepared.status !== 'ready') {
        return null;
    }
    const started = performance.now();
    let first = 0;
    let firstMs = 0;
    let last = { length: 0, bound: 0 };
    for (const step of search(prepared.problem)) {
        if (first === 0) {
            first = step.layout.length;
            firstMs = performance.now() - started;
        }
        last = { length: step.layout.length, bound: step.bound };
        const mistakes = checkLayout(plan, step.layout, prepared.misfits.map(({ part }) => part));
        if (mistakes.length > 0) {
            throw new Error(`The layout is wrong: ${mistakes.join('; ')}`);
        }
    }
    return {
        pieces: prepared.problem.pieces.length,
        first,
        last: last.length,
        bound: last.bound,
        firstMs,
        totalMs: performance.now() - started,
    };
}

const metres = (steps: number): string => `${fromSteps(steps, 'm').toFixed(2)} m`;
const percent = (part: number, whole: number): string => `${((part / whole - 1) * 100).toFixed(1)}%`;
const average = (values: number[]): number =>
    values.reduce((sum, value) => sum + value, 0) / values.length;

function row(name: string, result: Run): void {
    console.log(
        [
            name.padEnd(40),
            String(result.pieces).padStart(6),
            metres(result.first).padStart(9),
            metres(result.last).padStart(9),
            metres(result.bound).padStart(9),
            percent(result.last, result.bound).padStart(7),
            `${result.firstMs.toFixed(0)} ms`.padStart(8),
            `${result.totalMs.toFixed(0)} ms`.padStart(8),
        ].join('  '),
    );
}

function group(name: string, plans: Plan[]): void {
    const runs = plans.map(run).filter((result) => result !== null);
    const above = runs.map((result) => result.last / result.bound - 1);
    console.log(
        `${name}: ${runs.length} plans, ` +
            `average ${(average(above) * 100).toFixed(1)}% above the bound, ` +
            `worst ${(Math.max(...above) * 100).toFixed(1)}%, ` +
            `${above.filter((value) => value === 0).length} equal to the bound, ` +
            `search saved ${((1 - average(runs.map((r) => r.last / r.first))) * 100).toFixed(1)}% on average, ` +
            `slowest ${(Math.max(...runs.map((r) => r.totalMs)) / 1000).toFixed(1)} s`,
    );
}

const seeds = (count: number): number[] => Array.from({ length: count }, (_, index) => index + 1);
const started = performance.now();

console.log(`Node ${process.version}, ${cpus()[0]?.model.trim() ?? 'unknown processor'}\n`);
run(randomPlan(1)); // Warm up, so the first row is not slower than the others.
console.log(
    `${'Job'.padEnd(40)}  pieces      first       last      bound    above  first at     total`,
);
for (const [name, plan] of Object.entries(JOBS)) {
    const result = run(plan);
    if (result) {
        row(name, result);
    }
}

console.log('\nBound = a length that no layout can beat. The real minimum may be longer.');
group('\nRandom jobs', seeds(12).map(randomPlan));

console.log(`\nCloth cut without waste (the bound is the real minimum, ${KNOWN_LENGTH_PER_PIECE} mm per piece):`);
for (const directional of [true, false]) {
    for (const pieces of [10, 30, 100]) {
        group(
            `  ${pieces} pieces, ${directional ? 'fixed direction' : 'may turn'}`,
            seeds(2).map((seed) => plansWithKnownLength(seed, pieces, directional)),
        );
    }
}
console.log(`\nAll layouts passed the checker. Total time ${((performance.now() - started) / 1000).toFixed(0)} s.`);
