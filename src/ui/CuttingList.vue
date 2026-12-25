<script setup lang="ts">
import type { Layout } from '../core/problem.ts';
import type { Plan } from '../core/plan.ts';
import { t } from '../i18n/index.ts';
import { colorOf } from '../share/drawing.ts';
import { lengthNumber, unitName } from './format.ts';

defineProps<{ plan: Plan; layout: Layout }>();
</script>

<template>
    <section class="list" aria-labelledby="list-title">
        <h2 id="list-title">{{ t('listTitle') }}</h2>
        <p class="hint">{{ t('listHint', { unit: unitName(plan.unit) }) }}</p>
        <div
            class="scroll"
            tabindex="0"
            role="region"
            aria-labelledby="list-title"
        >
            <table>
                <thead>
                    <tr>
                        <th scope="col">{{ t('listNumber') }}</th>
                        <th scope="col">{{ t('listName') }}</th>
                        <th scope="col" class="number">{{ t('listAlong') }}</th>
                        <th scope="col" class="number">{{ t('listAcross') }}</th>
                        <th scope="col" class="number">{{ t('listFromStart') }}</th>
                        <th scope="col" class="number">{{ t('listFromLeft') }}</th>
                        <th scope="col">{{ t('listTurned') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="item in layout.placements" :key="`${item.part}.${item.copy}`">
                        <th scope="row">
                            <span
                                class="dot"
                                aria-hidden="true"
                                :style="{
                                    background: colorOf(item.part).fill,
                                    borderColor: colorOf(item.part).line,
                                }"
                            />
                            {{ item.part + 1 }}.{{ item.copy }}
                        </th>
                        <td class="name">{{ plan.parts[item.part]?.name }}</td>
                        <td class="number">{{ lengthNumber(item.along, plan.unit) }}</td>
                        <td class="number">{{ lengthNumber(item.across, plan.unit) }}</td>
                        <td class="number">{{ lengthNumber(item.y, plan.unit) }}</td>
                        <td class="number">{{ lengthNumber(item.x, plan.unit) }}</td>
                        <td>{{ item.turned ? t('yes') : t('no') }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
</template>
