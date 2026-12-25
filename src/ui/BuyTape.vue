<script setup lang="ts">
import { computed } from 'vue';
import type { Summary } from '../core/summary.ts';
import { fromSteps, type BuyUnit } from '../core/units.ts';
import { formatNumber } from '../i18n/index.ts';

const props = defineProps<{ summary: Summary; unit: BuyUnit }>();

const total = computed(() => fromSteps(props.summary.buy, props.unit));
const usedShare = computed(() => (props.summary.used / props.summary.buy) * 100);

/** Marks for whole metres or yards, but never more than about ten numbers. */
const marks = computed(() => {
    const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((size) => total.value / size <= 10) ?? 1_000;
    const small = step / (step === 5 || step === 50 || step === 500 ? 5 : 10);
    const count = Math.floor(total.value / small + 1e-9);
    return Array.from({ length: count }, (_, index) => {
        const isBig = (index + 1) % Math.round(step / small) === 0;
        const place = ((index + 1) * small * 100) / total.value;
        return {
            place,
            isBig,
            text: isBig && place < 97 ? formatNumber((index + 1) * small) : '',
        };
    });
});
</script>

<template>
    <div class="tape" aria-hidden="true">
        <div class="tape-spare" :style="{ left: `${usedShare}%` }" />
        <span
            v-for="mark in marks"
            :key="mark.place"
            class="tape-mark"
            :class="{ big: mark.isBig }"
            :style="{ left: `${mark.place}%` }"
        >{{ mark.text }}</span>
    </div>
</template>
