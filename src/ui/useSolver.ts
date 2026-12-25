import { onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue';
import type { Plan } from '../core/plan.ts';
import type { SearchStep } from '../core/search.ts';
import type { Answer, Request } from '../worker/messages.ts';

/** Typing a number changes the plan several times. Wait for a short pause. */
const PAUSE_MS = 180;

/**
 * Everything that changes the layout. A new name, price or unit is not here,
 * so typing a name does not start the search again.
 */
function layoutKey({ allowance, fabric, parts }: Plan): string {
    const { rollWidth, directional, repeatAlong, repeatAcross, gap } = fabric;
    return JSON.stringify([
        [allowance, rollWidth, directional, repeatAlong, repeatAcross, gap],
        parts.map((part) => [
            part.length,
            part.width,
            part.thickness,
            part.quantity,
            part.keepDirection,
        ]),
    ]);
}

export interface Solved {
    /** The plan this result belongs to. The fields may already show a newer one. */
    plan: Plan;
    step: SearchStep;
}

/**
 * Keeps the result in step with the plan. A search cannot hear a new message
 * while it runs, so a changed plan stops the old worker and starts another one.
 */
export function useSolver(getPlan: () => Plan | null, createWorker: () => Worker) {
    const solved = shallowRef<Solved | null>(null);
    const failed = ref(false);
    let worker: Worker | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current = 0;
    let latest: Plan | null = null;
    let key = '';

    const stop = (): void => {
        clearTimeout(timer);
        worker?.terminate();
        worker = undefined;
        current += 1;
    };

    const start = (plan: Plan): void => {
        const id = current;
        worker = createWorker();
        worker.addEventListener('message', ({ data }: MessageEvent<Answer>) => {
            if (data.id !== current) {
                return;
            }
            if ('error' in data) {
                failed.value = true;
                solved.value = null;
                return;
            }
            solved.value = { plan: latest ?? plan, step: data.step };
        });
        worker.addEventListener('error', () => {
            if (id === current) {
                failed.value = true;
                solved.value = null;
            }
        });
        worker.postMessage({ id, plan } satisfies Request);
    };

    watch(
        getPlan,
        (plan, before) => {
            const nextKey = plan === null ? '' : layoutKey(plan);
            latest = plan;
            if (plan !== null && nextKey === key) {
                if (solved.value) {
                    solved.value = { ...solved.value, plan };
                }
                return;
            }
            key = nextKey;
            stop();
            failed.value = false;
            if (plan === null) {
                solved.value = null;
                return;
            }
            timer = setTimeout(() => {
                start(plan);
            }, before === undefined ? 0 : PAUSE_MS);
        },
        { immediate: true },
    );
    onScopeDispose(stop);

    return { solved, failed } satisfies { solved: Ref<Solved | null>; failed: Ref<boolean> };
}
