// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { computed, nextTick } from 'vue';
import { planToHash } from '../src/share/codec.ts';
import {
    clearPlan,
    isVisiting,
    keepVisited,
    leaveVisited,
    linkProblem,
    plan,
    removePart,
    savedPlan,
    startStore,
    takeBack,
    toPlain,
    undo,
} from '../src/ui/store.ts';
import { makePart, makePlan } from './support/plans.ts';

const shared = makePlan([makePart({ name: 'From a link', length: 100, width: 100 })]);

describe('store', () => {
    beforeEach(() => {
        localStorage.clear();
        history.replaceState(null, '', '/');
        startStore();
    });

    it('starts with the example', () => {
        expect(plan.parts.map(({ name }) => name)).toContain('Seat');
        expect(isVisiting.value).toBe(false);
    });

    it('sees changes of every field through a plain copy', () => {
        const copy = computed(() => toPlain(plan));
        expect(copy.value.parts[0]?.length).toBe(plan.parts[0]?.length);
        if (plan.parts[0]) {
            plan.parts[0].length = 12_345;
        }
        plan.fabric.gap = 678;
        expect(copy.value.parts[0]?.length).toBe(12_345);
        expect(copy.value.fabric.gap).toBe(678);
    });

    it('takes back a removed part and a cleared plan', async () => {
        const names = plan.parts.map(({ name }) => name);
        await removePart(1);
        expect(plan.parts).toHaveLength(names.length - 1);
        takeBack();
        expect(plan.parts.map(({ name }) => name)).toEqual(names);
        await nextTick();
        await clearPlan();
        expect(plan.parts).toHaveLength(1);
        takeBack();
        expect(plan.parts.map(({ name }) => name)).toEqual(names);
        expect(undo.value).toBeNull();
    });

    it('does not save over the own plan while a shared one is open', async () => {
        plan.parts[0] = { ...makePart({ name: 'Mine', length: 1, width: 1 }) };
        await nextTick();
        location.hash = planToHash(shared);
        startStore();
        await nextTick();
        expect(isVisiting.value).toBe(true);
        expect(plan.parts[0]?.name).toBe('From a link');
        expect(savedPlan()?.parts[0]?.name).toBe('Mine');
        leaveVisited();
        expect(plan.parts[0]?.name).toBe('Mine');

        location.hash = planToHash(shared);
        startStore();
        keepVisited();
        expect(savedPlan()?.parts[0]?.name).toBe('From a link');
        expect(location.hash).toBe('');
    });

    it('reports a damaged link and shows the own plan', () => {
        location.hash = '#plan=1.zzz';
        startStore();
        expect(linkProblem.value).toBe('linkDamaged');
        expect(plan.parts.length).toBeGreaterThan(0);
    });
});
