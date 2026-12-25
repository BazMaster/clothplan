import { checkLayout } from '../core/check.ts';
import { prepare } from '../core/problem.ts';
import { search } from '../core/search.ts';
import type { Answer, Request } from './messages.ts';

/** Time only limits how often the page is updated. It never changes the result. */
const PAUSE_MS = 120;

function answer(message: Answer): void {
    self.postMessage(message);
}

self.addEventListener('message', ({ data: { id, plan } }: MessageEvent<Request>) => {
    const prepared = prepare(plan);
    if (prepared.status !== 'ready') {
        return;
    }
    const misfits = prepared.misfits.map(({ part }) => part);
    let last = -Infinity;
    for (const step of search(prepared.problem)) {
        if (!step.done && performance.now() - last < PAUSE_MS) {
            continue;
        }
        // Wrong cutting maps cost real cloth, so nothing unchecked reaches the page.
        const mistakes = checkLayout(plan, step.layout, misfits);
        if (mistakes.length > 0) {
            answer({ id, error: mistakes.join('; ') });
            return;
        }
        last = performance.now();
        answer({ id, step });
    }
});
