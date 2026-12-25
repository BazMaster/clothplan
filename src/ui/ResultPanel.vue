<script setup lang="ts">
import { computed, ref, toRef, useTemplateRef } from 'vue';
import { LIMITS } from '../core/plan.ts';
import type { Misfit, Preparation } from '../core/problem.ts';
import type { Summary } from '../core/summary.ts';
import { fromSteps } from '../core/units.ts';
import { formatMoney, formatNumber, formatPercent, language, t, tn } from '../i18n/index.ts';
import { isShareable, planToHash } from '../share/codec.ts';
import { toCsv } from '../share/csv.ts';
import { saveFile } from '../share/files.ts';
import { toSvg } from '../share/svg.ts';
import BuyTape from './BuyTape.vue';
import CuttingList from './CuttingList.vue';
import { lengthText, partLabel, rollText, roundRoll } from './format.ts';
import { listRows } from './listRows.ts';
import MapSvg from './MapSvg.vue';
import { plan } from './store.ts';
import { useMaps } from './useMaps.ts';
import type { Solved } from './useSolver.ts';

const props = defineProps<{
    preparation: Preparation;
    solved: Solved | null;
    summary: Summary | null;
    failed: boolean;
}>();

const mapBox = useTemplateRef<HTMLElement>('mapBox');
const { screen, paper, label } = useMaps(toRef(props, 'solved'), mapBox);

const misfits = computed(() => ('misfits' in props.preparation ? props.preparation.misfits : []));
const incomplete = computed(() =>
    'incomplete' in props.preparation ? props.preparation.incomplete.length : 0,
);

function misfitText({ part, reason, across }: Misfit): string {
    return t(reason === 'too-wide' ? 'tooWide' : 'tooWideTurn', {
        part: partLabel(plan, part),
        across: lengthText(across, plan.unit),
        roll: lengthText(plan.fabric.rollWidth ?? 0, plan.unit),
    });
}

const status = computed(() => {
    const step = props.solved?.step;
    return !step || step.done
        ? t('finished')
        : t('working', { percent: formatPercent(Math.floor(step.progress * 20) / 20) });
});

/** Counted from the rounded length above it, so the two numbers add up for the reader. */
const lengths = computed(() => {
    if (!props.summary || !props.solved) {
        return { used: '', spare: '', bound: '' };
    }
    const { buy, used, bound } = props.summary;
    const unit = props.solved.plan.buyUnit;
    const shown = roundRoll(used, unit);
    return {
        used: rollText(shown, unit),
        spare: rollText(Math.max(0, buy - shown), unit),
        bound: rollText(roundRoll(bound, unit), unit),
    };
});

const link = ref('');
const linkCopied = ref(false);

async function share(): Promise<void> {
    link.value = new URL(planToHash(plan), location.href).href;
    try {
        await navigator.clipboard.writeText(link.value);
        linkCopied.value = true;
    } catch {
        // Not allowed here. The field with the link is on the page anyway.
        linkCopied.value = false;
    }
}

function saveCsv(): void {
    if (props.solved) {
        const rows = listRows(props.solved.plan, props.solved.step.layout);
        saveFile('clothplan.csv', 'text/csv', toCsv(rows, language.value === 'en' ? ',' : ';'));
    }
}

function saveSvg(): void {
    if (paper.value) {
        saveFile('clothplan.svg', 'image/svg+xml', toSvg(paper.value, label.value));
    }
}

function print(): void {
    window.print();
}
</script>

