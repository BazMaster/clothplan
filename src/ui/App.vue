<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { prepare } from '../core/problem.ts';
import { summarise } from '../core/summary.ts';
import { fromSteps, type BuyUnit, type LengthUnit } from '../core/units.ts';
import { formatNumber, language, LANGUAGES, t, tn, type TextKey } from '../i18n/index.ts';
import FabricForm from './FabricForm.vue';
import PartsEditor from './PartsEditor.vue';
import ResultPanel from './ResultPanel.vue';
import {
    chooseLanguage,
    chooseTheme,
    isVisiting,
    keepVisited,
    leaveVisited,
    linkProblem,
    plan,
    takeBack,
    theme,
    THEMES,
    toPlain,
    undo,
    type Theme,
} from './store.ts';
import UnitPicker from './UnitPicker.vue';
import { useSolver } from './useSolver.ts';

const THEME_NAMES: Record<Theme, TextKey> = {
    auto: 'themeAuto',
    light: 'themeLight',
    dark: 'themeDark',
};

const current = computed(() => {
    const copy = toPlain(plan);
    return { plan: copy, preparation: prepare(copy) };
});
const { solved, failed } = useSolver(
    () => (current.value.preparation.status === 'ready' ? current.value.plan : null),
    () => new Worker(new URL('../worker/solver.worker.ts', import.meta.url), { type: 'module' }),
);
const summary = computed(() =>
    solved.value
        ? summarise(solved.value.plan, solved.value.step.layout, solved.value.step.bound)
        : null,
);

const lengthUnits = computed<{ value: LengthUnit; name: string }[]>(() => [
    { value: 'mm', name: t('unitMm') },
    { value: 'cm', name: t('unitCm') },
    { value: 'in', name: t('unitIn') },
]);
const buyUnits = computed<{ value: BuyUnit; name: string }[]>(() => [
    { value: 'm', name: t('buyMetres') },
    { value: 'yd', name: t('buyYards') },
]);
const buyText = computed(() => {
    if (!solved.value || !summary.value) {
        return '';
    }
    const amount = fromSteps(summary.value.buy, solved.value.plan.buyUnit);
    const word = tn(solved.value.plan.buyUnit === 'm' ? 'metres' : 'yards', amount);
    return `${t('resultTitle')} ${formatNumber(amount, 3)} ${word}`;
});

/** The bar with the answer is useful only while the answer itself is off screen. */
const isResultVisible = ref(false);
const watcher = new IntersectionObserver(([entry]) => {
    isResultVisible.value = entry?.isIntersecting ?? false;
});
onMounted(() => {
    const result = document.getElementById('result');
    if (result) {
        watcher.observe(result);
    }
});
onBeforeUnmount(() => {
    watcher.disconnect();
});

/** Moves by hand, because the address after # is reserved for shared plans. */
function goToResult(): void {
    const result = document.getElementById('result');
    result?.focus({ preventScroll: true });
    result?.scrollIntoView();
}
</script>

<template>
    <a class="skip" href="#result" @click.prevent="goToResult">{{ t('skip') }}</a>
    <header class="top">
        <div>
            <h1>{{ t('title') }}</h1>
            <p>{{ t('tagline') }}</p>
        </div>
        <div class="settings no-print">
            <label>
                <span>{{ t('language') }}</span>
                <select
                    :value="language"
                    @change="chooseLanguage(($event.target as HTMLSelectElement).value)"
                >
                    <option
                        v-for="item in LANGUAGES"
                        :key="item.code"
                        :value="item.code"
                        :lang="item.code"
                    >
                        {{ item.name }}
                    </option>
                </select>
            </label>
            <label>
                <span>{{ t('theme') }}</span>
                <select
                    :value="theme"
                    @change="chooseTheme(($event.target as HTMLSelectElement).value as Theme)"
                >
                    <option v-for="name in THEMES" :key="name" :value="name">
                        {{ t(THEME_NAMES[name]) }}
                    </option>
                </select>
            </label>
        </div>
    </header>

    <div class="notices no-print" role="status">
        <div v-if="isVisiting" class="notice">
            <p>{{ t('sharedOpened') }}</p>
            <button type="button" @click="keepVisited">{{ t('sharedKeep') }}</button>
            <button type="button" @click="leaveVisited">{{ t('sharedBack') }}</button>
        </div>
        <div v-if="linkProblem" class="notice bad">
            <p>{{ t(linkProblem) }}</p>
            <button type="button" @click="linkProblem = null">{{ t('close') }}</button>
        </div>
        <div v-if="undo" class="notice">
            <p>{{ undo.message }}</p>
            <button type="button" @click="takeBack">{{ t('undo') }}</button>
        </div>
    </div>

    <main>
        <div class="inputs no-print">
            <div class="pickers">
                <UnitPicker v-model="plan.unit" :label="t('units')" :options="lengthUnits" />
                <UnitPicker v-model="plan.buyUnit" :label="t('buyIn')" :options="buyUnits" />
            </div>
            <PartsEditor />
            <FabricForm />
        </div>
        <ResultPanel
            :preparation="current.preparation"
            :solved="solved"
            :summary="summary"
            :failed="failed"
        />
    </main>
    <footer>{{ t('footer') }}</footer>
    <a
        v-if="buyText && !isResultVisible"
        class="phone-bar no-print"
        href="#result"
        @click.prevent="goToResult"
    >{{ buyText }}</a>
</template>
