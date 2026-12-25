import { nextTick, reactive, ref, watch } from 'vue';
import { LIMITS, type Plan } from '../core/plan.ts';
import { detectLanguage, isLanguage, language, t } from '../i18n/index.ts';
import { decodePlan, encodePlan, planFromHash } from '../share/codec.ts';
import { emptyPlan, examplePlan, newPart } from './example.ts';
import { readStored, writeStored } from './storage.ts';

export type Theme = 'auto' | 'light' | 'dark';
export const THEMES: readonly Theme[] = ['auto', 'light', 'dark'];

/** The plan on the page. Components read it and change it directly. */
export const plan = reactive<Plan>(emptyPlan());
export const theme = ref<Theme>('auto');

/** true while the page shows a plan from a link and the person has another one saved. */
export const isVisiting = ref(false);
export const linkProblem = ref<'linkDamaged' | 'linkVersion' | null>(null);

/** Message after a step that removed data, with the plan as it was before. */
export const undo = ref<{ message: string; before: Plan } | null>(null);

function show(next: Plan): void {
    Object.assign(plan, toPlain(next));
}

/**
 * A copy without Vue wrappers. Workers cannot take them.
 * It reads every value through Vue, so a computed value that calls it is updated.
 */
export function toPlain(source: Plan): Plan {
    return {
        ...source,
        fabric: { ...source.fabric },
        parts: source.parts.map((part) => ({ ...part })),
    };
}

export function savedPlan(): Plan | null {
    const text = readStored('plan');
    const result = text === null ? null : decodePlan(text);
    return result?.ok ? result.plan : null;
}

function openLink(): boolean {
    const result = planFromHash(location.hash);
    linkProblem.value = null;
    if (result === null) {
        return false;
    }
    if (!result.ok) {
        linkProblem.value = result.reason === 'other-version' ? 'linkVersion' : 'linkDamaged';
        clearHash();
        return false;
    }
    const saved = savedPlan();
    isVisiting.value = saved !== null && encodePlan(saved) !== encodePlan(result.plan);
    show(result.plan);
    if (!isVisiting.value) {
        clearHash();
    }
    return true;
}

function clearHash(): void {
    history.replaceState(null, '', location.pathname + location.search);
}

export function keepVisited(): void {
    isVisiting.value = false;
    writeStored('plan', encodePlan(plan));
    clearHash();
}

export function leaveVisited(): void {
    isVisiting.value = false;
    show(savedPlan() ?? examplePlan());
    clearHash();
}

/** Runs a step that removes data and offers to take it back. */
async function withUndo(message: string, step: () => void): Promise<void> {
    const before = toPlain(plan);
    step();
    await nextTick();
    undo.value = { message, before };
}

export function takeBack(): void {
    if (undo.value) {
        show(undo.value.before);
        undo.value = null;
    }
}

export function addPart(): void {
    if (plan.parts.length < LIMITS.parts) {
        plan.parts.push(newPart(Math.max(0, ...plan.parts.map((part) => part.id)) + 1));
    }
}

export function removePart(index: number): Promise<void> {
    return withUndo(t('partRemoved', { n: index + 1 }), () => {
        plan.parts.splice(index, 1);
    });
}

export function clearPlan(): Promise<void> {
    return withUndo(t('cleared'), () => {
        show({ ...emptyPlan(), unit: plan.unit, buyUnit: plan.buyUnit });
    });
}

export function loadExample(): Promise<void> {
    return withUndo(t('exampleLoaded'), () => {
        show({ ...examplePlan(), unit: plan.unit, buyUnit: plan.buyUnit });
    });
}

/** Reads saved settings and the address, then starts saving changes. */
export function startStore(): void {
    const savedLanguage = readStored('language');
    language.value = isLanguage(savedLanguage)
        ? savedLanguage
        : detectLanguage(navigator.languages);
    const savedTheme = THEMES.find((name) => name === readStored('theme'));
    theme.value = savedTheme ?? 'auto';

    if (!openLink()) {
        show(savedPlan() ?? examplePlan());
    }
    window.addEventListener('hashchange', openLink);

    watch(
        language,
        (code) => {
            document.documentElement.lang = code;
            document.title = `ClothPlan: ${t('tagline')}`;
        },
        { immediate: true },
    );
    watch(
        theme,
        (name) => {
            document.documentElement.dataset.theme = name;
        },
        { immediate: true },
    );
    watch(plan, () => {
        undo.value = null;
        if (!isVisiting.value) {
            writeStored('plan', encodePlan(plan));
        }
    });
}

export function chooseLanguage(code: string): void {
    if (isLanguage(code)) {
        language.value = code;
        writeStored('language', code);
    }
}

export function chooseTheme(name: Theme): void {
    theme.value = name;
    writeStored('theme', name);
}
