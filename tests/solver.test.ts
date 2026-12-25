import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef, type EffectScope } from 'vue';
import type { Plan } from '../src/core/plan.ts';
import type { SearchStep } from '../src/core/search.ts';
import { useSolver } from '../src/ui/useSolver.ts';
import type { Answer, Request } from '../src/worker/messages.ts';
import { makePart, makePlan } from './support/plans.ts';

/** Stands in for a browser worker, so the test decides when answers come. */
class FakeWorker extends EventTarget {
    static all: FakeWorker[] = [];
    request: Request | null = null;
    stopped = false;

    constructor() {
        super();
        FakeWorker.all.push(this);
    }
    postMessage(request: Request): void {
        this.request = request;
    }
    terminate(): void {
        this.stopped = true;
    }
    answer(length: number): void {
        const step: SearchStep = { layout: { placements: [], length }, bound: 1, progress: 1, done: true };
        const data: Answer = { id: this.request?.id ?? -1, step };
        this.dispatchEvent(new MessageEvent('message', { data }));
    }
}

const planOf = (length: number, name = 'Seat'): Plan => makePlan([makePart({ name, length, width: 100 })]);

describe('useSolver', () => {
    let scope: EffectScope;
    beforeEach(() => {
        vi.useFakeTimers();
        FakeWorker.all = [];
        scope = effectScope();
    });
    afterEach(() => {
        scope.stop();
        vi.useRealTimers();
    });

    function start(first: Plan | null) {
        const plan = shallowRef(first);
        const solver = scope.run(() =>
            useSolver(() => plan.value, () => new FakeWorker() as unknown as Worker),
        );
        if (!solver) {
            throw new Error('No solver');
        }
        vi.runAllTimers();
        const change = async (next: Plan | null) => {
            plan.value = next;
            await nextTick();
            vi.runAllTimers();
        };
        return { ...solver, change };
    }

    it('ignores an old answer that comes late', async () => {
        const { solved, change } = start(planOf(100));
        await change(planOf(200));
        const [old, fresh] = FakeWorker.all;
        expect(old?.stopped).toBe(true);
        old?.answer(111);
        expect(solved.value).toBeNull();
        fresh?.answer(222);
        old?.answer(111);
        expect(solved.value?.step.layout.length).toBe(222);
    });

    it('does not search again for a new name, but shows it', async () => {
        const { solved, change } = start(planOf(100));
        FakeWorker.all[0]?.answer(100);
        await change(planOf(100, 'Back'));
        expect(FakeWorker.all).toHaveLength(1);
        expect(solved.value?.plan.parts[0]?.name).toBe('Back');
    });

    it('clears the result when the plan cannot be calculated', async () => {
        const { solved, change } = start(planOf(100));
        FakeWorker.all[0]?.answer(100);
        await change(null);
        expect(solved.value).toBeNull();
        await change(planOf(100));
        expect(FakeWorker.all).toHaveLength(2);
    });

    it('reports a crashed worker', () => {
        const { failed } = start(planOf(100));
        FakeWorker.all[0]?.dispatchEvent(new Event('error'));
        expect(failed.value).toBe(true);
    });
});