<template>
    <section
        id="result"
        class="result"
        tabindex="-1"
        aria-labelledby="result-title"
    >
        <div v-if="solved && summary" class="headline">
            <h2 id="result-title">
                <span class="buy-word">{{ t('resultTitle') }}</span>
                <span class="buy-number" data-testid="buy">{{
                    formatNumber(fromSteps(summary.buy, solved.plan.buyUnit), 3)
                }}</span>
                {{ tn(solved.plan.buyUnit === 'm' ? 'metres' : 'yards', fromSteps(summary.buy, solved.plan.buyUnit)) }}
            </h2>
            <BuyTape :summary="summary" :unit="solved.plan.buyUnit" />
            <dl class="facts">
                <div>
                    <dt>{{ t('used') }}</dt>
                    <dd data-testid="used">{{ lengths.used }}</dd>
                </div>
                <div>
                    <dt>{{ t('spareLength') }}</dt>
                    <dd data-testid="spare">{{ lengths.spare }}</dd>
                </div>
                <div>
                    <dt>{{ t('utilisation') }}</dt>
                    <dd>{{ formatPercent(summary.utilisation) }}</dd>
                </div>
                <div>
                    <dt>{{ t('waste') }}</dt>
                    <dd>
                        {{ formatPercent(1 - summary.utilisation) }}
                        <small>{{ formatNumber(summary.wasteArea) }} {{ t('squareMetres') }}</small>
                    </dd>
                </div>
                <div v-if="summary.price !== null">
                    <dt>{{ t('price') }}</dt>
                    <dd data-testid="price">{{ formatMoney(summary.price) }}</dd>
                </div>
                <div>
                    <dt>{{ t('bound') }}</dt>
                    <dd>{{ lengths.bound }}</dd>
                </div>
            </dl>
            <p class="verdict" data-testid="verdict">
                <strong>{{
                    summary.isShortest
                        ? t('shortest')
                        : t('above', { percent: formatPercent(summary.abovePercent / 100) })
                }}</strong>
                <template v-if="!summary.isShortest">{{ ` ${t('boundHint')}` }}</template>
            </p>
            <p v-if="solved.plan.fabric.repeatAlong" class="hint">
                {{ t('patternStart', { length: lengthText(solved.plan.fabric.repeatAlong, solved.plan.unit) }) }}
            </p>
            <p class="status no-print" data-testid="status" :data-done="solved.step.done">
                {{ status }}
            </p>
        </div>
        <h2 v-else id="result-title">{{ t('resultTitle') }}</h2>

        <div class="messages" role="status">
            <p v-if="failed" class="message bad">{{ t('failed') }}</p>
            <p v-if="preparation.status === 'fabric-incomplete'" class="message">
                {{ t('fabricIncomplete') }}
            </p>
            <p v-else-if="preparation.status === 'too-many-pieces'" class="message bad">
                {{ t('tooMany', { n: preparation.pieces, limit: LIMITS.pieces }) }}
            </p>
            <p v-else-if="preparation.status === 'empty' && misfits.length === 0" class="message">
                {{ t('empty') }}
            </p>
            <p v-for="misfit in misfits" :key="misfit.part" class="message bad">
                {{ misfitText(misfit) }}
                <template v-if="preparation.status === 'ready'">{{ t('othersPlaced') }}</template>
            </p>
            <p v-if="incomplete > 0 && preparation.status === 'ready'" class="message">
                {{ tn('incomplete', incomplete) }}
            </p>
        </div>

        <template v-if="solved && screen && paper">
            <div class="buttons no-print">
                <button type="button" :disabled="!isShareable(plan)" @click="share">
                    {{ t('share') }}
                </button>
                <button type="button" @click="print">{{ t('print') }}</button>
                <button type="button" @click="saveSvg">{{ t('saveSvg') }}</button>
                <button type="button" @click="saveCsv">{{ t('saveCsv') }}</button>
            </div>
            <p v-if="!isShareable(plan)" class="hint no-print">{{ t('shareUnfinished') }}</p>
            <div v-if="link" class="link-box no-print">
                <label for="share-link">{{ t('shareField') }}</label>
                <div class="link-row">
                    <input
                        id="share-link"
                        :value="link"
                        readonly
                        @focus="($event.target as HTMLInputElement).select()"
                    />
                    <button type="button" @click="link = ''">{{ t('close') }}</button>
                </div>
                <p class="hint">
                    <span role="status">{{ linkCopied ? t('shareCopied') : t('shareManual') }}</span>
                    {{ t('shareReady') }}
                </p>
            </div>

            <h2 id="map-title">{{ t('mapTitle') }}</h2>
            <p class="map-start">{{ t('mapStart') }}</p>
            <div
                ref="mapBox"
                class="scroll no-print"
                tabindex="0"
                role="region"
                aria-labelledby="map-title"
            >
                <MapSvg :drawing="screen" :label="label" />
            </div>
            <div class="print-only">
                <MapSvg :drawing="paper" :label="label" />
            </div>

            <CuttingList :plan="solved.plan" :layout="solved.step.layout" />
        </template>
        <p class="hint">{{ t('check') }}</p>
    </section>
</template>
