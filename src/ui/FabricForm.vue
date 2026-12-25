<script setup lang="ts">
import { computed } from 'vue';
import { isFabricDirectional, LIMITS } from '../core/plan.ts';
import { fromSteps, STEPS_PER_YARD } from '../core/units.ts';
import { t } from '../i18n/index.ts';
import NumberField from './NumberField.vue';
import { plan } from './store.ts';

const YARD_IN_METRES = fromSteps(STEPS_PER_YARD, 'm');

/** The plan keeps the price per metre. The field shows it for the unit you buy in. */
const priceFactor = computed(() => (plan.buyUnit === 'yd' ? YARD_IN_METRES : 1));
const price = computed({
    get: () => {
        const { pricePerMetre } = plan.fabric;
        return pricePerMetre === null ? null : pricePerMetre * priceFactor.value;
    },
    set: (value) => {
        plan.fabric.pricePerMetre = 
            value === null ? null : Math.min(LIMITS.price, value / priceFactor.value);
    },
});

const hasPattern = computed(
    () => isFabricDirectional(plan.fabric) && !plan.fabric.directional,
);
</script>

<template>
    <section aria-labelledby="fabric-title">
        <h2 id="fabric-title">{{ t('fabricTitle') }}</h2>
        <div class="fields">
            <NumberField
                v-model="plan.fabric.rollWidth"
                kind="length"
                :label="t('rollWidth')"
                :unit="plan.unit"
                :min="1"
                :max="LIMITS.rollWidth"
            />
            <NumberField
                v-model="plan.allowance"
                kind="length"
                optional
                :label="t('allowance')"
                :unit="plan.unit"
                :min="0"
                :max="LIMITS.allowance"
            />
            <NumberField
                v-model="plan.fabric.gap"
                kind="length"
                optional
                :label="t('gap')"
                :unit="plan.unit"
                :min="0"
                :max="LIMITS.gap"
            />
            <NumberField
                v-model="plan.fabric.sparePercent"
                kind="number"
                optional
                :label="t('spare')"
                :min="0"
                :max="LIMITS.sparePercent"
            />
            <NumberField
                :key="plan.buyUnit"
                v-model="price"
                kind="number"
                optional
                :label="plan.buyUnit === 'm' ? t('priceMetre') : t('priceYard')"
                :min="0"
                :max="LIMITS.price * priceFactor"
            />
        </div>
        <p class="hint">{{ t('allowanceHint') }}</p>

        <label class="check">
            <input v-model="plan.fabric.directional" type="checkbox" />
            {{ t('directional') }}
        </label>
        <p v-if="plan.fabric.directional" class="hint">{{ t('directionalHint') }}</p>

        <fieldset class="group">
            <legend>{{ t('pattern') }}</legend>
            <div class="fields">
                <NumberField
                    v-model="plan.fabric.repeatAlong"
                    kind="length"
                    optional
                    :label="t('repeatAlong')"
                    :unit="plan.unit"
                    :min="0"
                    :max="LIMITS.repeat"
                />
                <NumberField
                    v-model="plan.fabric.repeatAcross"
                    kind="length"
                    optional
                    :label="t('repeatAcross')"
                    :unit="plan.unit"
                    :min="0"
                    :max="LIMITS.repeat"
                />
            </div>
            <p class="hint" :class="{ strong: hasPattern }">{{ t('patternHint') }}</p>
        </fieldset>
    </section>
</template>
