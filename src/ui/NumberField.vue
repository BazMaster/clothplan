<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { parseNumber, toSteps, type LengthUnit } from '../core/units.ts';
import { decimalSign, t } from '../i18n/index.ts';
import { fieldText, lengthFieldText } from './format.ts';

const props = defineProps<{
    label: string;
    /** Whole numbers are counts. With a unit, the model is a length in steps. */
    kind: 'length' | 'count' | 'number';
    unit?: LengthUnit;
    min: number;
    max: number;
    /** An empty optional field means 0. */
    optional?: boolean;
    hideLabel?: boolean;
}>();
const model = defineModel<number | null>({ required: true });

const id = useId();
const touched = ref(false);

function write(value: number): string {
    if (props.optional && value === 0) {
        return '';
    }
    return props.kind === 'length' && props.unit
        ? lengthFieldText(value, props.unit)
        : fieldText(value, 2);
}

type Reading = { value: number } | { problem: string };

function read(text: string): Reading {
    if (props.optional && text.trim() === '') {
        return { value: 0 };
    }
    const number = parseNumber(text);
    if (number === null) {
        return { problem: t('errorNumber', { example: `12${decimalSign.value}5` }) };
    }
    if (props.kind === 'count' && !Number.isInteger(number)) {
        return { problem: t('errorWhole') };
    }
    const value = props.kind === 'length' && props.unit ? toSteps(number, props.unit) : number;
    if (value < props.min || value > props.max) {
        const smallest = props.kind === 'length' && props.min > 0 ? `0${decimalSign.value}1` : write(props.min);
        return { problem: t('errorRange', { min: smallest || '0', max: write(props.max) }) };
    }
    return { value };
}

function valueOf(reading: Reading): number | null {
    return 'value' in reading ? reading.value : null;
}

const text = ref(model.value === null ? '' : write(model.value));

// The field keeps what the person typed ("12 1/2") until the value itself changes.
watch(model, (value) => {
    const typed = valueOf(read(text.value));
    // A converted price can differ in the last digit. That is not a change.
    const isSame = value === typed || (value !== null && typed !== null && Math.abs(value - typed) < 1e-6);
    if (!isSame) {
        text.value = value === null ? '' : write(value);
        touched.value = false;
    }
});
watch([() => props.unit, decimalSign], () => {
    if (model.value !== null) {
        text.value = write(model.value);
    }
});

function onInput(event: Event): void {
    text.value = (event.target as HTMLInputElement).value;
    model.value = valueOf(read(text.value));
}

const problem = computed(() => {
    const reading = read(text.value);
    const isReady = touched.value || text.value.trim() !== '';
    return 'problem' in reading && isReady ? reading.problem : '';
});
</script>

<template>
    <div class="field" :class="{ 'field-wrong': problem }">
        <label :for="id" :class="{ 'visually-hidden': hideLabel }">{{ label }}</label>
        <input
            :id="id"
            :value="text"
            type="text"
            autocomplete="off"
            :inputmode="unit === 'in' ? 'text' : kind === 'count' ? 'numeric' : 'decimal'"
            :placeholder="optional ? '0' : undefined"
            :aria-invalid="problem ? true : undefined"
            :aria-describedby="problem ? `${id}-problem` : undefined"
            @input="onInput"
            @blur="touched = true"
        />
        <p v-if="problem" :id="`${id}-problem`" class="problem">{{ problem }}</p>
    </div>
</template>
