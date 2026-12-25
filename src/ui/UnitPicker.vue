<script setup lang="ts" generic="T extends string">
import { useId } from 'vue';

defineProps<{ label: string; options: readonly { value: T; name: string }[] }>();
const model = defineModel<T>({ required: true });
const name = useId();
</script>

<template>
    <fieldset class="picker">
        <legend>{{ label }}</legend>
        <label v-for="option in options" :key="option.value">
            <input
                v-model="model"
                type="radio"
                :name="name"
                :value="option.value"
            />
            <span>{{ option.name }}</span>
        </label>
    </fieldset>
</template>
