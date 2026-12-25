<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue';
import { LIMITS } from '../core/plan.ts';
import { t } from '../i18n/index.ts';
import { colorOf } from '../share/drawing.ts';
import NumberField from './NumberField.vue';
import { addPart, clearPlan, loadExample, plan, removePart } from './store.ts';

const list = useTemplateRef<HTMLOListElement>('list');
const addButton = useTemplateRef<HTMLButtonElement>('addButton');

function nameInputs(): HTMLInputElement[] {
    return Array.from(list.value?.querySelectorAll<HTMLInputElement>('.part-name') ?? []);
}

async function add(): Promise<void> {
    addPart();
    await nextTick();
    nameInputs().at(-1)?.focus();
}

/** Keeps the keyboard focus near the removed part. */
async function remove(index: number): Promise<void> {
    await removePart(index);
    (nameInputs()[index] ?? nameInputs().at(-1) ?? addButton.value)?.focus();
}
</script>

<template>
    <section aria-labelledby="parts-title">
        <h2 id="parts-title">{{ t('partsTitle') }}</h2>
        <p class="hint">{{ t('partsHint') }}</p>

        <p v-if="plan.parts.length === 0">{{ t('noParts') }}</p>
        <ol ref="list" class="parts">
            <li v-for="(part, index) in plan.parts" :key="part.id" class="part">
                <fieldset>
                    <legend class="visually-hidden">{{ t('partNumber', { n: index + 1 }) }}</legend>
                    <div class="part-head">
                        <span
                            class="swatch"
                            aria-hidden="true"
                            :style="{
                                background: colorOf(index).fill,
                                borderColor: colorOf(index).line,
                            }"
                        >{{ index + 1 }}</span>
                        <input
                            v-model="part.name"
                            class="part-name"
                            type="text"
                            autocomplete="off"
                            :maxlength="LIMITS.nameLength"
                            :aria-label="t('partName', { n: index + 1 })"
                            :placeholder="t('partNamePlaceholder')"
                        />
                        <button
                            type="button"
                            class="icon-button"
                            :aria-label="t('removePart', { n: index + 1 })"
                            :title="t('removePart', { n: index + 1 })"
                            @click="remove(index)"
                        >
                            <svg viewBox="0 0 16 16" aria-hidden="true">
                                <path d="M3.5 3.5l9 9m0-9l-9 9" />
                            </svg>
                        </button>
                    </div>
                    <div class="part-sizes">
                        <NumberField
                            v-model="part.length"
                            kind="length"
                            :label="t('length')"
                            :unit="plan.unit"
                            :min="1"
                            :max="LIMITS.side"
                        />
                        <NumberField
                            v-model="part.width"
                            kind="length"
                            :label="t('width')"
                            :unit="plan.unit"
                            :min="1"
                            :max="LIMITS.side"
                        />
                        <NumberField
                            v-model="part.thickness"
                            kind="length"
                            optional
                            :label="t('thickness')"
                            :unit="plan.unit"
                            :min="0"
                            :max="LIMITS.thickness"
                        />
                        <NumberField
                            v-model="part.quantity"
                            kind="count"
                            :label="t('quantity')"
                            :min="1"
                            :max="LIMITS.pieces"
                        />
                    </div>
                    <label class="check">
                        <input v-model="part.keepDirection" type="checkbox" />
                        {{ t('keepDirection') }}
                    </label>
                </fieldset>
            </li>
        </ol>

        <div class="buttons">
            <button
                ref="addButton"
                type="button"
                class="main-button"
                :disabled="plan.parts.length >= LIMITS.parts"
                @click="add"
            >
                {{ t('addPart') }}
            </button>
            <button type="button" @click="loadExample">{{ t('example') }}</button>
            <button type="button" @click="clearPlan">{{ t('clear') }}</button>
        </div>
        <p v-if="plan.parts.length >= LIMITS.parts" class="hint">
            {{ t('partsLimit', { n: LIMITS.parts }) }}
        </p>
    </section>
</template>
